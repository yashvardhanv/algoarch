"""Runs the python blocks of data/new_lessons/ai34-react-planning-reflection.md in order, checks that every printed
output matches the ```text block that follows it, and then checks the harness against an independent resolver of the
price table, hand-derived per-task counts, closed-form counts for pointer chains, invariants of each pattern, a fuzz
of the stop conditions, and the numbers the prose quotes."""
import re, sys, io, contextlib, random
from fractions import Fraction

src = open(sys.argv[1], encoding='utf-8').read()
blocks = re.findall(r"```(\w*)\n(.*?)```", src, re.S)
ns, outputs = {}, 0
for i, (lang, body) in enumerate(blocks):
    if lang != "python":
        continue
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        exec(body, ns)
    out = "\n".join(l.rstrip() for l in buf.getvalue().rstrip("\n").split("\n")) if buf.getvalue() else ""
    if out:
        assert i + 1 < len(blocks) and blocks[i + 1][0] == "text", f"python block {i} prints but no ```text block follows"
        want = blocks[i + 1][1].rstrip("\n")
        assert out == want, f"output of python block {i} differs from the lesson:\n--- got\n{out}\n--- lesson\n{want}"
        outputs += 1
assert outputs == 4, outputs

g = ns.__getitem__
TABLE, lookup, calc, TOOLS, TASKS = g('TABLE'), g('lookup'), g('calc'), g('TOOLS'), g('TASKS')
parse, react, Scripted, scripted_model = g('parse'), g('react'), g('Scripted'), g('scripted_model')
plan_execute, scripted_planner = g('plan_execute'), g('scripted_planner')
reflect_loop, external_check, self_critique, weak_check = g('reflect_loop'), g('external_check'), g('self_critique'), g('weak_check')
score, chain_task, PATTERNS = g('score'), g('chain_task'), g('PATTERNS')
assert set(TOOLS) == {"lookup", "calc"}

# ---- tools -------------------------------------------------------------------------------------------------------------
for k, v in list(TABLE.items()):
    assert lookup(k) == v
assert "Did you mean 'price:plum'?" in lookup("price:plums")
assert lookup("price:durian").startswith("error") and "No similar key" in lookup("price:durian")
assert "Did you mean" not in lookup("weather:today")
rnd = random.Random(34)
for _ in range(300):                                    # calc against python on random integer expressions
    a, b, c = (rnd.randint(0, 99) for _ in range(3))
    op1, op2 = rnd.choice("+-*"), rnd.choice("+-*")
    e = f"({a}{op1}{b}){op2}{c}" if rnd.random() < .5 else f"{a}{op1}{b}{op2}{c}"
    assert calc(e) == str(eval(e)), e
assert calc("7/2") == "3.5" and calc("2*7*50/100") == "7" and calc("1/0") == "error: ZeroDivisionError"
for bad in ("__import__('os').system('id')", "2*go:price:pear", "abs(-3)", "1e3", "x"):
    assert calc(bad).startswith("error"), bad
assert calc("(1+") .startswith("error")

# ---- ground truth from the table, resolved independently ---------------------------------------------------------------
def resolve(key, hops=0):
    if key not in TABLE or hops > 50:
        return None
    v = TABLE[key]
    return resolve(v[3:], hops + 1) if v.startswith("go:") else Fraction(v)

def truth(task, which=None):
    spec = which or task
    out = spec["formula"]
    for k in spec["keys"]:
        k2 = "price:plum" if k == "price:plums" else k        # the one near-miss key, fixed by hand
        val = resolve(k2)
        if val is None:
            return None
        out = out.replace("{" + k + "}", f"Fraction({val.numerator},{val.denominator})")
    v = eval(out, {"Fraction": Fraction})
    return str(v.numerator) if v.denominator == 1 else str(float(v))

by = {t["name"]: t for t in TASKS}
assert len(TASKS) == 7
for t in TASKS:
    if t["name"] == "missing":
        assert truth(t) is None
    else:
        assert truth(t) == t["expected"], t["name"]
assert truth(by["discount"], by["discount"]["trap"]) == "14" != by["discount"]["expected"]

# ---- the parser ----------------------------------------------------------------------------------------------------------
assert parse("Action: lookup[price:fig]") == (("lookup", "price:fig"), None)
assert parse("Thought: x\nAction: calc[2*(3+4)]") == (("calc", "2*(3+4)"), None)
assert parse("Action: finish[28]")[0] == ("finish", "28")
assert parse("Action: lookup(price:fig)")[0] is None
assert parse("Thought: nothing to do")[0] is None
e = parse("Action: search[x]"); assert e[0] is None and "search" in e[1] and "lookup" in e[1]
assert parse("Action: lookup[a]\nAction: lookup[b]")[0] is None                     # one action per step
assert parse("Action: lookup[a]\nObservation: 9\nAction: finish[9]")[0] == ("lookup", "a")
assert parse("Action: lookup[a]\nObservation: 9\nThought: ok\nAction: finish[9]")[0] == ("lookup", "a")

# ---- ReAct, per task, hand-derived: (answer, model calls, tool calls, wasted) ------------------------------------------------
REACT = dict(simple=("19", 4, 3, 0), one_item=("28", 3, 2, 0), typo=("20", 4, 3, 1), pointer=("10", 4, 3, 0),
             pointer2=("21", 5, 4, 0), discount=("14", 3, 2, 0), missing=("unknown", 2, 1, 1))
for t in TASKS:
    r = react(t, scripted_model)
    assert (r["answer"], r["model_calls"], r["tool_calls"], r["wasted"]) == REACT[t["name"]], (t["name"], r)
    assert r["stop"] == "finished" and r["model_calls"] == r["tool_calls"] + 1
    for tool, arg, obs in r["trace"]:
        assert TOOLS[tool](arg) == obs                                                   # nothing invented
    assert r["wasted"] == sum(o.startswith("error") for _, _, o in r["trace"])

# ---- plan-and-execute: (answer, model calls, tool calls, wasted, replans) ------------------------------------------------------
PLAN = dict(simple=("19", 1, 3, 0, 0), one_item=("28", 1, 2, 0, 0), typo=("20", 2, 3, 1, 1), pointer=("10", 2, 4, 1, 1),
            pointer2=("21", 3, 6, 2, 2), discount=("14", 1, 2, 0, 0), missing=("unknown", 2, 1, 1, 1))
for t in TASKS:
    calls = [0]
    def counted(*a, **k):
        calls[0] += 1
        return scripted_planner(*a, **k)
    r = plan_execute(t, counted)
    assert (r["answer"], r["model_calls"], r["tool_calls"], r["wasted"], r["replans"]) == PLAN[t["name"]], (t["name"], r)
    assert calls[0] == r["model_calls"] == r["replans"] + 1                    # no hidden model calls between steps
    for tool, arg, obs in r["trace"]:
        assert TOOLS[tool](arg) == obs
    r0 = plan_execute(t, scripted_planner, replan=False)
    assert r0["model_calls"] == 1 and r0["replans"] == 0
    assert (r0["answer"] is not None) == (t["name"] in ("simple", "one_item", "discount")), (t["name"], r0)
    if r0["answer"] is None:
        assert r0["stop"] == "plan_failed" and r0["trace"][-1][2].startswith("error")    # stopped at the first failure
r = plan_execute(by["pointer2"], scripted_planner, max_replans=1)
assert r["stop"] == "replan_budget" and r["answer"] is None and r["model_calls"] == 2
r = plan_execute(by["simple"], lambda *a: "Plan:\nnothing useful", max_replans=3)
assert r["stop"] == "replan_budget" and r["model_calls"] == 4 and r["tool_calls"] == 0
r = plan_execute(by["simple"], lambda *a: "Plan:\n1. search[x]", replan=False)
assert r["wasted"] == 1 and r["stop"] == "plan_failed"

# ---- reflection -------------------------------------------------------------------------------------------------------------
for t in TASKS:
    base = react(t, scripted_model)
    ok = base["answer"] == t["expected"]
    ext = reflect_loop(t, external_check)
    if ok:                                                  # a real signal costs nothing on tasks already right
        assert ext["trials"] == 1 and ext["model_calls"] == base["model_calls"] and ext["answer"] == base["answer"]
    sc = reflect_loop(t, self_critique)
    assert sc["answer"] == base["answer"] and sc["trials"] == 1 and sc["model_calls"] == base["model_calls"] + 1
    wk = reflect_loop(t, weak_check)
    assert (wk["answer"] == t["expected"]) == ok                                       # the weak check fixes nothing
    one = reflect_loop(t, external_check, max_trials=1)
    assert one["trials"] == 1 and one["reflections"] == 0 and one["answer"] == base["answer"]
d = reflect_loop(by["discount"], external_check)
assert d["answer"] == "7" and d["trials"] == 2 and d["reflections"] == 1 and d["stop"] == "accepted"
assert d["model_calls"] == 3 + 1 + 4 and d["tool_calls"] == 2 + 3
m = reflect_loop(by["missing"], external_check)
assert m["stop"] == "no_progress" and m["trials"] == 2 and m["reflections"] == 1
m = reflect_loop(by["missing"], external_check, stop_on_repeat=False)
assert m["stop"] == "trial_budget" and m["trials"] == 3 and m["reflections"] == 2 and m["model_calls"] == 3 * 2 + 2
for k in (2, 4, 5):
    m = reflect_loop(by["missing"], external_check, max_trials=k, stop_on_repeat=False)
    assert m["trials"] == k and m["reflections"] == k - 1
assert weak_check(by["discount"], dict(answer="14"))[0] and not weak_check(by["missing"], dict(answer="unknown"))[0]
assert not weak_check(by["missing"], dict(answer=None))[0]

# ---- totals and the numbers the prose quotes --------------------------------------------------------------------------------
S = {p: score(p) for p in PATTERNS}
want = {"ReAct": (5, 25, 18, 2), "plan, no replan": (2, 7, 13, 4), "plan + replan": (5, 12, 21, 5),
        "ReAct + reflection, external check": (6, 33, 22, 3), "ReAct + reflection, self-critique": (5, 32, 18, 2),
        "ReAct + reflection, weak check": (5, 28, 19, 3)}
for p, w in want.items():
    assert tuple(S[p][k] for k in ("solved", "model_calls", "tool_calls", "wasted")) == w, (p, S[p])
R, P = S["ReAct"], S["plan + replan"]
assert f"({P['model_calls']} against {R['model_calls']})" in src
assert f"({P['wasted']} against {R['wasted']})" in src
assert f"used {P['model_calls']} model calls and ReAct {R['model_calls']}" in src
replans = sum(plan_execute(t, scripted_planner)["replans"] for t in TASKS)
assert replans == 5 and f"needed {replans} replans on 7 tasks" in src
for p, word in (("external check", "for {} extra model calls"), ("self-critique", "Self-critique cost {} extra"),
                ("weak check", "the weak check {} extra")):
    extra = S["ReAct + reflection, " + p]["model_calls"] - R["model_calls"]
    assert word.format(extra) in src, (p, extra)
assert "why did self-critique cost 7 extra calls" in src.lower()
assert S["plan, no replan"]["solved"] == 2 and "solves only the two tasks" in src

# ---- pointer chains: closed form ----------------------------------------------------------------------------------------------
for dep in range(9):
    t = chain_task(dep)
    a = react(t, scripted_model, max_steps=40)
    b = plan_execute(t, scripted_planner, max_replans=40)
    assert a["answer"] == b["answer"] == "6" == truth(t)
    assert (a["model_calls"], a["tool_calls"], a["wasted"]) == (dep + 3, dep + 2, 0), (dep, a)
    assert (b["model_calls"], b["tool_calls"], b["wasted"], b["replans"]) == (dep + 1, 2 * dep + 2, dep, dep), (dep, b)
    if dep:
        c = plan_execute(t, scripted_planner, max_replans=dep - 1)
        assert c["stop"] == "replan_budget" and c["answer"] is None
    if dep + 3 > 8:                                           # the default step budget cuts a long chain
        assert react(t, scripted_model)["stop"] == "step_budget"
for phrase in ("`d + 3` model calls", "`d + 2` tool calls", "`d + 1` model calls", "`2d + 2` tool calls", "up to depth 8"):
    assert phrase in src, phrase
w6 = plan_execute(chain_task(6), scripted_planner, max_replans=40)["wasted"]
assert w6 == 6 and "`d` of them wasted" in src                      # wasted equals depth, not depth + 1
r6 = react(chain_task(6), scripted_model)
assert r6["stop"] == "step_budget" and "the 9 model calls it needs exceed the budget" in src   # drill 5's warning
assert react(chain_task(6), scripted_model, max_steps=20)["model_calls"] == 9 and "max_steps=20" in src
p2 = plan_execute(by["pointer2"], scripted_planner)["replans"]
assert p2 == 2 and "`pointer2` needs two replans" in src
# budgets compose: 3 trials of an 8-step actor, counted by running a reflection loop whose actor never finishes
never = dict(name="never", q="", keys=[f"never{i}" for i in range(20)], formula="0", expected="1")
for i in range(20):
    TABLE[f"never{i}"] = "1"
spend = reflect_loop(never, external_check, stop_on_repeat=False)
assert spend["trials"] == 3 and spend["model_calls"] - spend["reflections"] == 3 * 8 == 24
assert "can spend 24 model calls plus reflections" in src

# ---- stop conditions under fuzz --------------------------------------------------------------------------------------------------
POOL = ["Action: lookup[price:fig]", "Action: lookup[nope]", "Action: calc[4*7]", "Action: calc[x]", "Thought: hm",
        "Action: lookup(price:fig)", "Action: search[a]", "Action: finish[28]", "Action: lookup[price:apple]",
        "Action: lookup[price:pear]\nObservation: 1\nAction: finish[1]"]
fr = random.Random(7)
for _ in range(3000):
    replies = [fr.choice(POOL) for _ in range(fr.randint(0, 12))]
    ms, mf = fr.randint(1, 10), fr.randint(1, 4)
    r = react(by["one_item"], Scripted(replies), max_steps=ms, max_format_errors=mf)
    assert r["model_calls"] <= ms and r["tool_calls"] <= r["model_calls"]
    fmt = sum(1 for tool, _, _ in r["trace"] if tool == "format")
    assert fmt <= mf and (r["stop"] != "format_errors" or fmt == mf)
    acts = [(tool, arg) for tool, arg, _ in r["trace"] if tool != "format"]
    assert len(acts) == len(set(acts)) == r["tool_calls"]                              # no tool call runs twice
    assert r["stop"] in ("finished", "loop", "format_errors", "step_budget")
    assert (r["answer"] is not None) == (r["stop"] == "finished")
    if r["stop"] == "step_budget":
        assert r["model_calls"] == ms
    for tool, arg, obs in r["trace"]:
        if tool != "format":
            assert TOOLS[tool](arg) == obs and not arg.startswith("price:pear\n")
r = react(by["one_item"], Scripted(["Action: lookup[price:fig]"] * 5))
assert r["stop"] == "loop" and r["tool_calls"] == 1 and r["model_calls"] == 2
r = react(by["one_item"], Scripted(["Action: lookup[price:fig]\nObservation: 99\nAction: finish[396]",
                                     "Action: calc[4*7]", "Action: finish[28]"]))
assert r["answer"] == "28" and r["trace"][0] == ("lookup", "price:fig", "7")
print("ai34 code checks passed")
