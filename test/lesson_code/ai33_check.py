"""Runs the python blocks of data/new_lessons/ai33-dataset-engineering.md: kappa against hand-computed tables and a
brute-force item-level count, measured accuracy and majority voting against simulation, and the refit chain against its
closed-form expected variance."""
import re, sys, random
src = open(sys.argv[1], encoding='utf-8').read()
ns = {}
for b in re.findall(r"```python\n(.*?)```", src, re.S):
    exec(b, ns)
kappa, measured_accuracy = ns['kappa'], ns['measured_accuracy']
majority_accuracy, correlated = ns['majority_accuracy'], ns['correlated_majority_accuracy']
refit_chain, evf = ns['refit_chain'], ns['expected_variance_factor']

def close(a, b, tol=1e-9): return abs(a - b) < tol

# ---- kappa: hand-computed cases and the two tables the lesson quotes ----------------------------------------------------
po, pe, k = kappa([[1, 14], [0, 1]]); assert close(po, 2/16) and close(pe, 30/256) and round(k, 2) == 0.01
po, pe, k = kappa([[0, 1], [1, 14]]); assert close(po, 14/16) and close(pe, 226/256) and round(k, 2) == -0.07
assert close(kappa([[40, 10], [10, 40]])[2], 0.6) and round(kappa([[80, 10], [10, 0]])[2], 3) == -0.111
assert close(kappa([[5, 0], [0, 7]])[2], 1.0)
try: kappa([[10, 0], [0, 0]]); raise SystemExit("undefined kappa must raise")
except ValueError: pass
try: kappa([[0, 0], [0, 0]]); raise SystemExit("empty must raise")
except ValueError: pass
# against a direct item-level computation on random raters
rnd = random.Random(3)
for _ in range(200):
    c = rnd.randint(2, 5); n = rnd.randint(5, 80)
    a = [rnd.randrange(c) for _ in range(n)]; b = [x if rnd.random() < .6 else rnd.randrange(c) for x in a]
    m = [[0]*c for _ in range(c)]
    for x, y in zip(a, b): m[x][y] += 1
    po_d = sum(x == y for x, y in zip(a, b)) / n
    pe_d = sum((a.count(j) / n) * (b.count(j) / n) for j in range(c))
    if pe_d == 1: continue
    assert close(kappa(m)[2], (po_d - pe_d) / (1 - pe_d))
    assert kappa(m)[2] <= 1 + 1e-12

# ---- measured accuracy against a direct simulation ----------------------------------------------------------------------
assert close(measured_accuracy(1, .08, 4), .92) and close(measured_accuracy(.5, .5, 2), .5)
assert round(measured_accuracy(.94, .06, 3), 4) == 0.8854
for classes, a, noise in ((2, .9, .1), (3, .94, .06), (5, .7, .3)):
    r = random.Random(classes * 13); N = 200000; hit = 0
    for _ in range(N):
        truth = 0
        pred = truth if r.random() < a else r.randrange(1, classes)
        lab = truth if r.random() >= noise else r.randrange(1, classes)
        hit += pred == lab
    assert abs(hit / N - measured_accuracy(a, noise, classes)) < 0.004, (classes, hit / N)
for bad in ((1.2, .1, 2), (.5, -.1, 2), (.5, .1, 1)):
    try: measured_accuracy(*bad); raise SystemExit("bad args must raise")
    except ValueError: pass

# ---- majority voting ------------------------------------------------------------------------------------------------------
assert close(majority_accuracy(.8, 1), .8) and round(majority_accuracy(.8, 3), 4) == .896
assert [round(majority_accuracy(.8, k), 4) for k in (5, 7)] == [.9421, .9667]
assert close(majority_accuracy(.5, 5), .5) and close(majority_accuracy(1, 3), 1)
assert round(correlated(.8, 5, .5), 5) == .87104 and close(correlated(.8, 5, 0), majority_accuracy(.8, 5))
assert correlated(.8, 101, .5) < .9001 and correlated(.8, 101, .5) > .8999
for bad in ((.8, 4), (.8, 0), (1.1, 3)):
    try: majority_accuracy(*bad); raise SystemExit("bad args must raise")
    except ValueError: pass
r = random.Random(9); N = 200000; hit = 0
for _ in range(N):
    if r.random() < .4: ok = r.random() < .7
    else: ok = sum(r.random() < .7 for _ in range(3)) >= 2
    hit += ok
assert abs(hit / N - correlated(.7, 3, .4)) < .004

# ---- the refit chain ------------------------------------------------------------------------------------------------------
assert close(evf(20, 10), (19/20) ** 10) and round(evf(20, 10), 3) == .599
n, G, chains = 20, 10, 6000
mean_var = sum(refit_chain(n, G, 0.0, s)[-1][1] ** 2 for s in range(chains)) / chains
# out[i] is the std of the i+1-th fit (the first is on real data), so out[-1] is the G-th fit
want = evf(n, G); assert abs(mean_var / want - 1) < .05, (mean_var, want)
c = refit_chain(50, 30, 0.0, 1); assert len(c) == 30 and len(c[0]) == 2
n50 = [refit_chain(50, 30, 0.0, s)[-1][1] for s in range(400)]
f10 = [refit_chain(50, 30, 0.1, s)[-1][1] for s in range(400)]
m0, m1 = sum(n50) / 400, sum(f10) / 400
assert 0.58 < m0 < 0.73, m0                          # the lesson quotes about 0.65
assert m1 > 0.9, m1                                  # and about 0.96 with 10% fresh data
assert refit_chain(10, 3, 0.0, 5) == refit_chain(10, 3, 0.0, 5)   # deterministic for a seed
# the unbiased (n-1) estimator still collapses: compounding sampling noise, not the 1/n bias, is the main cause
from statistics import median, fmean
ub = [refit_chain(50, 30, 0.0, s, unbiased=True)[-1][1] for s in range(600)]
assert 0.65 < median(ub) < 0.82 and 0.78 < fmean(ub) < 0.95, (median(ub), fmean(ub))   # lesson: median about 0.73, mean about 0.85
ub300 = [refit_chain(50, 300, 0.0, s, unbiased=True)[-1][1] for s in range(100)]
assert median(ub300) < 0.15, median(ub300)                                              # lesson: about 0.07
# tail mass beyond +-2 over 4000 chains (n=20, 10 rounds): mean near 5%, median far below it
tm = [ns['tail_mass'](*refit_chain(20, 10, 0.0, s)[-1]) for s in range(4000)]
assert 0.045 < fmean(tm) < 0.058 and median(tm) < 0.012, (fmean(tm), median(tm))
assert close(ns['tail_mass'](0, 1), 0.0455002638963584) and ns['tail_mass'](0, 0.5) < 1e-4
print("ai33 code checks passed")
