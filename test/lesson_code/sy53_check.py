"""Runs the python blocks of data/new_lessons/sy53-workflow-orchestration.md and checks the claims made about them:
a crash at every append point against an uncrashed run (log and effects, with and without idempotency), the saga path,
blocked-on-signal and blocked-on-timer, every determinism case in the table, and the replay-cost formulas."""
import re, sys, copy
src = open(sys.argv[1], encoding='utf-8').read()
ns = {}
for b in re.findall(r"```python\n(.*?)```", src, re.S):
    exec(b, ns)
World, Engine, Shop, start, drive = ns['World'], ns['Engine'], ns['Shop'], ns['start'], ns['drive']
activity, sleep, wait_signal, now = ns['activity'], ns['sleep'], ns['wait_signal'], ns['now']
checkout, bad_flow, good_flow, LOCAL_CLOCK = ns['checkout'], ns['bad_flow'], ns['good_flow'], ns['LOCAL_CLOCK']
NonDeterminism, WorkerCrash, ActivityError, Retryable = ns['NonDeterminism'], ns['WorkerCrash'], ns['ActivityError'], ns['Retryable']

ORDER = {'sku': 'sku1', 'amount': 25, 'hold': 60}

def fresh(shop, order=ORDER, signal=True):
    w = World()
    if signal:
        w.inbox['approve'] = True
    start(w, 'o1', order)
    return w, shop.activities()

def crashes_only(fn, *a):
    try:
        fn(*a)
    except NonDeterminism:
        return True
    return False

# ---- the uncrashed run: result, log shape, effects --------------------------------------------------------------------
shop = Shop()
w, acts = fresh(shop)
status = drive(w, 'o1', checkout, acts)
ref = copy.deepcopy(w.histories['o1'])
assert status == ('done', {'status': 'shipped', 'waited': 60}), status
assert [e['t'] for e in ref] == ['Started', 'Scheduled', 'Completed', 'Scheduled', 'Completed', 'Now', 'TimerStarted',
                                 'TimerFired', 'Signal', 'Scheduled', 'Completed', 'Now', 'Done'], [e['t'] for e in ref]
assert len(ref) == 13 and w.t == 60
assert sorted(shop.done) == [('charge', 'o1:3'), ('reserve', 'o1:1'), ('ship', 'o1:9')] and set(shop.done.values()) == {1}
# replaying a finished log runs nothing and changes nothing
before_h, before_s = copy.deepcopy(w.histories['o1']), dict(shop.done)
assert drive(w, 'o1', checkout, acts) == status and w.histories['o1'] == before_h and shop.done == before_s

# ---- a crash at every one of the 12 append points ----------------------------------------------------------------------
appends = len(ref) - 1
assert appends == 12
completed_points = [k for k in range(appends) if ref[1 + k]['t'] == 'Completed']
assert completed_points == [1, 3, 9]
dup_points = 0
for k in range(appends):
    for idem in (True, False):
        s = Shop(idempotent=idem)
        w, acts = fresh(s)
        st = drive(w, 'o1', checkout, acts, budget=k)
        assert st == ('done', {'status': 'shipped', 'waited': 60}), (k, st)
        assert w.histories['o1'] == ref, (k, idem)                  # the log is correct and complete at every crash point
        extra = sum(c - 1 for c in s.done.values())
        assert set(s.done) == set(shop.done)
        if idem:
            assert extra == 0 and set(s.done.values()) == {1}, (k, s.done)
        else:
            want = 1 if ref[1 + k]['t'] == 'Completed' else 0        # dies after the effect, before its log entry
            assert extra == want, (k, extra, s.done)
            dup_points += extra
assert dup_points == 3

# ---- crashing twice in a row, in the same place, still ends the same --------------------------------------------------------
s = Shop(idempotent=False)
w, acts = fresh(s)
for _ in range(3):
    try:
        Engine(w, acts, budget=2).run('o1', checkout)
    except WorkerCrash:
        pass
assert drive(w, 'o1', checkout, acts) == status and w.histories['o1'] == ref

# ---- waiting on a signal that has not arrived, and on a timer -------------------------------------------------------
s = Shop()
w, acts = fresh(s, signal=False)
assert drive(w, 'o1', checkout, acts) == ('blocked',) and w.t == 60               # the timer was advanced, the signal is missing
assert [e['t'] for e in w.histories['o1']][-1] == 'TimerFired'
w.inbox['approve'] = True
assert drive(w, 'o1', checkout, acts) == status and w.histories['o1'] == ref
w2, acts2 = fresh(Shop())
assert Engine(w2, acts2).run('o1', checkout) == ('blocked', 60)                  # the timer reports when to wake
assert w2.t == 0

# ---- the saga path: charge fails, release runs, crash at every point ----------------------------------------------------
s = Shop(charge_fails=True)
w, acts = fresh(s)
sst = drive(w, 'o1', checkout, acts)
sref = copy.deepcopy(w.histories['o1'])
assert sst == ('done', 'cancelled') and [e['t'] for e in sref] == ['Started', 'Scheduled', 'Completed', 'Scheduled', 'Failed', 'Scheduled', 'Completed', 'Done']
assert len(sref) == 8 and sref[4]['error'] == 'card declined'
assert sorted(s.done) == [('release', 'o1:5'), ('reserve', 'o1:1')]                  # charge never took effect
for k in range(len(sref) - 1):
    s2 = Shop(charge_fails=True)
    w, acts = fresh(s2)
    assert drive(w, 'o1', checkout, acts, budget=k) == sst and w.histories['o1'] == sref, k
    assert sorted(s2.done) == sorted(s.done) and set(s2.done.values()) == {1}, (k, s2.done)

# ---- determinism: what changes the command sequence, and what does not ----------------------------------------------------
def v_swapped(order):                               # charge before reserve
    yield activity('charge', order['amount'])
    yield activity('reserve', order['sku'])
    return 'x'
def v_timer_first(order):                           # a timer where the log has an activity
    yield sleep(5)
    yield activity('reserve', order['sku'])
    return 'x'
def v_renamed(order):
    yield activity('reserve_stock', order['sku'])
    return 'x'
def v_short(order):                                 # finishes while the log goes on
    yield activity('reserve', order['sku'])
    return 'x'
def v_extra_step(order):                            # asks for more than the log has, after the log's Done
    yield activity('reserve', order['sku'])
    yield activity('charge', order['amount'])
    t0 = yield now()
    yield sleep(order['hold'])
    yield wait_signal('approve')
    yield activity('ship', order['sku'])
    yield now()
    yield activity('audit', 1)
    return 'x'
def v_new_args(order):                              # the same commands with different arguments
    yield activity('reserve', 'other-sku')
    try:
        yield activity('charge', order['amount'] * 2)
    except ActivityError:
        return 'x'
    t0 = yield now()
    yield sleep(order['hold'] * 5)
    yield wait_signal('approve')
    yield activity('ship', 'other-sku')
    waited = (yield now()) - t0
    return {'status': 'shipped', 'waited': waited}
def v_other_signal(order):
    yield activity('reserve', order['sku'])
    yield activity('charge', order['amount'])
    yield now()
    yield sleep(order['hold'])
    yield wait_signal('cancel')
    return 'x'

def replay(wf, history):
    w = World()
    w.inbox['approve'] = True
    w.histories['o1'] = copy.deepcopy(history)
    calls = []
    acts = {n: (lambda a, k, n=n: calls.append(n)) for n in ('reserve', 'charge', 'release', 'ship', 'reserve_stock', 'audit')}
    st = Engine(w, acts).run('o1', wf)
    assert not calls, calls                         # a replay of a finished log never runs an activity
    assert w.histories['o1'] == history
    return st

for wf in (v_swapped, v_timer_first, v_renamed, v_short, v_extra_step, v_other_signal):
    assert crashes_only(replay, wf, ref), wf.__name__
assert replay(v_new_args, ref) == ('done', {'status': 'shipped', 'waited': 60})     # args and timer length are not compared
assert replay(checkout, ref) == status

# a log whose result entry is the wrong kind of entry is refused too
broken = copy.deepcopy(ref)
broken[2] = {'t': 'TimerFired'}
assert crashes_only(replay, checkout, broken)

# ---- the local clock bug, and its fix ----------------------------------------------------------------------------------
w = World()
start(w, 'b', None)
LOCAL_CLOCK['hour'] = 9
calls = []
assert drive(w, 'b', bad_flow, {'reserve': lambda a, k: calls.append('reserve'), 'release': lambda a, k: calls.append('release')}) == ('done', 'ok')
assert calls == ['reserve']
LOCAL_CLOCK['hour'] = 13
assert crashes_only(lambda: Engine(w, {}).run('b', bad_flow))
LOCAL_CLOCK['hour'] = 9
for hour_at_start, hour_at_replay in ((9, 15), (15, 9), (11, 11)):
    w = World()
    start(w, 'g', None)
    w.t = hour_at_start
    done = []
    acts = {'reserve': lambda a, k: done.append('reserve'), 'release': lambda a, k: done.append('release')}
    first = drive(w, 'g', good_flow, acts)
    w.t = hour_at_replay                             # the machine's clock moved; the log still says what it said
    n = len(done)
    assert Engine(w, acts).run('g', good_flow) == first and len(done) == n

# ---- the replay cost, measured against the formulas ----------------------------------------------------------------------
many = ns['chunk_wf'] if 'chunk_wf' in ns else None
assert many is not None, 'the lesson must define chunk_wf'
run_cae = ns['run_with_continue_as_new']

def measure(n, k):
    w = World()
    acts = Shop().activities()
    chunks = run_cae(w, acts, n, k)
    return w.replayed, chunks, max(len(h) for h in w.histories.values())

r1, c1, longest1 = measure(60, 60)
assert (r1, c1, longest1) == (1830, 1, 122) and r1 == 60 * 61 // 2 and longest1 == 2 * 60 + 2
r2, c2, longest2 = measure(60, 10)
assert (r2, c2, longest2) == (330, 6, 22) and r2 == 60 * 11 // 2 and longest2 == 2 * 10 + 2
for n, k in ((12, 12), (12, 4), (30, 5), (20, 1), (7, 7)):
    r, c, lg = measure(n, k)
    assert r == n * (k + 1) // 2 and lg == 2 * k + 2 and c == n // k, (n, k, r, c, lg)
assert 1000 * 1001 // 2 == 500500 and 1000 * 101 // 2 == 50500 and 2 * 1000 + 2 == 2002 and 2 * 100 + 2 == 202
assert 10240 // 3 == 3413 and 51200 // 3 == 17066
assert abs(500500 / 50500 - 9.91) < 0.01

# the carried state really is all that crosses the cut: the last chunk's result says nothing is left
w = World()
assert run_cae(w, Shop().activities(), 5, 2) == 3 and sorted(w.histories) == ['chunk0', 'chunk1', 'chunk2']
assert w.histories['chunk2'][-1]['result'] == {'more': None}
print('sy53 code checks passed')
