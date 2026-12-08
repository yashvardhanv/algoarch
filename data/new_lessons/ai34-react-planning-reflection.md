# Lesson 34 — ReAct, Planning and Reflection

> **Priority:** ★★★★☆ — "how does your agent decide what to do next, and how does it recover when it is wrong?" follows almost every agent design question. ReAct, plan-and-execute and reflection are the three answers you are expected to name, compare and bound.
>
> **Study time:** 60 minutes. **Do this after:** Lesson 10 (The Agent Loop), Lesson 11 (Orchestration, State and Durability) and Lesson 13 (Multi-Agent); it comes after Lesson 13 in the track.
>
> **Level:** advanced.

Lesson 10 built the loop and the controls that stop it running away. It did not say how the model should spend its turns inside that loop. This lesson runs the three reasoning patterns on the same seven tasks, with the same tools and the same fake model, and counts what each costs: model calls, tool calls, tool calls wasted on errors, and tasks solved. The goal is not a winner. It is knowing which pattern to reach for, what it costs, and which stop condition bounds it.

---

## 1. Mental Model

> **All three patterns are Lesson 10's loop with a different answer to one question: when does the model look at the world? ReAct looks after every action. Plan-and-execute looks before the first action and again only when the plan breaks. Reflection looks after a whole attempt, and helps only when something outside the model can say the attempt failed.**

- **ReAct pays one model call per tool call** and can change course on every observation. It is the default when the next step depends on what the last one found.
- **Plan-and-execute pays one model call per plan.** It is cheaper in model calls when the world matches the plan, and pays in wasted steps and replans when it does not.
- **Reflection is a retry with a note attached.** The note is only as good as the signal that triggered it.
- **Each pattern needs its own stop condition:** a step budget and loop detection, a replan budget, a trial budget and a no-progress rule.

---

## 2. Recognition Reflex

| The prompt says | Reach for |
|---|---|
| "Each search tells the agent what to search next" | ReAct, with a step budget and a loop detector |
| "The steps are known up front; model calls are the expensive part" | Plan-and-execute, or a plain workflow if you can write the plan yourself |
| "A human must sign off before anything runs" | Plan-and-execute: approve the plan, and re-approve after every replan |
| "It is often almost right, and we have tests or a validator" | Reflection driven by that validator, with a trial budget |
| "Let the model check its own answer" | Ask what signal the check has that the first answer lacked. If none, it is cost without a fix |
| "The agent keeps repeating the same tool call" | Loop detection, plus an error observation it can act on |

---

## 3. The Harness

Every number in this lesson comes from the code below, run by `test/lesson_code/ai34_check.py`. The "model" is a deterministic script that emits fixed `Thought:` and `Action:` text from the question, the transcript and any reflection notes. The numbers measure **what each control flow costs given fixed model behaviour**, not how often a real model errs, and none are results from the papers in Sources.

Two tools: `lookup` reads a price table, `calc` does arithmetic behind an allow-list (Lesson 10, section 6). The table hides three surprises: a near-miss key, pointers (`go:<key>` means the answer lives under another key), and a key that does not exist.

```python
import re, difflib

TABLE = {"price:apple": "3", "price:pear": "5", "price:fig": "7", "price:plum": "4",
         "discount:fig": "50",                     # percent off
         "best:monday": "go:price:pear",           # a pointer: look this key up next
         "hold": "go:best:tuesday", "best:tuesday": "go:price:fig"}

def lookup(key):
    if key in TABLE:
        return TABLE[key]
    near = difflib.get_close_matches(key, list(TABLE), n=1, cutoff=0.9)
    hint = f" Did you mean '{near[0]}'?" if near else " No similar key exists."
    return f"error: unknown key '{key}'.{hint}"   # written for the model to act on

SAFE = re.compile(r"[0-9+\-*/(). ]+")
def calc(expr):
    if not SAFE.fullmatch(expr):
        return f"error: calc takes digits and + - * / ( ) only, got '{expr}'"
    try:
        v = eval(expr, {"__builtins__": {}}, {})   # safe only because of the allow-list
    except Exception as e:
        return f"error: {type(e).__name__}"
    return str(int(v)) if v == int(v) else str(v)

TOOLS = {"lookup": lookup, "calc": calc}          # finish is handled by the loop

def T(name, q, keys, formula, expected, **kw):
    return dict(name=name, q=q, keys=keys, formula=formula, expected=expected, **kw)

TASKS = [
    T("simple", "3 apples and 2 pears?", ["price:apple", "price:pear"], "3*{price:apple}+2*{price:pear}", "19"),
    T("one_item", "4 figs?", ["price:fig"], "4*{price:fig}", "28"),
    T("typo", "5 plums?", ["price:plums"], "5*{price:plums}", "20"),
    T("pointer", "2 of Monday's best seller?", ["best:monday"], "2*{best:monday}", "10"),
    T("pointer2", "3 of the item on hold?", ["hold"], "3*{hold}", "21"),
    T("discount", "2 figs after the fig discount?", ["price:fig", "discount:fig"],
      "2*{price:fig}*(100-{discount:fig})/100", "7",
      trap=dict(keys=["price:fig"], formula="2*{price:fig}")),     # a first attempt skips the discount
    T("missing", "2 durians?", ["price:durian"], "2*{price:durian}", "24"),
]
```

`keys` and `formula` are how the script reads each question. `discount` has a scripted missing-step mistake on the first attempt; `missing` cannot be answered with these tools. The model is stateless, like a real one: each call re-reads the transcript, `believe` is what it concludes, and `scripted_model` turns that into ReAct text.

```python
def fill(formula, values):
    return re.sub(r"\{([^}]+)\}", lambda m: values.get(m.group(1), m.group(0)), formula)

def believe(task, trace, memory=()):
    src = task["trap"] if "trap" in task and not memory else task
    keys, formula = list(src["keys"]), src["formula"]
    values, dead, result = {}, set(), None
    for tool, arg, obs in trace:
        if tool == "lookup" and arg in keys:
            hint = re.search(r"Did you mean '([^']+)'", obs)
            if obs.startswith("go:") or hint:          # follow a pointer or a suggestion
                new = obs[3:] if obs.startswith("go:") else hint.group(1)
                keys[keys.index(arg)] = new
                formula = formula.replace("{" + arg + "}", "{" + new + "}")
            elif obs.startswith("error"):
                dead.add(arg)
            else:
                values[arg] = obs
        elif tool == "calc" and not obs.startswith("error"):
            result = obs
    return keys, formula, values, dead, result

def scripted_model(task, trace, memory=()):
    keys, formula, values, dead, result = believe(task, trace, memory)
    if dead:
        return f"Thought: no tool knows {min(dead)}.\nAction: finish[unknown]"
    if result is not None:
        return f"Thought: the calculation gave {result}.\nAction: finish[{result}]"
    todo = [k for k in keys if k not in values]
    if todo:
        return f"Thought: I still need {todo[0]}.\nAction: lookup[{todo[0]}]"
    return f"Thought: I have every value.\nAction: calc[{fill(formula, values)}]"
```

---

## 4. ReAct: Thought, Action, Observation

The ReAct paper (Yao et al., arXiv 2210.03629) has the model alternate reasoning traces and actions. On its question-answering tasks the actions are three verbs written as text, `search[entity]`, `lookup[string]` and `finish[answer]`; the harness runs the tool and appends the observation to the prompt:

```
Thought: I still need best:monday.
Action: lookup[best:monday]
Observation: go:price:pear
```

ReAct's claim, tested on the paper's benchmarks, is that writing the thought helps the model plan, track progress and recover from errors, and that grounding thoughts in observations reduces made-up facts compared with reasoning alone. The scripted thoughts here are decoration, so this harness tests only the machinery: parsing and stopping.

```python
ACTION = re.compile(r"^Action: *(\w+)\[(.*)\] *$", re.M)

def parse(text):
    text = text.split("\nObservation:")[0]        # the model may not write its own observations
    found = ACTION.findall(text)
    if len(found) != 1:
        return None, "error: reply with exactly one line 'Action: tool[arg]', e.g. Action: lookup[price:fig]"
    tool, arg = found[0]
    if tool not in TOOLS and tool != "finish":
        return None, f"error: unknown tool '{tool}'. Valid: calc, finish, lookup"
    return (tool, arg), None

def react(task, model, memory=(), max_steps=8, max_format_errors=2):
    trace, seen, errors = [], set(), 0
    run = dict(model_calls=0, tool_calls=0, wasted=0, answer=None)
    for _ in range(max_steps):                         # stop: step budget
        run["model_calls"] += 1
        action, err = parse(model(task, trace, memory))
        if err:
            errors += 1
            trace.append(("format", "", err))          # fed back as the observation
            if errors >= max_format_errors:            # stop: error ceiling
                return dict(run, stop="format_errors", trace=trace)
            continue
        tool, arg = action
        if tool == "finish":
            return dict(run, answer=arg, stop="finished", trace=trace)
        if (tool, arg) in seen:                        # stop: loop detection
            return dict(run, stop="loop", trace=trace)
        seen.add((tool, arg))
        obs = TOOLS[tool](arg)
        run["tool_calls"] += 1
        run["wasted"] += obs.startswith("error")
        trace.append((tool, arg, obs))
    return dict(run, stop="step_budget", trace=trace)
```

### Parser failure modes

Free text is a weaker contract than a JSON schema, and each way it breaks needs a named outcome. A second fake model replays fixed replies on `one_item` (answer 28):

```python
class Scripted:
    def __init__(self, replies):
        self.replies = list(replies)
    def __call__(self, task, trace, memory=()):
        return self.replies.pop(0) if self.replies else "Thought: still thinking."

FIG, REST = TASKS[1], ["Action: calc[4*7]", "Action: finish[28]"]
CASES = {
    "malformed, then fixed": ["Action: lookup(price:fig)", "Action: lookup[price:fig]"] + REST,
    "writes its own observation": ["Action: lookup[price:fig]\nObservation: 99\nAction: finish[396]"] + REST,
    "unknown tool": ["Action: search[fig price]", "Action: lookup[price:fig]"] + REST,
    "repeats itself": ["Action: lookup[price:fig]"] * 5,
    "never acts": [],
    "wanders": [f"Action: lookup[item{i}]" for i in range(20)],
}
for name, replies in CASES.items():
    r = react(FIG, Scripted(replies))
    print(f"{name:27} stop={r['stop']:13} answer={r['answer']!s:5} model={r['model_calls']} tools={r['tool_calls']}")
```

```text
malformed, then fixed       stop=finished      answer=28    model=4 tools=2
writes its own observation  stop=finished      answer=28    model=3 tools=2
unknown tool                stop=finished      answer=28    model=4 tools=2
repeats itself              stop=loop          answer=None  model=2 tools=1
never acts                  stop=format_errors answer=None  model=2 tools=0
wanders                     stop=step_budget   answer=None  model=8 tools=8
```

- **Malformed action:** do not guess what the model meant. Return an error that shows the correct form, and count it.
- **It writes its own observation** (`Observation: 99`). Cut the reply at `Observation:`, as a stop sequence would; without the cut the reply holds a second action, `finish[396]`, built on an invented number.
- **Unknown tool:** name the valid ones in the error (Lesson 10).
- **Repeats itself:** the second identical `(tool, arg)` stops the run. The ReAct paper's error analysis on HotpotQA counts the model repeating its previous thoughts and actions as a reasoning error, and notes that uninformative search results derail it.
- **Never acts** ends on the error ceiling. **Wanders** (a new useless action each turn, so loop detection never fires) ends on the step budget with 8 wasted tool calls.

The paper also uses a budget as a switch: if ReAct has not answered within a step limit (7 steps on HotpotQA, 5 on FEVER), it backs off to self-consistent chain-of-thought. **A step budget is a decision point, not only a kill switch:** return a partial answer, change strategy, or escalate to a person.

---

## 5. Planning: Plan-and-Execute and Replanning

Plan-and-Solve prompting (Wang et al., arXiv 2305.04091) has the model first devise a plan that divides the task into subtasks, then carry them out. Its abstract aims the plan at missing-step errors of zero-shot chain-of-thought. The agent version goes further: **the model writes the plan once and a plain executor runs it, with no model call between steps.**

```python
STEP = re.compile(r"^\d+\. *(\w+)\[(.*)\] *$", re.M)

def scripted_planner(task, trace, memory=()):
    keys, formula, values, dead, result = believe(task, trace, memory)
    if dead:
        return "Plan:\n1. finish[unknown]"
    steps = [f"lookup[{k}]" for k in keys if k not in values] + [f"calc[{formula}]"]
    return "Plan:\n" + "\n".join(f"{i}. {s}" for i, s in enumerate(steps, 1))

def plan_execute(task, planner, memory=(), replan=True, max_replans=3):
    trace, raw = [], {}
    run = dict(model_calls=0, tool_calls=0, wasted=0, answer=None, replans=0)
    while True:
        run["model_calls"] += 1
        for tool, arg in STEP.findall(planner(task, trace, memory)):
            if tool == "finish":
                return dict(run, answer=arg, stop="finished", trace=trace)
            if tool == "calc":
                arg = fill(arg, raw)                       # {key} placeholders bound at run time
            obs = TOOLS[tool](arg) if tool in TOOLS else f"error: unknown tool '{tool}'"
            run["tool_calls"] += 1                         # no model call between steps
            trace.append((tool, arg, obs))
            if obs.startswith("error"):
                run["wasted"] += 1
                break                                      # a hard error ends this plan
            if tool == "lookup":
                raw[arg] = obs                             # stored as-is: the executor does not read it
            if tool == "calc":
                return dict(run, answer=obs, stop="finished", trace=trace)
        if not replan:
            return dict(run, stop="plan_failed", trace=trace)
        if run["replans"] == max_replans:                  # stop: replan budget
            return dict(run, stop="replan_budget", trace=trace)
        run["replans"] += 1
```

- **The executor is dumb on purpose.** It binds placeholders to earlier results but does not interpret them. A pointer like `go:price:pear` is stored as a value and fails only when `calc` rejects it. That is the price of skipping the model between steps: **a surprise is noticed late, and the steps in between are wasted.**
- **A replan sees the whole transcript** and plans only what is still unresolved.
- **Replanning is bounded.** `pointer2` needs two replans, one per hop it could not foresee; with `max_replans=1` it stops on `replan_budget` with no answer.

---

## 6. Reflection: Retry With Feedback

Reflexion (Shinn et al., arXiv 2303.11366) improves an agent across attempts without changing weights. An Actor (chain-of-thought or ReAct in the paper) makes an attempt, an Evaluator scores it, a Self-Reflection step turns the score into a short written lesson, and that lesson goes into an episodic memory (usually one to three entries) that the next attempt reads. The feedback can be a scalar or free text, from outside the agent or simulated inside it.

What decides whether reflection helps is **where the evaluator's signal comes from**. Three evaluators on the same ReAct actor:

```python
def external_check(task, run):            # ground truth from outside: tests, a validator, exact match
    return run["answer"] == task["expected"], 0

def self_critique(task, run, memory=()):  # the same model re-reads its own work: one model call
    keys, formula, values, dead, result = believe(task, run["trace"], memory)
    return bool(dead) or result == run["answer"], 1

def weak_check(task, run):                # cannot catch the bug: is the answer a number?
    return (run["answer"] or "").replace(".", "", 1).isdigit(), 0

def reflect_loop(task, evaluator, max_trials=3, stop_on_repeat=True):
    memory, failed = [], []
    total = dict(model_calls=0, tool_calls=0, wasted=0, trials=0, reflections=0)
    while True:
        run = react(task, scripted_model, memory)
        total["trials"] += 1
        for k in ("model_calls", "tool_calls", "wasted"):
            total[k] += run[k]
        ok, calls = evaluator(task, run)
        total["model_calls"] += calls
        if ok:
            return dict(total, answer=run["answer"], stop="accepted")
        if total["trials"] == max_trials:                  # stop: trial budget
            return dict(total, answer=run["answer"], stop="trial_budget")
        if stop_on_repeat and run["answer"] in failed:     # stop: no progress
            return dict(total, answer=run["answer"], stop="no_progress")
        failed.append(run["answer"])
        memory = memory + [f"Reflection: {run['answer']} failed the check. Look for a skipped step."]
        total["reflections"] += 1
        total["model_calls"] += 1                          # writing the reflection is a model call

for t in TASKS[5:]:
    for ev in (external_check, self_critique, weak_check):
        r = reflect_loop(t, ev)
        print(f"{t['name']:8} {ev.__name__:14} answer={r['answer']:7} stop={r['stop']:12} trials={r['trials']} model={r['model_calls']}")
r = reflect_loop(TASKS[6], external_check, stop_on_repeat=False)
print(f"missing  external, no no-progress rule: stop={r['stop']} trials={r['trials']} model={r['model_calls']}")
```

```text
discount external_check answer=7       stop=accepted     trials=2 model=8
discount self_critique  answer=14      stop=accepted     trials=1 model=4
discount weak_check     answer=14      stop=accepted     trials=1 model=3
missing  external_check answer=unknown stop=no_progress  trials=2 model=5
missing  self_critique  answer=unknown stop=accepted     trials=1 model=3
missing  weak_check     answer=unknown stop=no_progress  trials=2 model=5
missing  external, no no-progress rule: stop=trial_budget trials=3 model=8
```

Here a note always fixes the skipped discount because the script says so; a real model may ignore it. The harness shows the control flow, not the note's quality:

- **With an outside signal, reflection fixes the missing step**, at the cost of a reflection call and a whole second attempt.
- **Self-critique accepts 14.** The critic reasons from the same reading that produced the answer, and charges a call per task for agreeing. Lesson 13 said the same of critics that share the generator's view.
- **A weak check is a false-positive machine.** It passes 14 and fails `unknown`, so it retries the one task no retry can fix. Reflexion reports the same hazard with self-generated unit tests: a flawed suite can pass a wrong program, and the paper links its weaker MBPP Python result to a false-positive rate of 16.3% there against 1.4% on HumanEval.
- **Retrying an unanswerable task burns the budget.** Without the no-progress rule, `missing` runs to the trial cap.

Anthropic's "Building effective agents" calls this shape the evaluator-optimizer workflow and says it fits when there are clear evaluation criteria and iterative refinement provides measurable value.

---

## 7. The Comparison

Same seven tasks, every pattern. Totals over the tasks, from this harness only.

```python
PATTERNS = {
    "ReAct": lambda t: react(t, scripted_model),
    "plan, no replan": lambda t: plan_execute(t, scripted_planner, replan=False),
    "plan + replan": lambda t: plan_execute(t, scripted_planner),
    "ReAct + reflection, external check": lambda t: reflect_loop(t, external_check),
    "ReAct + reflection, self-critique": lambda t: reflect_loop(t, self_critique),
    "ReAct + reflection, weak check": lambda t: reflect_loop(t, weak_check),
}

def score(pattern):
    runs = [(t, PATTERNS[pattern](t)) for t in TASKS]
    return dict(solved=sum(r["answer"] == t["expected"] for t, r in runs),
                model_calls=sum(r["model_calls"] for _, r in runs),
                tool_calls=sum(r["tool_calls"] for _, r in runs),
                wasted=sum(r["wasted"] for _, r in runs))

print(f"{'pattern':35} solved  model  tools  wasted")
for p in PATTERNS:
    s = score(p)
    print(f"{p:35} {s['solved']}/7   {s['model_calls']:5}  {s['tool_calls']:5}  {s['wasted']:6}")
```

```text
pattern                             solved  model  tools  wasted
ReAct                               5/7      25     18       2
plan, no replan                     2/7       7     13       4
plan + replan                       5/7      12     21       5
ReAct + reflection, external check  6/7      33     22       3
ReAct + reflection, self-critique   5/7      32     18       2
ReAct + reflection, weak check      5/7      28     19       3
```

To see how the gap moves as tasks get more dependent, build pointer chains of growing depth:

```python
def chain_task(depth):
    links = [f"link{depth}_{i}" for i in range(depth)]
    for i, k in enumerate(links):
        TABLE[k] = "go:" + (links[i + 1] if i + 1 < depth else "price:apple")
    start = links[0] if links else "price:apple"
    return T(f"chain{depth}", "", [start], "2*{" + start + "}", "6")

for d in range(5):
    t = chain_task(d)
    a, b = react(t, scripted_model, max_steps=20), plan_execute(t, scripted_planner, max_replans=10)
    print(f"depth {d}: ReAct {a['model_calls']} model / {a['tool_calls']} tool calls;"
          f" plan+replan {b['model_calls']} model / {b['tool_calls']} tool calls, {b['wasted']} wasted")
```

```text
depth 0: ReAct 3 model / 2 tool calls; plan+replan 1 model / 2 tool calls, 0 wasted
depth 1: ReAct 4 model / 3 tool calls; plan+replan 2 model / 4 tool calls, 1 wasted
depth 2: ReAct 5 model / 4 tool calls; plan+replan 3 model / 6 tool calls, 2 wasted
depth 3: ReAct 6 model / 5 tool calls; plan+replan 4 model / 8 tool calls, 3 wasted
depth 4: ReAct 7 model / 6 tool calls; plan+replan 5 model / 10 tool calls, 4 wasted
```

What the harness shows, and what it does not:

- **Plan-and-execute without replanning is brittle.** It solves only the two tasks with no surprise in them.
- **With replanning it solves what ReAct solves in about half the model calls** (12 against 25), and wastes more tool calls (5 against 2): each surprise costs a failed step before the planner sees it.
- **The saving is fixed; the waste grows.** On a chain of depth `d`, ReAct makes `d + 3` model calls and `d + 2` tool calls; plan-and-execute makes `d + 1` model calls and `2d + 2` tool calls, `d` of them wasted. The check asserts this up to depth 8. Cheap, side-effect-free tools favour planning; slow, rate-limited or state-changing tools do not.
- **Only reflection with a real signal fixed `discount`,** for 8 extra model calls over plain ReAct. Self-critique cost 7 extra and the weak check 3 extra, and neither fixed anything.
- **Nothing fixed `missing`.** The right outcome is a fast, honest "unknown", and the stop conditions make it fast.
- **Not measured:** tokens per call (planner and reflection prompts are longer than a ReAct step), latency, and how often a real model makes these mistakes.

---

## 8. Stop Conditions and Human in the Loop, per Pattern

Each pattern puts Lesson 10's controls and Lesson 11's approval in a different place. Anthropic's "Building effective agents" asks for the same: human checkpoints and stopping conditions such as a maximum number of iterations.

| Pattern | Stop conditions | Where the human goes |
|---|---|---|
| ReAct | step budget, loop detection, format-error ceiling, cost cap | at each irreversible action, when the model picks it (Lesson 10's gate, Lesson 11's suspend) |
| Plan-and-execute | replan budget, plus a step budget per plan | on the plan, before anything runs. **A replan invalidates the approval** |
| Reflection | trial budget, no-progress rule, one cost cap across all attempts | before retrying any attempt that had side effects; otherwise use idempotency keys per (run, attempt, step), as in Lesson 11 |

- **Plan approval is cheap only if plans are stable.** The harness needed 5 replans on 7 tasks, and each would be another trip to the approver. If replans are common, approve the dangerous steps instead of the plan.
- **Budgets compose.** Three trials of an 8-step ReAct actor can spend 24 model calls plus reflections. Cap the whole task, and report stop reasons per pattern as Lesson 10 asked.

---

## 9. Pitfalls Checklist

1. A forgiving parser that takes the first `Action:` it sees, so an invented `Observation:` and a second action slip through.
2. Guessing what a malformed action meant instead of returning an error that shows the correct form.
3. A step budget without loop detection (you pay for every repeat), or loop detection without a step budget (a wandering run never repeats).
4. Calling plan-and-execute "cheaper" without counting wasted steps, replans and planner prompt size.
5. An executor that keeps running after a failed step, or runs an irreversible step from a plan made before a surprise.
6. Replanning with no replan budget, or running every replan under the first plan's approval.
7. Reflection graded by the same model with the same context, or by a check that cannot fail.
8. Retrying an attempt that sent an email, wrote a row or placed an order.
9. Quoting toy counts like these as if they were benchmark results.

---

## Drills

1. Name the three parts of a ReAct step. Which one does the harness write, and why must the model never write it?
2. A reply holds `Action: lookup[price:fig]`, `Observation: 99`, `Action: finish[396]`. What does `parse` return, and what would it return without the cut at `Observation:`?
3. Which stop condition ends each of: the same action twice, a new useless action every turn, no action at all?
4. Plan-and-execute with replanning used 12 model calls and ReAct 25, with the same tasks solved. Give two reasons this does not mean planning is cheaper in your system.
5. On a pointer chain of depth 6, how many model, tool and wasted tool calls does each pattern make? Use the formulas, then run it with `react(..., max_steps=20)`: with the default budget of 8, ReAct stops on `step_budget` before it can finish (the 9 model calls it needs exceed the budget).
6. Why did self-critique cost 7 extra calls and fix nothing? What would the critic need to help?
7. Why does the reflection loop stop on `missing` after two trials, and what happens without that rule?
8. A product manager wants a human to approve every run. Which pattern do you pick, and what happens to the approval on a replan?

## Homework

1. Run the code and reproduce every table here. Then add a task whose lookup returns an impossible value (a negative price) and decide which pattern can catch it without an extra model call.
2. Add a `max_cost` cap on model calls across all attempts of `reflect_loop`, and report which tasks a cap of 6 changes.
3. Make `plan_execute` replan as soon as a lookup returns `go:` instead of waiting for `calc` to fail. Measure wasted tool calls on the depth sweep.
4. Add a `place_order` tool flagged dangerous, implement plan approval as a suspend (Lesson 11), and show that a replan which changes the order step forces a second approval.
5. Put a real model behind the same `model(task, trace, memory)` signature, keep the parser and stop conditions, and report the stop-reason distribution over 20 runs per pattern. Do not rank patterns inside the run-to-run spread (Lesson 13).

---

## Sources

Read for this lesson on 2026-12-08:

- Yao et al., "ReAct: Synergizing Reasoning and Acting in Language Models", arXiv 2210.03629. The abstract (interleaved reasoning and actions; HotpotQA, FEVER, ALFWorld, WebShop; reported absolute success-rate gains of 34% on ALFWorld and 10% on WebShop) and roughly the first 100,000 characters of the HTML full text (the `search`/`lookup`/`finish` action space, the HotpotQA error analysis, the back-off to CoT-SC after 7 or 5 steps). The rest of the HTML, including appendices, was not read.
- Shinn et al., "Reflexion: Language Agents with Verbal Reinforcement Learning", arXiv 2303.11366. The abstract and the HTML sections on the Actor, Evaluator and Self-Reflection components, the bounded reflection memory, self-generated unit tests and their false-positive rates, and the limitations.
- Wang et al., "Plan-and-Solve Prompting", arXiv 2305.04091. The abstract only.
- Anthropic, "Building effective agents" (anthropic.com/engineering/building-effective-agents): workflows against agents, the evaluator-optimizer workflow, ground truth from the environment, human checkpoints, stopping conditions.

Every count in sections 4 to 8 comes from this lesson's scripted harness and is asserted by `test/lesson_code/ai34_check.py`. None is a result from the sources above.

## Further reading (not consulted)

ReWOO and other planners that bind variables across steps; Tree of Thoughts; studies of LLM self-critique; any agent framework's own plan-and-execute implementation.

*Last reviewed: 2026-12-08.*
