"""Runs the python blocks of data/new_lessons/ai35-agent-memory.md and checks the claims the lesson makes: the memory
store's write policy (dedupe, update, reject, append), retrieval scores against an independent re-computation of the
Generative Agents recipe, expiry and deletion, and the compaction benchmark (every strategy within budget, brute-force
sliding window, the quoted table, thresholds and orderings). Every number the prose quotes is computed here and then
looked up in the lesson text, so editing a number in the prose fails the check too."""
import re, sys, copy, math
from collections import Counter

src = open(sys.argv[1], encoding='utf-8').read()
blocks = re.findall(r"```python\n(.*?)```", src, re.S)
assert len(blocks) == 5, len(blocks)
ns = {}
for b in blocks:
    exec(b, ns)

def close(a, b, tol=1e-9): return abs(a - b) < tol

def in_prose(text):
    assert text in src, f"lesson prose no longer says: {text!r}"

# ---- toy tokenizer and embedding ------------------------------------------------------------------------------------------
words, n_tokens, embed, cosine, STOP = ns['words'], ns['n_tokens'], ns['embed'], ns['cosine'], ns['STOP']
assert n_tokens("Hard constraint: the database must be Postgres, never MySQL.") == 9
assert embed("the a of") == [0.0] * ns['DIM']
assert close(cosine(embed("x y z"), embed("z y x")), 1.0)
assert embed("abc def") == embed("abc def")                                           # deterministic

def exact_cos(a, b):
    """Bag-of-content-words cosine with no hashing, to confirm the hashed version has no collisions on these texts."""
    ca = Counter(w for w in words(a) if w not in STOP); cb = Counter(w for w in words(b) if w not in STOP)
    dot = sum(ca[w] * cb[w] for w in ca)
    return dot / math.sqrt(sum(v * v for v in ca.values()) * sum(v * v for v in cb.values()))

# ---- section 6: write policy ------------------------------------------------------------------------------------------------
log, store = ns['log'], ns['store']
assert log == [("added", 1), ("duplicate", 1), ("added", 2), ("updated", 2), ("rejected: untrusted source", None),
               ("rejected: sensitive", None), ("added", 3), ("added", 4)], log
assert sorted(store.items) == [1, 2, 3, 4]
assert store.items[2].text == "Timezone is CET." and store.items[2].history == [(2, "Timezone is IST.")]
assert store.items[1].importance == 8 and store.items[1].last_access == 1 and store.items[2].importance == 3
assert store.items[3].expires == 760 and store.items[4].expires == 780
a = "For any new service the database must be Postgres."
b = "For any new service the database must not be Postgres."
assert round(cosine(embed(a), embed(b)), 2) == 0.93 and close(cosine(embed(a), embed(b)), 6 / math.sqrt(42))
s = ns['MemoryStore']()
assert s.write(a, "semantic", 0) == ("added", 1) and s.write(b, "semantic", 1) == ("duplicate", 1)   # the lesson's warning
# a tool may write an episode, never a fact or a profile slot; secrets are rejected whatever the source
s = ns['MemoryStore']()
assert s.write("tool returned 3 rows", "episodic", 0, source="tool") == ("added", 1)
assert s.write("x is a rule", "profile", 0, source="tool", key="k")[0] == "rejected: untrusted source"
assert s.write("key sk-abcdef123456", "episodic", 0)[0] == "rejected: sensitive"
assert s.write("card 4111 1111 1111 1111", "episodic", 0)[0] == "rejected: sensitive"
# episodes are appended even when identical
assert s.write("same event", "episodic", 1) == ("added", 2) and s.write("same event", "episodic", 2) == ("added", 3)

# ---- section 7: retrieval, recomputed independently -------------------------------------------------------------------------
QUERY = ns['QUERY']
mem = {1: (1, 8, "For any new service the database must be Postgres, never MySQL."),
       2: (30, 3, "Timezone is CET."),
       3: (40, 3, "Fixed the flaky checkout test; the cause was a shared fixture."),
       4: (60, 3, "Paired on the billing service schema; it moved to new tables.")}
for i, (_, _, t) in mem.items():
    assert close(cosine(embed(QUERY), store.items[i].vec), exact_cos(QUERY, t))
assert close(exact_cos(QUERY, mem[4][2]), 3 / 7) and close(exact_cos(QUERY, mem[1][2]), 3 / math.sqrt(56))
assert round(3 / 7, 4) == 0.4286 and round(3 / math.sqrt(56), 4) == 0.4009

def ref_rank(w, now=100):
    ids = sorted(mem)
    rec = [0.995 ** (now - mem[i][0]) for i in ids]; imp = [mem[i][1] for i in ids]
    rel = [exact_cos(QUERY, mem[i][2]) for i in ids]
    def nz(c):
        lo, hi = min(c), max(c)
        return [0.0 if hi == lo else (x - lo) / (hi - lo) for x in c]
    cols = [nz(rec), nz(imp), nz(rel)]
    sc = [(sum(w[j] * cols[j][k] for j in range(3)), ids[k]) for k in range(len(ids))]
    return [(round(x, 4), i) for x, i in sorted(sc, key=lambda t: (-t[0], t[1]))]

R = ns['rankings']
for w, got in R.items():
    assert got == ref_rank(w), (w, got, ref_rank(w))
assert [i for _, i in R[(1, 0, 0)]] == [4, 3, 2, 1]
assert [i for _, i in R[(0, 1, 0)]] == [1, 2, 3, 4]
assert [i for _, i in R[(0, 0, 1)]][:2] == [4, 1]
assert R[(1, 1, 1)] == [(2.0, 4), (1.9354, 1), (0.6274, 3), (0.4547, 2)]
assert R[(1, 2, 1)][:2] == [(2.9354, 1), (2.0, 4)] and [i for _, i in R[(1, 2, 1)]] == [1, 4, 3, 2]
# retrieval marks returned memories as accessed (the feedback loop), and the shared store was not touched
s2 = copy.deepcopy(store); s2.retrieve(QUERY, now=100, k=1)
assert s2.items[4].last_access == 100 and s2.items[1].last_access == 1 and store.items[4].last_access == 60

# ---- section 8: expiry and deletion -------------------------------------------------------------------------------------------
s3 = copy.deepcopy(store)
assert s3.expire(759) == [] and s3.expire(760) == [3] and sorted(s3.items) == [1, 2, 4]
s4 = copy.deepcopy(store)
assert all(mid != 3 for _, mid in s4.retrieve(QUERY, now=10_000, k=10))           # retrieve expires first
assert sorted(s4.items) == [1, 2]
assert s3.forget(1) is True and s3.forget(1) is False and sorted(s3.items) == [2, 4]

# ---- section 10: compaction benchmark ------------------------------------------------------------------------------------------
conv, bench, STRATS = ns['conversation'], ns['benchmark'], ns['STRATEGIES']
msgs = conv()
assert len(msgs) == 72 and sum(n_tokens(m) for m in msgs) == 433
assert msgs[0].startswith("Hard constraint") and msgs[60].startswith("Correction")

def brute_window(budget):
    best = []
    for start in range(len(msgs) + 1):                        # longest suffix that fits
        if sum(n_tokens(m) for m in msgs[start:]) <= budget:
            return msgs[start:]
    return best

for B in range(0, 500, 7):
    assert ns['sliding_window'](msgs, B) == brute_window(B)
    for name, fn in STRATS.items():
        if name != "full history":
            assert sum(n_tokens(c) for c in fn(msgs, B)) <= B, (name, B)

r = bench(120)
want = {"full history": (433, ("kept", "both", "kept")), "sliding window": (113, ("lost", "kept", "lost")),
        "truncate": (120, ("lost", "lost", "lost")), "summarise": (110, ("lost", "kept", "lost")),
        "summarise + facts": (116, ("kept", "kept", "kept")), "retrieval": (119, ("kept", "both", "kept"))}
for name, (tok, facts) in want.items():
    assert r[name][0] == tok and tuple(r[name][1][k] for k in ("database", "budget", "reviewer")) == facts, (name, r[name])

SWEEP = {B: bench(B) for B in range(1, 500)}                  # computed once; the sweep is the slow part
first = {}
for name in STRATS:
    ks = [B for B in SWEEP if SWEEP[B][name][1]["database"] == "kept"]
    first[name] = ks[0] if ks else None
assert first == {"full history": 1, "sliding window": 433, "truncate": None, "summarise": 401,
                 "summarise + facts": 31, "retrieval": 67}, first
sf = {B: SWEEP[B]["summarise + facts"][1] for B in SWEEP}
assert all(all(v == "kept" for v in sf[B].values()) for B in range(31, 391))
assert sf[30]["database"] == "lost"
assert all(sf[B]["budget"] == "both" and sf[B]["database"] == sf[B]["reviewer"] == "kept" for B in range(391, 500))
# no other strategy keeps all three facts at a budget below the full conversation
assert not any(all(v == "kept" for v in SWEEP[B][n][1].values()) for B in range(1, 433) for n in STRATS
               if n not in ("full history", "summarise + facts"))
assert SWEEP[300]["truncate"][1]["budget"] == "stale" and sum(n_tokens(c) for c in ns['truncate'](msgs, 300)) == 288
assert all(SWEEP[B]["sliding window"][1]["database"] == "lost" for B in range(1, 433))
ctx = ns['retrieval'](msgs, 120)
i800 = next(i for i, m in enumerate(ctx) if "800" in m); i500 = next(i for i, m in enumerate(ctx) if "500" in m)
assert (i800, i500) == (0, 2)
assert ns['score'](ns['truncate'](msgs, 200, cap=8))["database"] == "lost"          # homework 1
assert [n_tokens(f) for f in ns['extract_facts'](msgs)] == [9, 11, 11]
assert "800" in ns['extract_facts'](msgs)[2] and not any("500" in f for f in ns['extract_facts'](msgs))

# ---- the prose quotes the computed values ------------------------------------------------------------------------------------
total = sum(n_tokens(m) for m in msgs)
in_prose(f"One {len(msgs)}-message conversation (36 user turns, each answered \"Noted, done.\"), {total} toy tokens.")
labels = {"full history": "full history", "sliding window": "sliding window", "truncate": "truncate (6 words per message)",
          "summarise": "summarise (running, 40% of budget)", "summarise + facts": "summarise + facts",
          "retrieval": "retrieval (recent half + scored memories)"}
for name, (tok, f) in r.items():
    cells = [("**lost**" if (k == "database" and f[k] == "lost") else f[k]) for k in ("database", "budget", "reviewer")]
    tok_cell = f"{tok} (over budget)" if tok > 120 else str(tok)
    in_prose(f"| {labels[name]} | {tok_cell} | " + " | ".join(cells) + " |")
in_prose(f"sliding window {first['sliding window']} (the whole conversation), summarise {first['summarise']}, "
         f"retrieval {first['retrieval']}, summarise + facts {first['summarise + facts']}, truncate never.")
assert first['sliding window'] == total
in_prose("at every budget from 31 to 390")
in_prose("From 391 up")
in_prose(f"the whole truncated conversation fits ({sum(n_tokens(c) for c in ns['truncate'](msgs, 300))} tokens)")
in_prose(f"**Retrieval** keeps the constraint from {first['retrieval']} tokens")
# section 7 scores and raw cosines
def fmt(w):
    rk = R[w]
    return f"{rk[0][1]} ({rk[0][0]}), {rk[1][1]} ({rk[1][0]}), {rk[2][1]}, {rk[3][1]}"
in_prose(f"| equal weights | {fmt((1, 1, 1))} |")
in_prose(f"| importance doubled | {fmt((1, 2, 1))} |")
in_prose("| recency only | " + ", ".join(str(i) for _, i in R[(1, 0, 0)]) + " |")
in_prose(f"| relevance only | 4 (raw cosine {round(exact_cos(QUERY, mem[4][2]), 4)}), "
         f"1 ({round(exact_cos(QUERY, mem[1][2]), 4)}), then 2 and 3 at 0 |")
# section 6 dedupe cosine and the write log
in_prose(f"score {round(cosine(embed(a), embed(b)), 2)}, above the 0.9 threshold")
logline = ", ".join(f"`{act} {mid}`" if mid is not None else f"`{act}`" for act, mid in log)
logline = logline.replace("`updated 2`", "`updated 2` (the slot says CET; its history holds IST)")
in_prose(f"The log reads {logline}.")
in_prose("`store.expire(now=760)` removes memory 3")
print("ai35 code checks passed")
