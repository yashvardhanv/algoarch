# Lesson 53 — Workflow Orchestration (Temporal-style Durable Execution)

> **Priority:** ★★★☆☆ — "what happens to this process if a server dies halfway through?" is a standard follow-up to any multi-step design, and a workflow engine is the answer you reach for when the steps take minutes, days or a human's approval.
>
> **Study time:** 55 minutes. **Do this after:** Idempotency, Outbox & Sagas; Scaling Patterns II: Large Blobs, Long-Running Tasks and Real-Time Updates.
>
> **Level:** extended.

Some processes outlive any single server: charge a card, wait for a warehouse, wait for a person, ship, and compensate if any step fails. Writing that as queue consumers and status columns works, and it scatters one process across five handlers and a table. A durable execution engine lets you write the process as one function and promises that the function survives crashes, deploys and week-long waits. This lesson builds a small model of such an engine in about 120 lines, checks it by script, and uses it to explain the rules every real engine imposes on your code.

---

## 1. Mental Model

> **A durable workflow is ordinary code plus an append-only log of what it has already done. After a crash you run the code again from the top, answer each step from the log, and carry on where the log ends.**

The Temporal documentation, read for this lesson, states the same split: a Workflow Execution "effectively executes once to completion", while the workflow function runs "many times during the life of" that execution. Every run after the first is a replay. Three rules follow, and the rest of the lesson is these three rules:

1. **The workflow code must be deterministic.** Given the same log it must ask for the same steps in the same order, or the log no longer describes it.
2. **Anything that touches the world goes in an activity** (a step outside the replay). A replay never re-runs a completed activity; it reads the result from the log.
3. **Activities run at least once, not exactly once.** A worker can die after the effect and before the log entry. So every activity must be idempotent, using a key that is the same on every retry.

Rule 3 is the idempotency lesson again (Lesson 10). The engine gives you retries and a record; it cannot give you a payment processor that ignores duplicates.

---

## 2. Recognition Reflex

| If the prompt says… | Reach for… |
|---|---|
| "a multi-step process that takes minutes to days" | a workflow, not a request handler |
| "wait for a human approval, then continue" | a durable wait for a signal, with a timeout |
| "if step 3 fails, undo steps 1 and 2" | a saga written as `try / except` inside the workflow (section 6) |
| "retry with backoff, survive a deploy" | activity retries plus a log that outlives the worker |
| "where is order 12345 stuck?" | the log of that execution is the answer |
| "one step, a retry is enough" | **not** a workflow: a queue and an idempotent consumer |
| "two or three independent reactions to an event" | choreography with events, no central process |

The last two rows matter as much as the first. An engine adds a service to run, a determinism rule to teach every author, and a versioning problem (section 8). If the process has one step, none of that pays.

---

## 3. A Model You Can Read

The engine below is this lesson's own model, not Temporal's code or API. It keeps the parts that explain behaviour: a log of events, commands that the workflow yields, replay that matches commands against the log, a virtual clock, and a crash that can strike at any append.

```python
class WorkerCrash(Exception): pass          # the process died; whatever it had not appended is lost
class NonDeterminism(Exception): pass       # the code no longer matches its own log
class ActivityError(Exception): pass        # raised inside the workflow when an activity gave up
class Retryable(Exception): pass            # raised by an activity for a failure worth retrying

def activity(name, arg=None): return ('activity', name, arg)
def sleep(seconds): return ('sleep', seconds)
def wait_signal(name): return ('signal', name)
def now(): return ('now',)                  # reading the clock is a command, so its answer is recorded

class World:
    """What survives a crash: the clock, the signals sent from outside, and the logs."""
    def __init__(self):
        self.t, self.inbox, self.histories, self.replayed = 0, {}, {}, 0

def start(world, wid, arg):
    world.histories[wid] = [{'t': 'Started', 'arg': arg}]

class Engine:
    def __init__(self, world, activities, max_attempts=3, budget=None):
        self.w, self.acts, self.max_attempts, self.budget = world, activities, max_attempts, budget

    def _append(self, hist, ev):                # the only write; budget=k lets k appends succeed, then crashes
        if self.budget is not None:
            if self.budget == 0:
                raise WorkerCrash()
            self.budget -= 1
        hist.append(ev)

    def _execute(self, hist, wid, seq):         # at least once: the key is the log position, the same on every retry
        sched, last = hist[seq], 'no attempt made'
        for _ in range(self.max_attempts):
            try:
                result = self.acts[sched['name']](sched['arg'], f'{wid}:{seq}')
            except Retryable as e:
                last = str(e)
                continue
            self._append(hist, {'t': 'Completed', 'result': result})
            return
        self._append(hist, {'t': 'Failed', 'error': last})

    def run(self, wid, wf):
        hist = self.w.histories[wid]
        gen, cur, send, err = wf(hist[0]['arg']), 1, None, None
        while True:
            try:
                cmd = gen.throw(err) if err else gen.send(send)
            except StopIteration as stop:       # the code finished: the log must be finished too
                if cur == len(hist):
                    self._append(hist, {'t': 'Done', 'result': stop.value})
                elif not (cur == len(hist) - 1 and hist[cur]['t'] == 'Done'):
                    raise NonDeterminism(f"code finished, log continues with {hist[cur]['t']}")
                return ('done', hist[cur]['result'])
            send = err = None
            ev = hist[cur] if cur < len(hist) else None
            kind = cmd[0]
            if kind == 'activity':
                if ev is None:
                    self._append(hist, {'t': 'Scheduled', 'name': cmd[1], 'arg': cmd[2]})
                elif ev['t'] != 'Scheduled' or ev['name'] != cmd[1]:
                    raise NonDeterminism(f"code asked for activity {cmd[1]!r}, log has {ev['t']}")
                if cur + 1 == len(hist):
                    self._execute(hist, wid, cur)       # no result recorded yet: run it (again)
                else:
                    self.w.replayed += 1
                out = hist[cur + 1]
                if out['t'] not in ('Completed', 'Failed'):
                    raise NonDeterminism(f"log has {out['t']} where an activity result belongs")
                cur += 2
                if out['t'] == 'Completed': send = out['result']
                else: err = ActivityError(out['error'])
            elif kind == 'sleep':
                if ev is None:
                    self._append(hist, {'t': 'TimerStarted', 'fire_at': self.w.t + cmd[1]})
                elif ev['t'] != 'TimerStarted':
                    raise NonDeterminism(f"code asked for a timer, log has {ev['t']}")
                if cur + 1 == len(hist):
                    if self.w.t < hist[cur]['fire_at']:
                        return ('blocked', hist[cur]['fire_at'])
                    self._append(hist, {'t': 'TimerFired'})
                elif hist[cur + 1]['t'] != 'TimerFired':
                    raise NonDeterminism(f"log has {hist[cur + 1]['t']} where a timer result belongs")
                else:
                    self.w.replayed += 1
                cur += 2
            elif kind == 'signal':
                if ev is None:
                    if cmd[1] not in self.w.inbox:
                        return ('blocked', None)
                    self._append(hist, {'t': 'Signal', 'name': cmd[1], 'payload': self.w.inbox[cmd[1]]})
                elif ev['t'] != 'Signal' or ev['name'] != cmd[1]:
                    raise NonDeterminism(f"code waited for signal {cmd[1]!r}, log has {ev['t']}")
                else:
                    self.w.replayed += 1
                send, cur = hist[cur]['payload'], cur + 1
            elif kind == 'now':
                if ev is None:
                    self._append(hist, {'t': 'Now', 'value': self.w.t})
                elif ev['t'] != 'Now':
                    raise NonDeterminism(f"code read the clock, log has {ev['t']}")
                else:
                    self.w.replayed += 1
                send, cur = hist[cur]['value'], cur + 1
            else:
                raise ValueError(f'unknown command {cmd!r}')

def drive(world, wid, wf, acts, budget=None):
    """Run to completion. A crash starts a fresh engine; a timer advances the clock; a missing signal stops the drive."""
    while True:
        engine = Engine(world, acts, budget=budget)
        try:
            status = engine.run(wid, wf)
        except WorkerCrash:
            budget = None                       # the crash happened once; the replacement worker runs freely
            continue
        budget = engine.budget                  # unused appends carry over a wait, so a crash can come after it
        if status[0] == 'done':
            return status
        if status[1] is None:
            return ('blocked',)
        world.t = status[1]
```

Read the rules the code enforces, because they are the rules a real engine enforces:

- **A command is answered from the log if the log has an answer.** `run` never re-executes a recorded step. A completed activity returns its stored result; a fired timer is simply passed.
- **A command with no log entry is new work.** It is appended first (`Scheduled`, `TimerStarted`), then performed. A `Scheduled` entry with no result is the footprint of a crash: the activity may or may not have taken effect, so `_execute` runs it again.
- **A mismatch is a hard error.** If the code asks for a timer where the log has an activity, the log describes a different program, and `NonDeterminism` stops the run instead of guessing. Temporal's page describes the same behaviour: commands emitted on replay "are compared with the existing Event History", and a mismatch produces a non-deterministic error.
- **The clock is a command.** `now()` is recorded like any other step, so a replay reads the recorded time instead of asking the machine.
- **Activities are matched by name, not by argument.** The page says replay matches a scheduled activity by its type and ID and does not compare arguments or results; `run` does the same, and uses the arguments recorded in the log, not the ones the current code passes.

---

## 4. A Workflow, and a Crash at Every Point

An order flow with a card, a hold, a human approval and a shipment. The `Shop` stands in for the outside world; it counts how often each effect really happened, per key.

```python
class Shop:
    def __init__(self, idempotent=True, charge_fails=False):
        self.idempotent, self.charge_fails, self.done = idempotent, charge_fails, {}
    def act(self, action, key):
        if not (self.idempotent and (action, key) in self.done):
            self.done[(action, key)] = self.done.get((action, key), 0) + 1
        return 'ok'                             # the same answer whether or not the effect was repeated
    def activities(self):
        def charge(arg, key):
            if self.charge_fails:
                raise Retryable('card declined')
            return self.act('charge', key)
        return {'reserve': lambda a, k: self.act('reserve', k), 'charge': charge,
                'release': lambda a, k: self.act('release', k), 'ship': lambda a, k: self.act('ship', k)}

def checkout(order):
    yield activity('reserve', order['sku'])
    try:
        yield activity('charge', order['amount'])
    except ActivityError:                       # section 6: the compensation is ordinary code
        yield activity('release', order['sku'])
        return 'cancelled'
    t0 = yield now()
    yield sleep(order['hold'])
    yield wait_signal('approve')
    yield activity('ship', order['sku'])
    waited = (yield now()) - t0
    return {'status': 'shipped', 'waited': waited}
```

Run once without a crash and the log has 13 entries: `Started`, three `Scheduled` and `Completed` pairs for reserve, charge and ship, two `Now`, `TimerStarted`, `TimerFired`, `Signal`, `Done`. The engine appends the last 12, so a crash can strike before any of 12 appends. The check script crashes the worker at each of the 12 points (budget 0 through 11), restarts it, and compares against the uncrashed run:

| What is compared | Result in the check |
|---|---|
| final result, and the full log | identical to the uncrashed run at all 12 crash points |
| effects with an idempotency key | every `(action, key)` happened exactly once |
| effects with no idempotency | exactly 3 of the 12 crash points duplicate one effect |

The 3 are the points where the worker dies after the activity ran and before `Completed` was appended: after reserve, after charge, after ship. The log is correct and complete at every point; the outside world is what disagrees. **Replay repairs the log. Only the activity's own idempotency repairs the effect.** In the model, the key is `workflow id : log position`, which is identical on every retry of the same step, and that is the property any real key must have. A key built from the attempt number, a timestamp or a fresh random value would defeat it.

Two more cases the check runs. The workflow waits on a signal that has not been sent: the drive returns `blocked`, nothing is lost, and after the signal arrives a fresh engine finishes with the same log as the run that never waited. The workflow waits on a timer: `blocked` carries the time to wake, and the drive advances the clock.

---

## 5. Determinism: What Breaks Replay and What Does Not

The rule is not "no randomness". It is: **the sequence of commands must be a function of the log.** Anything else the code reads is a hazard.

```python
LOCAL_CLOCK = {'hour': 9}

def bad_flow(arg):                              # the bug: a branch on a value the log does not record
    if LOCAL_CLOCK['hour'] < 12:
        yield activity('reserve', 'a')
    else:
        yield activity('release', 'a')
    return 'ok'

def good_flow(arg):                             # the fix: read the clock through a command
    hour = yield now()
    if hour < 12:
        yield activity('reserve', 'a')
    else:
        yield activity('release', 'a')
    return 'ok'
```

Run `bad_flow` at 09:00, then replay its log after the local clock reads 13: the code asks for `release`, the log says `reserve`, and `NonDeterminism` is raised. Run `good_flow` and replay with the world clock changed: the recorded hour is read back and the path does not change. The Temporal page gives the same example (a branch on the local clock) and says the SDKs provide replay-safe ways to get time and random numbers, whose results are stored in the history. The Events and Event History page also describes a Side Effect, a recorded one-shot snippet such as generating a UUID, available in some SDKs only, and warns that it must never be something that can fail.

What changes the sequence of commands, and what does not, checked in the model against a finished log:

| Change to the workflow code | Replay of an old log |
|---|---|
| swap the order of two activities, or of a timer and an activity | `NonDeterminism` |
| rename an activity, or remove one | `NonDeterminism` |
| stop early, so the log has events the code never asks for | `NonDeterminism` |
| change an activity's arguments | no error; the recorded arguments are still the ones used |
| change what the activity function does | no error; completed steps are never re-run |
| branch on a recorded value (`now()`, a signal payload) | no error |
| branch on the local clock, a random number, a global | `NonDeterminism`, sooner or later |

Two lines of that table need care. Changing arguments is safe for an execution that already scheduled the activity, and it takes effect only for activities scheduled after the deploy; the Temporal page also warns that a change which alters which commands a condition produces is a determinism change, and needs versioning. And "sooner or later" is real: the unrecorded branch may agree for months and disagree on the day the value moves.

---

## 6. A Saga Is a `try / except`

Lesson 10 wrote a saga as a list of steps with a compensation each, and chose between choreography (events, no owner) and orchestration (an owner holds the state). A workflow engine is the second choice with the owner made durable:

```text
reserve → charge → [wait, approve] → ship
    └ charge failed → release → 'cancelled'      (the except block in checkout)
```

The check sets `charge_fails=True`. `charge` raises `Retryable` on all three attempts, the engine appends `Failed`, replay throws `ActivityError` into the generator, the `except` block runs `release`, and the run returns `cancelled`. The log has 8 entries. Crashing at each of its 7 appends and restarting gives the same result and the same log every time, and with idempotency keys `reserve` and `release` each happen once and `charge` never. What the engine bought here is not the compensation, which you wrote, but that **the `except` block runs even if the process dies between the failure and the compensation.** That is the sentence for the interview: in a hand-built saga you store a status column and a recovery job to guarantee it.

Two limits survive from Lesson 10. A compensation is a business action, not an undo, so it must be idempotent too; and steps that cannot be compensated belong at the end, after everything reversible has succeeded. The engine removes the recovery plumbing, not the design.

---

## 7. Deep Dive: The Log Grows, and Every Resume Replays It

Every command adds entries, and a replay walks all of them. For a workflow that has completed `n` activities, a worker that has to rebuild its state from the log re-answers `n` steps before it can do step `n + 1`. The model makes this worst case measurable. It crashes the worker after every activity (two appends: `Scheduled`, `Completed`), so each resume replays everything completed so far:

| Run `n` activities in one execution | Steps answered from the log, in total |
|---|---|
| measured, n = 60 | 1,830 |
| formula `n(n+1)/2` | 1,830 |

That is quadratic: doubling the workflow quadruples the replay work. The model is deliberately the worst case; it has no cache, and this lesson did not read how real workers avoid replays when they still hold state. What the Temporal page does state is the limit on the log itself: a warning at 10,240 events, and the execution is terminated beyond 51,200 events, 2,000 updates or 10,000 signals. Its list of activity events names `ActivityTaskScheduled`, `ActivityTaskStarted` and `ActivityTaskCompleted` for a successful activity, which this lesson reads as at least three events per activity (an inference, not a count the page gives; workflow-task events add more), so as upper bounds, derived here and lowered by every other event a workflow writes:

| Limit from the page | Divided by 3 events per activity |
|---|---|
| 10,240 events (warning) | at most about 3,413 activities |
| 51,200 events (termination) | at most about 17,066 activities |

The remedy the page names is **Continue-As-New**: close the current execution and create a new one. Carrying the state forward into a fresh, short log is this lesson's own description of it, and the model has the same move: a workflow does `k` activities and returns the state for the next run.

| `n = 60` activities | Replayed steps | Longest log |
|---|---|---|
| one execution | 1,830 | 122 entries |
| continue-as-new every `k = 10` | 330 | 22 entries |
| formula, one execution | `n(n+1)/2` | `2n + 2` |
| formula, chunks of `k` (for `k` dividing `n`) | `n(k+1)/2` | `2k + 2` |

At `n = 1,000` and `k = 100` the formulas give 500,500 against 50,500 replayed steps, about ten times less, and the longest log shrinks from 2,002 to 202 entries. The cost is that state now has to be small and explicit, because it is the only thing that crosses the boundary: a workflow that "just keeps variables around" must decide which ones it needs after the cut.

The code behind both rows of the table: a workflow that does at most `k` activities and returns what the next execution needs, and a driver that crashes the worker after every activity.

```python
def chunk_wf(state):
    i = state['next']
    stop = min(i + state['k'], state['n'])
    while i < stop:
        yield activity('reserve', i)
        i += 1
    return {'more': {**state, 'next': i} if i < state['n'] else None}

def run_with_continue_as_new(world, acts, n, k):
    state, chunk = {'next': 0, 'n': n, 'k': k}, 0
    while True:
        wid = f'chunk{chunk}'
        start(world, wid, state)
        while True:                                     # a new engine after every activity: two appends, then a crash
            try:
                result = Engine(world, acts, budget=2).run(wid, chunk_wf)[1]
                break
            except WorkerCrash:
                continue
        if result['more'] is None:
            return chunk + 1
        state, chunk = result['more'], chunk + 1
```

Picture two bars for the same 1,000 activities, one long log replayed from the top at every resume and one chain of short logs, with the 10,240 and 51,200 limits marked on the long one.

---

## 8. Versioning: Old Logs Meet New Code

A workflow that waits for a week will be running when you deploy. Its log was written by the old code; the new code replays it. Section 5 is the whole problem: any change to the sequence of commands makes old executions fail on replay. Temporal's page describes the example used in this lesson's table: a workflow started a timer, the code was changed to run an activity before the timer, and the next replay found a `ScheduleActivityTask` command where the history had a timer, producing the non-determinism error.

The page names two strategies, and says it recommends the first: **Worker Versioning** (keep workers tied to code revisions, so old executions finish on old code) and **patching** (a version marker inside the code, so old and new paths coexist). It also tells you to test with replay before deploying. This lesson did not read either mechanism in detail, so the practical rules here are the ones the model itself proves:

1. Treat the command sequence as an interface with its running executions.
2. Never edit a workflow in place if executions of it are alive and the change touches commands; deploy a new type or use the engine's version mechanism.
3. Replay recent real logs against the new code in CI. In the model that is one line: run the new function against each stored log and expect no `NonDeterminism`.

---

## 9. Failure Modes

| Failure | What you see | Defence |
|---|---|---|
| worker dies mid-activity | the activity runs twice | idempotency key stable across retries (section 4) |
| worker dies mid-workflow | nothing lost; the log is the state | replay (section 3) |
| code changed under a running execution | `NonDeterminism`, execution stuck | versioning; replay tests (section 8) |
| unrecorded clock, random or global in workflow code | works for months, then diverges | read through recorded commands (section 5) |
| activity retries forever | a step that never finishes | a retry limit and a timeout; the model's `max_attempts`, and on the Temporal page a retry policy and three timeouts |
| log grows past the limit | warning, then termination | continue-as-new with explicit carried state (section 7) |
| waiting on a signal that never comes | the execution waits forever | a timer racing the signal; the model has both commands, the race is Homework 2 |
| compensation fails | the saga is half undone | idempotent, retried compensations, and a human path (Lesson 10) |

---

## 10. What Real Systems Did

Only the Temporal documentation was read for this lesson, and only the pages listed under Sources. What those pages state, and the lesson relies on: the event history is an append-only log that is durably persisted and "essential for providing Durable Execution"; replay compares the commands from the code with the recorded events; activities run outside the replay path and are retried; Temporal recommends activities be idempotent; the history has the size limits above; Continue-As-New is the way to avoid them; and versioning is the way to change code. Everything else (the event names in the model, the one-line replay loop, the key format, every number in section 7 other than the page's limits) is this lesson's own and is not a claim about how Temporal or any other engine is implemented.

Other engines exist (Cadence, AWS Step Functions, Restate and others). None was read, so none is described here.

---

## 11. Pitfalls Checklist

1. **A workflow that calls an API directly.** Anything non-deterministic or slow goes in an activity; the workflow function only decides.
2. **An activity with no idempotency key**, because "the engine retries for me". It retries; it cannot know whether the first attempt took effect.
3. **A key that changes per attempt** (attempt number, timestamp, fresh UUID). Derive it from the step's identity.
4. **Reading the local clock, a random number or a mutable global in workflow code.** Use the recorded versions.
5. **Reordering steps in a live workflow** "because it is cleaner". Old executions will fail on replay.
6. **One execution forever.** A loop that runs for a year needs continue-as-new, and state small enough to carry.
7. **Putting a big payload in the log.** Every replay reads it again; pass references to the data.
8. **A workflow engine for a single step.** A queue and an idempotent consumer is the right size.
9. **Treating the engine as exactly-once.** The log is exactly-once; the effects are at least once.

---

## Drills

1. State the three rules of durable execution in one sentence each.
2. The worker dies after the card is charged and before `Completed` is appended. Say what is in the log, what a replay does, and what stops the second charge.
3. In the 13-entry success log, at which crash points can a duplicate effect occur without idempotency, and why not at the others?
4. Why is `now()` a command? What goes wrong if the workflow reads `time.time()` and branches on it?
5. Which of these deploys breaks a running execution: changing an activity's arguments, adding a step in the middle, changing what an activity function does, renaming an activity?
6. A workflow runs 5,000 activities in one execution and resumes after each. Use the model's formula for the replayed steps, then say what continue-as-new every 100 gives.
7. Using the page's limits and three events per activity, how many activities can one execution hold before the warning? Why is the real number lower?
8. Rewrite the Lesson 10 order saga (reserve, charge, ship) as a workflow with compensations in `try / except`. What does the engine give you that the status-column version did not?

---

## Homework

1. Add a `ship` retry limit to the model: make `ship` raise `Retryable` on the first two attempts, then succeed. Show the log and the effect count, then make it fail all three and write the compensation.
2. Add a timeout to `wait_signal` by racing the signal against a timer: define a `wait_signal_or_sleep(name, seconds)` command, record which came first, and test it against a crash at every append.
3. Write a replay checker: given a function and a stored log, replay it with no activity allowed to run, and report the first mismatch. Run it against the three changed versions from section 5.
4. Add a `patched(name)` command that records a marker on first run and returns `True` for new executions and `False` for logs that lack it, so an old log replays down the old path. Test it with a log written before the change.
5. Read the Temporal Event History and Workflow Definition pages in full, and the pages on timers, signals and retry policies, then write down one claim from this lesson that they correct.

---

## Sources

All read on 7 December 2026.

- Temporal, *Events and Event History* (docs.temporal.io/workflow-execution/event, read in full): the append-only, durably persisted event history; the activity events and their retry and timeout behaviour; the limits (a warning at 10,240 events; termination beyond 51,200 events, 2,000 updates or 10,000 signals); Continue-As-New; Reset; Side Effect.
- Temporal, *Temporal Workflow Definition* (docs.temporal.io/workflow-definition, read in part: through the start of the section on handling unreliable Worker Processes): determinism and replay, commands compared with events, the non-determinism error, replay matching activities by type and ID and not by arguments, the timer-and-activity reordering example, the local-clock branching example, and the two versioning strategies.
- Temporal, *Activity Definition* (docs.temporal.io/activity-definition, read in part: the opening and the first paragraph of the Idempotency section): activities should be idempotent.
- Not read: Temporal's pages on timers, signals, task queues, retry policies, worker versioning and patching in detail; any SDK source; the documentation of any other workflow engine; any engineering write-up of a production deployment.

## Further reading (not consulted)

- The Temporal Command reference and the per-language workflow-logic pages (time, random numbers, replay detection).
- The Temporal pages on Worker Versioning and on safe deployments.
- The documentation of Cadence, AWS Step Functions and Restate.

*Last reviewed: 7 December 2026.*
