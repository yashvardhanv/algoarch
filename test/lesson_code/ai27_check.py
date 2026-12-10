"""Runs the python blocks of data/new_lessons/ai27.md in order, checks every printed output against the ```text block
that follows it, then checks the code against independent re-implementations (a finite-difference gradient of the
in-batch softmax loss, brute-force top-k and recall, exact search for the IVF index), hand-derived closed forms (sampler
skew, IVF work, greedy bandit regret, NDCG, memory and cost arithmetic, the convex-hull limit of 1-d towers), and the
numbers the prose quotes."""
import re, sys, io, contextlib, math, random, itertools

src = open(sys.argv[1], encoding='utf-8').read()
blocks = re.findall(r"```(\w*)\n(.*?)```", src, re.S)
ns, OUT = {}, []
for i, (lang, body) in enumerate(blocks):
    if lang != "python":
        continue
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        exec(body, ns)
    out = buf.getvalue().rstrip("\n")
    assert out, f"python block {i} prints nothing"
    assert i + 1 < len(blocks) and blocks[i + 1][0] == "text", f"python block {i} prints but no ```text block follows"
    want = blocks[i + 1][1].rstrip("\n")
    assert out == want, f"output of python block {i} differs from the lesson:\n--- got\n{out}\n--- lesson\n{want}"
    OUT.append(out)
assert len(OUT) == 6, len(OUT)
g = ns.__getitem__
dot, top_k, make_world, true_logits, sample_events = g('dot'), g('top_k'), g('make_world'), g('true_logits'), g('sample_events')
world, WARM, COLD, train, test, cold_test = g('world'), g('WARM'), g('COLD'), g('train'), g('test'), g('cold_test')

def num(pattern, text):
    m = re.search(pattern, text)
    assert m, pattern
    return float(m.group(1))

def close(a, b, tol=1e-9):
    return abs(a - b) < tol

def prose(*phrases):
    for p in phrases:
        assert p in src, f"lesson text should contain: {p!r}"

# ---- honesty and scope -------------------------------------------------------------------------------------------------
prose("none is a measurement of any company's system", "**Every figure is an illustrative assumption**",
      "# Lesson 27 — Two-Tower Recommendation System Architecture", "*Last reviewed: 2026-12-10.*")
for arxiv in ("1906.00091", "1703.04247", "1908.10396", "1603.09320", "1003.0146"):
    prose(arxiv)
assert not re.search(r"\b(LPA|lakh|crore)\b|₹", src)
assert "1 Billion" not in src and "4ms" not in src and "8ms" not in src       # the old stub's unsourced figures

# ---- helpers against brute force -------------------------------------------------------------------------------------------
rnd = random.Random(27)
for _ in range(300):
    s = [rnd.randint(0, 5) for _ in range(rnd.randint(1, 12))]
    k = rnd.randint(1, len(s))
    assert top_k(s, k) == [j for _, j in sorted((-x, j) for j, x in enumerate(s))][:k]
    allowed = sorted(rnd.sample(range(len(s)), rnd.randint(1, len(s))))
    assert top_k(s, k, allowed) == [j for _, j in sorted((-s[j], j) for j in allowed)][:k]

# ---- the world -------------------------------------------------------------------------------------------------------------
assert len(world["U"]) == 100 and len(world["V"]) == 200 and len(world["U"][0]) == 4
assert sorted(world["log_pop"]) == sorted(-math.log(r + 1) for r in range(200))           # Zipf over a permutation
assert world["cat"] == [i % 8 for i in range(200)]
assert len(COLD) == 16 and sorted(world["cat"][i] for i in COLD) == sorted(list(range(8)) * 2)
assert all(i not in COLD for _, i in train + test) and all(i in COLD for _, i in cold_test)
tiny = make_world(n_users=1, n_items=5, seed=3)                                             # sampler vs the softmax
z = [math.exp(x) for x in true_logits(tiny, 0)]
p = [x / sum(z) for x in z]
ev = sample_events(tiny, 40000, seed=9)
for j in range(5):
    assert abs(sum(i == j for _, i in ev) / 40000 - p[j]) < 0.01
assert sample_events(world, 50, 4) == sample_events(world, 50, 4)

# ---- the trainer: one SGD step equals minus lr times a finite-difference gradient of the in-batch loss ------------------
train_two_tower = g('train_two_tower')
def check_step(log_q):
    evs = [(3, 10), (7, 20), (11, 30), (19, 40)]
    k, lr, seed = 3, 1e-3, 5
    r = random.Random(seed)
    Eu = [[r.gauss(0, 0.1) for _ in range(k)] for _ in range(100)]
    Ei = [[r.gauss(0, 0.1) for _ in range(k)] for _ in range(200)]
    order = list(evs)
    r.shuffle(order)
    def loss():
        tot = 0.0
        for a, (u, _) in enumerate(order):
            logits = [dot(Eu[u], Ei[i]) - (log_q[i] if log_q else 0.0) for _, i in order]
            tot += -logits[a] + math.log(sum(math.exp(x) for x in logits))
        return tot
    want_u, want_i = {}, {}
    for table, rows, want in ((Eu, [u for u, _ in order], want_u), (Ei, [i for _, i in order], want_i)):
        for row in rows:
            grad = []
            for d in range(k):
                old = table[row][d]
                table[row][d] = old + 1e-6; lp = loss()
                table[row][d] = old - 1e-6; lm = loss()
                table[row][d] = old
                grad.append((lp - lm) / 2e-6)
            want[row] = [x - lr * gr for x, gr in zip(table[row], grad)]
    gu, gi = train_two_tower(evs, k=k, batch=4, epochs=1, lr=lr, log_q=log_q, seed=seed)
    for row, v in want_u.items():
        assert all(abs(a - b) < 1e-8 for a, b in zip(gu[row], v)), (row, gu[row], v)
    for row, v in want_i.items():
        assert all(abs(a - b) < 1e-8 for a, b in zip(gi[row], v)), (row, gi[row], v)
check_step(None)
check_step([math.log((i + 1) / 400) for i in range(200)])

# ---- recall@10 and popular share, recomputed independently ------------------------------------------------------------------
POPULAR, log_q, towers = g('POPULAR'), g('log_q'), g('towers')
assert POPULAR == set(sorted(WARM, key=lambda j: -world["log_pop"][j])[:18])
counts = {}
for _, i in train:
    counts[i] = counts.get(i, 0) + 1
assert close(log_q[0], math.log((counts.get(0, 0) + 1) / (len(train) + 200)))
def recall_share(score):
    hits, share = 0, 0
    tops = {}
    for u in range(100):
        s = score(u)
        tops[u] = set(sorted(WARM, key=lambda j: (-s[j], j))[:10])
        share += len(tops[u] & POPULAR)
    hits = sum(i in tops[u] for u, i in test)
    return hits / len(test), share / 1000
o1, o2 = OUT[0].split("\n"), OUT[1].split("\n")
clicks_share = sum(counts.get(i, 0) for i in POPULAR) / len(train)
assert f"{clicks_share:.3f}" in o1[1]
res = {}
for line, fn in zip(o2, [lambda u: true_logits(world, u), lambda u: world["log_pop"]] +
                    [lambda u, E=E: [dot(E[0][u], v) for v in E[1]] for E in towers.values()]):
    rec, share = recall_share(fn)
    assert f"recall@10 {rec:.3f}  popular share of top 10 {share:.3f}" in line, (line, rec, share)
    res[line.split("  ")[0].strip()] = (rec, share)
(orc, osh), (prc, psh), (nrc, nsh), (lrc, lsh) = [res[k] for k in
    ("oracle (true scores)", "popularity only", "in-batch, no correction", "in-batch + logQ")]
assert nrc < prc < lrc < orc and psh == 1.0                                # the lesson's ordering
assert nsh < 0.5 * osh and abs(lsh - osh) < 0.1 * osh and abs(lsh - osh) < abs(nsh - osh)
assert clicks_share > 0.5
prose(f"puts {clicks_share:.3f} of clicks on the top 10% of items", f"the oracle's top 10 is {osh:.3f} popular",
      f"the uncorrected model's is {nsh:.3f}", f"Its recall@10 falls to {nrc:.3f}", f"popularity-only baseline of {prc:.3f}",
      f"the popular share is {lsh:.3f} and recall@10 is {lrc:.3f}** against the oracle's {orc:.3f}")

# ---- sampler skew, memory, cost arithmetic -----------------------------------------------------------------------------------
pib = lambda q, B: 1 - (1 - q) ** (B - 1)
prose(f"that is {pib(0.01, 1024):.5f} for `q = 0.01` and {pib(1e-6, 1024):.5f} for `q = 1e-6`", f"(4) {pib(0.01, 1024):.5f}")
r = random.Random(1); hits = 0
for _ in range(20000):
    hits += any(r.random() < 0.01 for _ in range(63))
assert abs(hits / 20000 - pib(0.01, 64)) < 0.01
assert close(1e8 * 64 * 4 / 1e9, 25.6) and close(1e8 * 128 * 4 / 1e9, 51.2)
prose("64 float32 dimensions take 25.6 GB, at 128 take 51.2 GB")
assert close(1e8 * 1e-6, 100) and close(1000 * 1e-6, 1e-3)
prose("On 100 million items that is 100 seconds per request; on 1,000 candidates it is one millisecond")
assert close(50e6 * 2e-6, 100) and round(20e-3 / 2e-6) == 10000
prose("(1) 100 s; 10,000.")
table = src.split("**Every figure is an illustrative assumption**")[1].split("\n\n")[1]
ms = [(cells[0], float(cells[-1].split()[0])) for cells in
      ([c.strip() for c in line.strip("|").split("|")] for line in table.split("\n")[2:]) if cells[-1].endswith(" ms")]
stages, total = [v for k, v in ms if k != "total"], [v for k, v in ms if k == "total"]
assert len(stages) == 5 and total == [sum(stages)] and sum(stages) < 100, ms  # the budget adds up, under 100 ms

# ---- IVF ---------------------------------------------------------------------------------------------------------------------
items, queries, cents, lists, ivf_search = g('items'), g('queries'), g('cents'), g('lists'), g('ivf_search')
assert len(items) == 4000 and len(cents) == 64 and sorted(i for l in lists for i in l) == list(range(4000))
big = g('big')                                                              # dot(query, item) is the true logit
assert all(close(dot(queries[u], items[i]), true_logits(big, u)[i], 1e-9) for u in (0, 50) for i in (0, 999, 3999))
for q in queries[:15]:
    ids, work = ivf_search(q, items, cents, lists, 64)
    s = [dot(q, v) for v in items]
    assert ids == sorted(range(4000), key=lambda j: (-s[j], j))[:10] and work == 64 + 4000
rows = [tuple(map(float, re.findall(r"nprobe +(\d+)  dot products per query +([\d.]+)  recall@10 vs exact ([\d.]+)", l)[0]))
        for l in OUT[2].split("\n")]
assert [int(r[0]) for r in rows] == [1, 2, 4, 8, 16, 64]
assert all(a[1] < b[1] and a[2] <= b[2] for a, b in zip(rows, rows[1:])) and rows[-1][2] == 1.0
assert all(r[1] >= 64 for r in rows)
prose(f"rises from {rows[0][2]:.3f} with one list probed to {rows[3][2]:.3f} with eight, at {rows[3][1]:.1f} dot products instead of 4,000")
ivf_work = lambda n, L, p: L + p * n / L
N = 100_000_000
best = min(range(39000, 41001), key=lambda L: ivf_work(N, L, 16))
assert best == 40000 and ivf_work(N, best, 16) == 80000 == 2 * math.sqrt(16 * N) and N / 80000 == 1250
prose("40,000 lists and 80,000 dot products, 1,250 times fewer than brute force", "(5) 40,000 lists, 80,000 dot products")

# ---- cold start --------------------------------------------------------------------------------------------------------------
Eu, Ei = towers["in-batch + logQ"]
c = OUT[3].split("\n")
untrained, catmean, rand = (num(r"items ([\d.]+)", l) for l in c)
assert untrained < rand < catmean and close(rand, 0.1875, 1e-3)
def cold_ref(vec):
    hits = 0
    for u, i in cold_test:
        s = sorted(sorted(COLD), key=lambda j: (-dot(Eu[u], vec(j)), j))
        hits += i in s[:3]
    return hits / len(cold_test)
assert f"{cold_ref(lambda j: Ei[j]):.3f}" == f"{untrained:.3f}"
cm = lambda j: [sum(col) / 23 for col in zip(*(Ei[p] for p in WARM if p % 8 == j % 8))]
assert all(sum(1 for p in WARM if p % 8 == c8) == 23 for c8 in range(8))
assert f"{cold_ref(cm):.3f}" == f"{catmean:.3f}"
prose(f"the category mean reaches {catmean:.3f}",
      f"no better than random ({untrained:.3f} vs {rand:.3f} on {len(cold_test)} clicks)")
assert len(cold_test) == 94

# ---- the dot-product limit ---------------------------------------------------------------------------------------------------
users_served = g('users_served')
assert g('best_1d') == 2 and "1-d towers, best of 15625 settings: 2/3 users served" in OUT[4]
assert "2-d towers on a circle: 3/3" in OUT[4] and "-|budget - price|: 3/3" in OUT[4]
r = random.Random(5)
for _ in range(3000):                                                       # any real 1-d towers: at most 2 users served
    a, b = [r.uniform(-3, 3) for _ in range(3)], [r.uniform(-3, 3) for _ in range(3)]
    assert users_served(lambda u, i: a[u] * b[i]) <= 2
    tops = {max(range(3), key=lambda i: a[u] * b[i]) for u in range(3)}
    assert tops <= {b.index(min(b)), b.index(max(b))}                      # only the extremes can be a top choice
pts = [(0.0, 2.0), (-2.0, -1.0), (2.0, -1.0), (0.1, 0.2)]                  # the last point is inside the triangle
for _ in range(5000):
    t = r.uniform(0, 2 * math.pi)
    q = (math.cos(t) * r.uniform(0.1, 5), math.sin(t) * r.uniform(0.1, 5))
    assert max(range(4), key=lambda i: dot(q, pts[i])) != 3
prose("vertex of the convex hull of the item vectors", "No 1-d setting serves all three")

# ---- bandits -----------------------------------------------------------------------------------------------------------------
run_bandit, mu = g('run_bandit'), g('mu')
reg, shown = run_bandit([0.05, 0.08], 10000, "greedy", seed=123, prior={0: (1, 10)})
assert close(reg, 10000 * 0.03, 1e-6) and shown == [10000, 0]
for s in range(5):
    reg, shown = run_bandit(mu, 10000, "greedy", seed=s)
    assert close(reg, 1000, 1e-6) and shown[0] == 10000
for s in range(10):                                                         # regret bookkeeping is the gap per show
    for pol, cc in (("eps", 1.0), ("ucb", 1.0), ("ucb", 0.2)):
        reg, shown = run_bandit(mu, 2000, pol, seed=s, c=cc)
        assert sum(shown) == 2000 and close(reg, sum(n * (max(mu) - m) for n, m in zip(shown, mu)), 1e-6)
assert run_bandit(mu, 10, "ucb", seed=0)[1] == [1] * 10                         # UCB tries every arm before repeating
assert close(sum(mu) / 10, 0.066) and close(0.1 * 10000 * (0.12 - 0.066), 54, 1e-6)
b = {l.split(" mean")[0].strip(): num(r"mean regret +([\d.]+)", l) for l in OUT[5].split("\n")[1:]}
assert b["greedy"] == 1000.0 and 54 < b["eps 0.1"] < 54 + 120 and b["UCB c=0.2"] < b["eps 0.1"] < b["UCB1"]
assert "regret 300.0, shows [10000, 0]" in OUT[5]
prose(f"pays {b['eps 0.1']:.1f}, about", "`10000 * (0.08 - 0.05) = 300`", "`10000 * (0.12 - 0.02) = 1000`", "`0.1 * 10000 * (0.12 - 0.066) = 54`",
      f"({b['UCB1']:.1f}, worse than epsilon-greedy)", f"it gives {b['UCB c=0.2']:.1f}, but c was tuned on the same 20 seeds")

# ---- NDCG hand example -------------------------------------------------------------------------------------------------------
gain = {"a": 3, "b": 1}
dcg = lambda lst: sum(gain.get(x, 0) / math.log2(p + 2) for p, x in enumerate(lst))
nd = dcg(["b", "a", "x"]) / dcg(["a", "b"])
assert close(nd, (1 + 3 / math.log2(3)) / (3 + 1 / math.log2(3)))
prose(f"= {nd:.3f}")

# ---- every drill answer, and notes the owner removed ----------------------------------------------------------------------
prose("(1) 100 s; 10,000.", "(2) Item vectors do not depend on the user, so they are precomputed",
      "(3) Under; `log p_j`, in training only.", f"(4) {pib(0.01, 1024):.5f}.", "(5) 40,000 lists, 80,000 dot products.",
      "(6) The smallest and largest; vertices of the convex hull.",
      "(7) Arm 0 is shown every round: it wins the all-zero tie, and after its first click it alone has a positive estimate.")
assert nsh < osh                                                            # drill 3: under-recommends popular items
assert "Visual (planned)" not in src
assert f"{nd:.3f}" == "0.797"
print("ai27 code checks passed")
