"""Runs the python blocks of data/new_lessons/ai32-reasoning-models.md and checks the claims made about them: the exact
plurality vote against the binomial and a direct simulation (independent and correlated samples, a mixed-difficulty
pool), best-of-n with a leaky verifier against simulation and its ceiling, the token-allocation table against brute
force, the cost and latency table, the break-even arithmetic, and the pass@k estimator against subset enumeration."""
import re, sys, random
from itertools import combinations
from math import comb

src = open(sys.argv[1], encoding='utf-8').read()
ns = {}
blocks = re.findall(r"```python\n(.*?)```", src, re.S)
assert len(blocks) == 8, len(blocks)
for b in blocks:
    exec(b, ns)
plurality, corr, pool = ns['plurality_accuracy'], ns['correlated_vote_accuracy'], ns['pool_vote_accuracy']
pass_at_n, bon = ns['pass_at_n'], ns['best_of_n_accuracy']
chain, alloc = ns['chain_accuracy'], ns['best_allocation']
fits, cost, latency, breakeven = ns['fits'], ns['request_cost'], ns['latency'], ns['break_even_gain']
pass_at_k, se = ns['pass_at_k'], ns['standard_error']

def close(a, b, tol=1e-9): return abs(a - b) < tol
def r3(x): return round(x, 3)

# ---- plurality vote: binomial special case, tie rule, direct simulation --------------------------------------------------
def binom_majority(p, k):
    return sum(comb(k, j) * p ** j * (1 - p) ** (k - j) for j in range(k // 2 + 1, k + 1))
for p in (0.1, 0.4, 0.5, 0.6, 0.93):
    for k in (1, 3, 5, 9, 15):
        assert close(plurality(p, k, [1 - p]), binom_majority(p, k)), (p, k)
    for k in (2, 4, 6):   # even k, two answers: ties are a coin flip, so k gives the same as k - 1
        assert close(plurality(p, k, [1 - p]), binom_majority(p, k - 1)), (p, k)
    assert close(plurality(p, 2, [1 - p]), p)
assert close(plurality(1.0, 7, [0.0, 0.0]), 1.0) and close(plurality(0.0, 7, [0.5, 0.5]), 0.0)
assert close(plurality(0.25, 3, [0.25, 0.25, 0.25]), plurality(0.25, 3, [0.25] * 3))
# symmetry: with k answers all equally likely, the right one wins with probability 1/answers
for m in (2, 3, 4):
    for k in (1, 2, 5, 6):
        assert close(plurality(1 / m, k, [1 / m] * (m - 1)), 1 / m), (m, k)
for bad in ((0.5, 0, [0.5]), (0.5, 3, [0.4]), (-0.1, 3, [1.1])):
    try: plurality(*bad); raise SystemExit("bad args must raise")
    except ValueError: pass

def sim_vote(p, k, wrong, trials, seed, rho=0.0):
    rnd = random.Random(seed); ans = list(range(len(wrong) + 1)); w = [p] + list(wrong); hit = 0
    for _ in range(trials):
        votes = [rnd.choices(ans, w)[0]] * k if rnd.random() < rho else rnd.choices(ans, w, k=k)
        counts = [votes.count(a) for a in ans]; top = max(counts)
        hit += rnd.choice([a for a in ans if counts[a] == top]) == 0
    return hit / trials
for (p, k, wrong) in ((0.6, 5, [0.4]), (0.4, 5, [0.15] * 4), (0.4, 6, [0.45, 0.15]), (0.35, 8, [0.3, 0.2, 0.15])):
    s = sim_vote(p, k, wrong, 60000, k)
    assert abs(s - plurality(p, k, wrong)) < 0.008, (p, k, wrong, s)

# the table in section 4
assert [r3(plurality(0.6, k, [0.4])) for k in (1, 5, 25)] == [0.6, 0.683, 0.846]
assert [r3(plurality(0.4, k, [0.15] * 4)) for k in (1, 5, 25)] == [0.4, 0.549, 0.888]
assert [r3(plurality(0.4, k, [0.6])) for k in (1, 5, 25)] == [0.4, 0.317, 0.154]
assert [r3(plurality(0.4, k, [0.45, 0.15])) for k in (1, 5, 25)] == [0.4, 0.415, 0.391]
assert plurality(0.4, 41, [0.45, 0.15]) < 0.391          # keeps falling: voting converges to the wrong mode

# ---- section 5: correlated samples and a mixed pool ----------------------------------------------------------------------
assert r3(corr(0.6, 25, [0.4], 0.5)) == 0.723 and close(corr(0.6, 25, [0.4], 0.0), plurality(0.6, 25, [0.4]))
assert close(corr(0.6, 9, [0.4], 1.0), 0.6)
assert 0.78 < corr(0.6, 101, [0.4], 0.5) < 0.8           # never passes 0.5 * 0.6 + 0.5 * 1
s = sim_vote(0.6, 5, [0.4], 80000, 77, rho=0.5); assert abs(s - corr(0.6, 5, [0.4], 0.5)) < 0.008, s
try: corr(0.6, 3, [0.4], 1.5); raise SystemExit("bad rho must raise")
except ValueError: pass
one, vote = pool([0.9] * 5 + [0.3] * 5, 9)
assert close(one, 0.6) and r3(vote) == 0.549
assert 0.5 < pool([0.9] * 5 + [0.3] * 5, 51)[1] < 0.51

# ---- section 6: best-of-n --------------------------------------------------------------------------------------------------
assert close(pass_at_n(0.3, 1), 0.3) and close(bon(0.3, 9, 1.0, 0.0), pass_at_n(0.3, 9))
for p in (0.2, 0.5):
    assert close(bon(p, 1, 0.7, 0.2), p)                  # one sample: the verifier cannot change anything
    assert close(bon(p, 12, 0.6, 0.6), p)                 # verifier that ignores correctness: no gain
assert close(bon(0.3, 5, 0.0, 0.0), 0.3)
table = {n: (r3(pass_at_n(0.3, n)), r3(bon(0.3, n, 0.9, 0.1)), r3(bon(0.3, n, 0.9, 0.3))) for n in (1, 4, 16)}
assert table == {1: (0.3, 0.3, 0.3), 4: (0.76, 0.652, 0.526), 16: (0.997, 0.793, 0.562)}, table
# the ceiling row: accuracy approaches the verifier's precision a / (a + b) from below and never passes it
for fpr, ceil in ((0.1, 0.27 / 0.34), (0.3, 0.5625)):
    assert abs(bon(0.3, 150, 0.9, fpr) - ceil) < 1e-9 and all(bon(0.3, n, 0.9, fpr) <= ceil + 1e-12 for n in range(1, 200))
assert r3(0.27 / 0.34) == 0.794 and close(0.27 / 0.48, 0.5625) and close(pass_at_n(0.3, 150), 1.0)
assert all(bon(0.3, n + 1, 0.9, 0.1) >= bon(0.3, n, 0.9, 0.1) for n in range(1, 60))
def sim_bon(p, n, tpr, fpr, trials, seed):
    rnd = random.Random(seed); hit = 0
    for _ in range(trials):
        smp = [rnd.random() < p for _ in range(n)]
        acc = [x for x in smp if rnd.random() < (tpr if x else fpr)]
        hit += rnd.choice(acc) if acc else smp[0]
    return hit / trials
for args in ((0.3, 4, 0.9, 0.1), (0.3, 3, 0.9, 0.3), (0.6, 5, 0.5, 0.2), (0.15, 8, 0.8, 0.05)):
    s = sim_bon(*args, 60000, 5); assert abs(s - bon(*args)) < 0.008, (args, s)

# ---- section 7: the assumed chain curve and the allocation table, against brute force -----------------------------------
assert [r3(chain(b)) for b in (0, 4000, 8000, 16000, 32000)] == [0.3, 0.553, 0.646, 0.693, 0.7]
assert round((chain(16000) - chain(8000)) * 100, 1) == 4.7 and (chain(32000) - chain(16000)) * 100 < 1
B = [1000, 2000, 4000, 8000, 16000, 32000]
for T in (4000, 8000, 16000, 32000, 64000):
    brute = max((plurality(chain(b), T // b, [(1 - chain(b)) / 3] * 3), b) for b in B if T // b >= 1)
    got = alloc(T, B); assert close(got[0], brute[0]) and got[1] == brute[1] and got[2] == T // got[1], (T, got, brute)
rows = {T: (r3(alloc(T, B)[0]), alloc(T, B)[1], alloc(T, B)[2], r3(chain(min(T, 32000)))) for T in (8000, 16000, 32000, 64000)}
assert rows == {8000: (0.646, 8000, 1, 0.646), 16000: (0.712, 4000, 4, 0.693),
                32000: (0.847, 4000, 8, 0.7), 64000: (0.955, 4000, 16, 0.7)}, rows
assert alloc(500, B) is None

# ---- sections 8 and 9: cap, cost and latency -------------------------------------------------------------------------------
assert fits(16000, 10000, 300) and not fits(4000, 3900, 300) and fits(300, 0, 300)
c0, c1, c5 = cost(2000, 0, 300, 1, 5), cost(2000, 8000, 300, 1, 5), cost(2000, 8000, 300, 1, 5, samples=5)
assert (round(c0, 4), round(c1, 4), round(c5, 4)) == (0.0035, 0.0435, 0.2175)
assert round(c1 / c0) == 12 and close(cost(2000, 8000, 300, 1, 5), cost(2000, 0, 8300, 1, 5))
L = lambda **kw: tuple(round(x, 1) for x in latency(2000, kw.pop('t', 8000), 300, 5000, 100, **kw))
assert L(t=0) == (0.7, 3.7) and L() == (80.7, 83.7)
assert L(samples=5) == (83.7, 83.7) and L(samples=5, parallel=False) == (418.5, 418.5)
assert latency(2000, 8000, 300, 5000, 100)[0] / latency(2000, 0, 300, 5000, 100)[0] > 100
assert latency(2000, 8000, 300, 5000, 100)[1] / latency(2000, 0, 300, 5000, 100)[1] < 25

# ---- section 10: break-even, against an expected-value computation --------------------------------------------------------
assert close(breakeven(c1 - c0, 0.05, 0.05), 0.4) and breakeven(c1 - c0, 0.05, 5) < 0.01
for (a0, gain, V, E) in ((0.97, 0.005, 0.05, 0.05), (0.5, 0.2, 1, 5), (0.6, 0.01, 0.05, 5)):
    ev = lambda acc, cst: acc * V - (1 - acc) * E - cst
    assert (ev(a0 + gain, c1) > ev(a0, c0)) == (gain > breakeven(c1 - c0, V, E)), (a0, gain, V, E)

# ---- section 11: pass@k against enumeration, its unbiasedness, and the plug-in bias ---------------------------------------
for n in range(1, 9):
    for c in range(n + 1):
        for k in range(1, n + 1):
            subsets = list(combinations([1] * c + [0] * (n - c), k))
            assert close(pass_at_k(n, c, k), sum(any(s) for s in subsets) / len(subsets)), (n, c, k)
for p in (0.1, 0.35):   # expected estimate over c ~ Binomial(n, p) equals the true pass@k; the plug-in does not
    n, k = 10, 4
    e_est = sum(comb(n, c) * p ** c * (1 - p) ** (n - c) * pass_at_k(n, c, k) for c in range(n + 1))
    e_plug = sum(comb(n, c) * p ** c * (1 - p) ** (n - c) * (1 - (1 - c / n) ** k) for c in range(n + 1))
    assert close(e_est, pass_at_n(p, k), 1e-12) and not close(e_plug, pass_at_n(p, k), 1e-3)
assert close(pass_at_k(20, 2, 1), 0.1) and r3(pass_at_k(20, 2, 10)) == 0.763 and r3(1 - 0.9 ** 10) == 0.651
assert pass_at_k(20, 0, 5) == 0.0 and close(pass_at_k(5, 5, 1), 1.0)
for bad in ((5, 6, 1), (5, 2, 0), (5, 2, 6)):
    try: pass_at_k(*bad); raise SystemExit("bad args must raise")
    except ValueError: pass
assert round(se(0.7, 200) * 100, 1) == 3.2 and round(se(0.7, 1000) * 100, 1) == 1.4
# first-k-only check is unbiased but noisier than the subset-averaged estimator (the claim in section 11)
for p in (0.1, 0.3):
    n, k = 20, 5
    w = [comb(n, c) * p ** c * (1 - p) ** (n - c) for c in range(n + 1)]
    m = sum(wc * pass_at_k(n, c, k) for c, wc in enumerate(w)); t = pass_at_n(p, k)
    var_est = sum(wc * pass_at_k(n, c, k) ** 2 for c, wc in enumerate(w)) - m * m
    assert close(m, t, 1e-12) and var_est < t * (1 - t)      # first-k indicator has variance t(1-t)
assert close(pass_at_k(20, 3, 1), 0.15) and r3(pass_at_k(20, 3, 5)) == 0.601   # drill 8

# ---- every number the prose and tables quote, rebuilt from the code and looked up in the lesson text ----------------
def says(text):
    assert text in src, "lesson text does not say: " + text
f3 = lambda x: f"{x:.3f}"
for label, p, wrong in (("right 0.6, one wrong answer 0.4", 0.6, [0.4]), ("right 0.4, four wrong answers at 0.15", 0.4, [0.15] * 4),
                        ("right 0.4, one wrong answer 0.6", 0.4, [0.6]), ("right 0.4, wrong answers 0.45 and 0.15", 0.4, [0.45, 0.15])):
    says(f"| {label} | " + " | ".join(f3(plurality(p, k, wrong)) for k in (1, 5, 25)) + " |")
says(f"row 4 rises briefly ({f3(plurality(0.4, 1, [0.45, 0.15]))} to {f3(plurality(0.4, 5, [0.45, 0.15]))} at k = 5)")
says(f"25 independent votes gave {f3(plurality(0.6, 25, [0.4]))}; with `rho = 0.5` they give {f3(corr(0.6, 25, [0.4], 0.5))}")
o, v = pool([0.9] * 5 + [0.3] * 5, 9)
says(f"one sample scores {f3(o)}, a 9-vote scores {f3(v)}")
for n in (1, 4, 16):
    says(f"| {n} | {f3(pass_at_n(0.3, n))} | {f3(bon(0.3, n, 0.9, 0.1))} | {f3(bon(0.3, n, 0.9, 0.3))} |")
says(f"| ceiling as n grows | 1 | {f3(0.27 / 0.34)} | {0.27 / 0.48:.4f} |")
says(f"0.27 / 0.34 = {f3(0.27 / 0.34)} and 0.27 / 0.48 = {0.27 / 0.48:.4f}")
says(f"One chain: {f3(chain(4000))} at 4k tokens, {f3(chain(8000))} at 8k, {f3(chain(16000))} at 16k, {f3(chain(32000))} at 32k")
says(f"Doubling 8k to 16k buys {(chain(16000) - chain(8000)) * 100:.1f} points")
for T in (8000, 16000, 32000, 64000):
    acc, b, k = alloc(T, B)
    split = f"{k} chain{'s' if k > 1 else ''} of {b // 1000}k"
    says(f"| {T:,} | {split} | {f3(acc)} | {f3(chain(min(T, 32000)))} |")
says(f"A 4k chain is right {f3(chain(4000))} of the time against about {f3((1 - chain(4000)) / 3)} for each wrong answer")
says(f"a 16k chain that is only {round((chain(16000) - chain(4000)) * 100)} points better")
c_rows = (("no thinking", c0, latency(2000, 0, 300, 5000, 100)), ("8,000 thinking tokens", c1, latency(2000, 8000, 300, 5000, 100)),
          ("5 such samples voted, parallel", c5, latency(2000, 8000, 300, 5000, 100, samples=5)),
          ("5 samples in sequence", c5, latency(2000, 8000, 300, 5000, 100, samples=5, parallel=False)))
for label, cst, (ft, tt) in c_rows:
    says(f"| {label} | {cst:.4f} | {ft:.1f} s | {tt:.1f} s |")
says(f"Thinking multiplies cost by about {round(c1 / c0)} and time to first token by over 100")
says(f"With section 9's extra {c1 - c0:.2f} units") ; says(f"needs a {round(breakeven(c1 - c0, 0.05, 0.05) * 100)}-point gain")
says(f"With 20 samples and 2 right, pass@1 is {pass_at_k(20, 2, 1):.2f} and pass@10 is {f3(pass_at_k(20, 2, 10))}")
says(f"gives {f3(1 - (1 - 2 / 20) ** 10)} and is biased")
says(f"at 70% on 200 questions the standard error is {se(0.7, 200) * 100:.1f} points")
says(f"on 1,000 questions it is {se(0.7, 1000) * 100:.1f}")
print("ai32 code checks passed")
