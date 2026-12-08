"""Runs the plain python blocks of data/new_lessons/ai37-evals-observability-tooling.md (the lesson's own harness) and
checks them against hand-computed values and brute-force properties. Blocks tagged `python tool-not-run` are DeepEval or
Langfuse code adapted from the docs; they are skipped because those tools are not installed here."""
import re, sys, random
src = open(sys.argv[1], encoding='utf-8').read()
blocks = re.findall(r"```python\n(.*?)```", src, re.S)
assert len(blocks) == 5, f"expected 5 runnable blocks, found {len(blocks)}"
assert src.count("```python tool-not-run") == 3, "the three docs blocks must stay tagged tool-not-run"
ns = {}
for b in blocks:
    exec(b, ns)
g = ns.__getitem__

def close(a, b, tol=1e-12): return abs(a - b) < tol

# ---- section 4: metrics, thresholds, assert ---------------------------------------------------------------------------
faith, claims_of, parse = g('faithfulness'), g('claims_of'), g('parse')
assert claims_of("A is b. C is d! ") == ["a is b", "c is d"]
assert parse("support hours are 9 to 5") == ("support hours", "9 to 5") and parse("hello there") == ("hello there", None)
s, v = faith("refund window is 30 days. refunds are instant", ["refund window is 30 days"])
assert close(s, 1.0) and v == [("refund window is 30 days", "supported"), ("refunds are instant", "unsupported")]
assert close(faith("refund window is 30 days. refunds are instant", ["refund window is 30 days"], mode="supported")[0], 0.5)
assert faith("refund window is 14 days", ["refund window is 30 days"])[1][0][1] == "contradicted"
assert close(faith("refund window is 14 days", ["refund window is 30 days"])[0], 0.0)
ctx = g('CONTEXT')
assert close(faith("warranty is 1 year. warranty covers water damage", ctx)[0], 1.0)          # drill 2
assert close(faith("warranty is 1 year. warranty covers water damage", ctx, mode="supported")[0], 0.5)
try: faith("", ctx); raise SystemExit("empty output must raise")
except ValueError: pass
tc = g('tool_correctness'); rnd_t = random.Random(11)
assert close(tc(["search"], ["search", "lookup"]), 0.5)                       # a skipped required tool costs
assert close(tc(["search", "delete_account"], ["search"]), 1.0)               # an extra call is free by default
assert close(tc(["search", "delete_account"], ["search"], exact=True), 0.0)   # but not under exact match
assert close(tc(["WebSearch", "ToolQuery"], ["WebSearch"]), 1.0)              # the docs page's own example, code behaviour
assert close(tc([], []), 1.0) and close(tc(["a"], []), 0.0) and close(tc([], ["a"]), 0.0)
assert close(tc(["a", "b"], ["b", "a"]), 1.0) and close(tc(["a", "b"], ["b", "a"], exact=True), 0.0)
assert close(tc(["a"], ["a", "a"]), 0.5) and close(tc(["a", "a"], ["a", "a"], exact=True), 1.0)
for _ in range(300):                                                           # brute force: adding calls never lowers it
    exp = [rnd_t.choice("abcd") for _ in range(rnd_t.randint(1, 4))]; cal = [rnd_t.choice("abcde") for _ in range(rnd_t.randint(0, 4))]
    base = tc(cal, exp); assert 0 <= base <= 1 and tc(cal + [rnd_t.choice("abcde")], exp) >= base
    assert close(base, sum(min(cal.count(x), exp.count(x)) for x in set(exp)) / len(exp))
Metric, assert_case = g('Metric'), g('assert_case')
m = Metric("x", lambda c: c["s"], threshold=0.5)
m.measure({"s": 0.5}); assert m.passed()                     # at the threshold passes
m.measure({"s": 0.49}); assert not m.passed()
m0 = Metric("y", lambda c: c["s"], threshold=None); m0.measure({"s": 0.0}); assert m0.passed()
for bad in (1.5, -0.1):
    try: Metric("z", lambda c: 0, threshold=bad); raise SystemExit("bad threshold must raise")
    except ValueError: pass
assert_case({"input": "q", "s": 0.7}, [Metric("a", lambda c: c["s"], 0.6)])
try: assert_case({"input": "q", "s": 0.5}, [Metric("a", lambda c: c["s"], 0.6), Metric("b", lambda c: c["s"], 0.4)]); raise SystemExit("must fail")
except AssertionError as e: assert "'a'" in str(e) and "'b'" not in str(e)
# brute force: lenient >= strict, both in [0,1], and they agree when nothing is unsupported
rnd = random.Random(7)
subjects = ["alpha", "beta", "gamma", "delta"]; vals = ["1", "2", "3"]
for _ in range(500):
    context = [f"{x} is {rnd.choice(vals)}" for x in rnd.sample(subjects, rnd.randint(1, 4))]
    out = ". ".join(f"{rnd.choice(subjects + ['omega'])} is {rnd.choice(vals)}" for _ in range(rnd.randint(1, 5)))
    (l, vs), (st, _) = faith(out, context), faith(out, context, mode="supported")
    assert 0 <= st <= l <= 1
    n_sup = sum(x == "supported" for _, x in vs); n_uns = sum(x == "unsupported" for _, x in vs)
    assert close(st, n_sup / len(vs)) and close(l, (n_sup + n_uns) / len(vs))
    if n_uns == 0: assert close(l, st)

# ---- section 5: tracer and cost ---------------------------------------------------------------------------------------
usage_cost, to_exclusive, Tracer = g('usage_cost'), g('to_exclusive'), g('Tracer')
assert close(usage_cost("big-model", {"input": 2000, "output": 300}), 0.0105)
try: usage_cost("small-model", {"input": 1, "output_reasoning_tokens": 1}); raise SystemExit("unknown bucket must raise")
except KeyError: pass
t, t1, t2 = g('demo_session')()
assert t1 != t2 and close(t.trace_cost(t1), 0.0125) and close(t.trace_cost(t2), 0.0005) and close(t.session_cost("s1"), 0.0130)
judge = [s for s in t.spans if s["name"] == "judge-faithfulness"][0]
assert close(judge["cost"], 0.0020) and round(judge["cost"] / t.trace_cost(t1), 4) == 0.16
assert all(s["session_id"] == "s1" for s in t.spans)
assert [s["parent"] for s in t.spans] == [None, 1, 1, 1, None, 5]
ex = to_exclusive(0, 1000, 600); assert ex == {"input": 0, "output": 400, "output_reasoning_tokens": 600}
assert close(usage_cost("big-model", ex), 0.015) and close(usage_cost("big-model", {"input": 0, "output": 1000, "output_reasoning_tokens": 600}), 0.024)
t3 = Tracer()
try:
    with t3.span("root", trace_id="abc"):
        with t3.span("gen", kind="generation", model="small-model"):
            raise RuntimeError("boom")
except RuntimeError: pass
assert all(s["trace_id"] == "abc" for s in t3.spans)
assert t3._stack == []
with t3.span("plain"):
    try: t3.record_usage({"input": 1}); raise SystemExit("usage on a non-generation must raise")
    except ValueError: pass
# brute force: random trees; trace cost equals the sum of generation costs, depth matches parent chain
for seed in range(200):
    r = random.Random(seed); tr = Tracer(); expected = 0.0
    def build(depth):
        global expected
        for _ in range(r.randint(0, 3 if depth < 3 else 0)):
            if r.random() < 0.5:
                with tr.span("g", kind="generation", model="small-model"):
                    u = {"input": r.randint(0, 5000), "output": r.randint(0, 900)}
                    tr.record_usage(u); expected += (u["input"] * 0.25 + u["output"] * 1.25) / 1e6
                    build(depth + 1)
            else:
                with tr.span("s"):
                    build(depth + 1)
    with tr.span("root", session_id=f"sess{seed}") as root:
        build(1)
    assert abs(tr.trace_cost(root["trace_id"]) - expected) < 1e-12 and abs(tr.session_cost(f"sess{seed}") - expected) < 1e-12
    assert all(s["trace_id"] == root["trace_id"] and s["session_id"] == f"sess{seed}" for s in tr.spans)
    byid = {s["id"]: s for s in tr.spans}
    assert all(s["parent"] is None or byid[s["parent"]]["id"] < s["id"] for s in tr.spans) and tr._stack == []

# ---- section 6: experiments -------------------------------------------------------------------------------------------
runs = g('prompt_experiment')()
assert runs["v1"]["means"] == {"correct": 0.5, "faith_lenient": 0.5, "faith_strict": 0.375}
assert runs["v2"]["means"] == {"correct": 1.0, "faith_lenient": 1.0, "faith_strict": 0.875}
assert runs["v2"]["items"][2]["output"] == "support hours are 9 to 5. support is closed on sundays"
compare = g('compare')
assert compare(runs["v1"], runs["v2"], "faith_lenient") == (["q2", "q4"], [], ["q1", "q3"])
assert compare(runs["v1"], runs["v2"], "faith_strict") == (["q1", "q2", "q4"], ["q3"], [])
assert compare(runs["v1"], runs["v2"], "correct") == (["q2", "q4"], [], ["q1", "q3"])
assert compare(runs["v2"], runs["v1"], "faith_strict") == (["q3"], ["q1", "q2", "q4"], [])
assert [i["id"] for i in runs["v1"]["items"]] == ["q1", "q2", "q3", "q4"]

# ---- section 7: thresholds -------------------------------------------------------------------------------------------
S, H = g('SCORES'), g('HUMAN')
pr, agreement, best = g('pass_rate'), g('agreement'), g('best_threshold')
assert [pr(S, t) for t in (0.5, 0.6, 0.7, 0.75)] == [0.8, 0.6, 0.4, 0.2]
assert pr(S, 0.62) == 0.6 and pr(S, 0.93) == 0.1                                           # at the threshold passes
assert pr(S, 0.7, shift=0.03) == 0.5 and pr(S, 0.7, shift=-0.03) == 0.3
assert [x for x in S if abs(x - 0.7) < 0.05] == [0.68, 0.71, 0.74]
assert agreement(S, H, 0.5) == 0.8 and agreement(S, H, 0.55) == 0.9 and agreement(S, H, 0.68) == 0.9   # drill 4
assert best(S, H) == (0.62, 1.0)
for _ in range(300):
    sc = [rnd.random() for _ in range(rnd.randint(1, 30))]; ts = sorted(rnd.random() for _ in range(5))
    rates = [pr(sc, t) for t in ts]
    assert all(a >= b for a, b in zip(rates, rates[1:]))                                     # monotone in threshold
    hu = [rnd.randint(0, 1) for _ in sc]
    tb, ab = best(sc, hu)
    assert ab == max(agreement(sc, hu, t) for t in sc) and tb in sc
    assert all(agreement(sc, hu, t) < ab for t in sc if t < tb)

# ---- section 7: pairwise position bias -------------------------------------------------------------------------------
P, J = g('PAIRS'), g('PairwiseJudge')
j = J(); assert g('single_order')(j, P) == ["X", "Y", "X", "X", "X", "X", "Y", "X"] and j.calls == 8
j = J(); assert g('first_slot_rate')(j, P) == 13 / 16 and j.calls == 16
j = J(); res = g('both_orders')(j, P)
assert res == ["X", "Y", "tie", "tie", "tie", "tie", "Y", "tie"] and j.calls == 16
assert res.count("X") == 1 and res.count("Y") == 2 and res.count("tie") == 5
# an unbiased judge (margin 0) is decisive and correct wherever qualities differ, in both modes
j = J(margin=0.0); r0 = g('both_orders')(j, P)
assert r0 == ["X", "Y", "X", "Y", "tie", "X", "Y", "X"]
# both-orders never contradicts the truth on the biased judge (random pairs)
for _ in range(500):
    x, y = round(rnd.random(), 2), round(rnd.random(), 2); out = g('both_orders')(J(), [(x, y)])[0]
    assert out == "tie" or (out == "X") == (x > y)

# ---- judge cost -------------------------------------------------------------------------------------------------------
jc = g('judge_cost')
assert close(jc(500, 3, 1500, 200), 3.75, 1e-9) and close(20 * jc(500, 3, 1500, 200), 75.0, 1e-9)
assert close(jc(1, 1, 1500, 100), 0.002)
# drill 5: generation 4000/500 on big-model and judge 2000/150 -> judge share
gen, jd = usage_cost("big-model", {"input": 4000, "output": 500}), usage_cost("judge-model", {"input": 2000, "output": 150})
assert close(gen, 0.0195) and close(jd, 0.00275) and round(jd / (gen + jd), 4) == 0.1236
# ---- the prose quotes the harness numbers: each quoted figure must appear as computed ---------------------------------
def f4(x): return f"{x:.4f}"
quoted = [
    f"total **{f4(t.trace_cost(t1))}**", f"inline judge 0.0015 + 0.0005 = **{f4(judge['cost'])}**", f"answer 0.0060 + 0.0045 = **{f4(usage_cost('big-model', {'input': 2000, 'output': 300}))}**",
    f"the judge is **{round(100 * judge['cost'] / t.trace_cost(t1))}%**", f"Second trace **{f4(t.trace_cost(t2))}**",
    f"session `s1` **{f4(t.session_cost('s1'))}**",
    f"output side costs **{usage_cost('big-model', ex):.3f}**", f"inferred cost is **{usage_cost('big-model', {'input': 0, 'output': 1000, 'output_reasoning_tokens': 600}):.3f}**",
    "| v1 | {:.2f} | {:.2f} | {} |".format(runs["v1"]["means"]["correct"], runs["v1"]["means"]["faith_lenient"], runs["v1"]["means"]["faith_strict"]),
    "| v2 | {:.2f} | {:.2f} | {} |".format(runs["v2"]["means"]["correct"], runs["v2"]["means"]["faith_lenient"], runs["v2"]["means"]["faith_strict"]),
    "Pass rate is **{}** at 0.5, **{}** at 0.6, **{}** at 0.7, **{}** at 0.75".format(*[pr(S, x) for x in (0.5, 0.6, 0.7, 0.75)]),
    f"+0.03 reports **{pr(S, 0.7, 0.03)}**, by -0.03 **{pr(S, 0.7, -0.03)}**",
    f"0.5 agrees on **{agreement(S, H, 0.5)}**", f"`best_threshold` gives **{best(S, H)[0]}** with agreement **{best(S, H)[1]}**",
    f"X wins **{g('single_order')(J(), P).count('X')} of 8**",
    f"first slot wins **{round(g('first_slot_rate')(J(), P) * 16)} of 16** verdicts ({g('first_slot_rate')(J(), P)})",
    f"X {res.count('X')}, Y {res.count('Y')} and **{res.count('tie')} ties**",
    f"= **{jc(500, 3, 1500, 200):.2f}** dollars a run, **{20 * jc(500, 3, 1500, 200):.0f}** for 20 runs",
    "is **1.0** in the `no_contradiction` reading and **0.5** in the `supported` reading",
    "`tool_correctness([\"search\"], [\"search\", \"lookup\"])` is **0.5**",
    "`tool_correctness([\"search\", \"delete_account\"], [\"search\"])` is **1.0**",
    "with `exact=True` it is **0.0**",
]
for q in quoted:
    assert q in src, f"prose figure missing or changed: {q}"
print("ai37 code checks passed")
