"""Runs the code of data/new_lessons/sy47-data-modeling-schema-design.md.
Python blocks: the dependency tools are compared with definitions computed a different way (every implied dependency,
enumerated), the BCNF split is checked for losslessness on random instances, and the page model against a simulation.
SQL blocks: run in SQLite with foreign keys on, then every behaviour the lesson states is observed, including the
failure the counter shows once its delete trigger is removed.  Blocks tagged pgsql are not run."""
import re, sys, random, sqlite3
from itertools import combinations

src = open(sys.argv[1], encoding='utf-8').read()
ns = {}
for b in re.findall(r"```python\n(.*?)```", src, re.S):
    exec(b, ns)
closure, candidate_keys, violations = ns['closure'], ns['candidate_keys'], ns['violations']
project, bcnf_decompose, preserved = ns['project'], ns['bcnf_decompose'], ns['preserved']
pages_model = ns['expected_pages_touched']

# ---- reference: every implied dependency, built by repeated application of the rules, not by attribute closure ----------
def all_subsets(attrs):
    a = sorted(attrs)
    return [frozenset(c) for r in range(1, len(a) + 1) for c in combinations(a, r)]

def implied(attrs, fds):
    """F+ as a set of (frozenset X, attribute A): reflexivity, augmentation and transitivity until nothing new appears."""
    subs = all_subsets(attrs)
    dep = {(x, a) for x in subs for a in x}                                  # reflexivity
    for lhs, rhs in fds:
        for a in rhs:
            dep.add((frozenset(lhs), a))
    changed = True
    while changed:
        changed = False
        new = set()
        for x, a in dep:                                                     # augmentation: X->A gives XZ->A
            for z in subs:
                if (x | z, a) not in dep:
                    new.add((x | z, a))
        for x, a in dep:                                                     # transitivity: X->A and (X plus A)->B give X->B
            for y, b in dep:
                if a in y and y <= (x | {a}) and (x, b) not in dep:
                    new.add((x, b))
        if new:
            dep |= new
            changed = True
    return dep

def ref_keys(attrs, dep):
    attrs = frozenset(attrs)
    supers = [x for x in all_subsets(attrs) if all((x, a) in dep for a in attrs)]
    return [x for x in supers if not any(y < x for y in supers)]

def ref_form(attrs, fds, form):
    attrs = frozenset(attrs)
    dep = implied(attrs, fds)
    keys = ref_keys(attrs, dep)
    prime = set().union(*keys)
    for x in all_subsets(attrs):
        is_super = all((x, a) in dep for a in attrs)
        for a in attrs - x:
            if (x, a) in dep and not is_super:
                if form == 'bcnf' or a not in prime:
                    return False
    return True

rnd = random.Random(47)
def rand_fds(rnd, n_attrs):
    attrs = list('ABCDEF'[:n_attrs])
    fds = []
    for _ in range(rnd.randint(1, 4)):
        lhs = rnd.sample(attrs, rnd.randint(1, 2))
        rhs = rnd.sample(attrs, rnd.randint(1, 2))
        fds.append((tuple(lhs), tuple(rhs)))
    return attrs, fds

# ---- closure, keys and violations against the enumerated definition ------------------------------------------------------
for trial in range(300):
    attrs, fds = rand_fds(rnd, rnd.randint(3, 5))
    dep = implied(attrs, fds)
    for x in rnd.sample(all_subsets(attrs), 6):
        assert closure(x, fds) == {a for a in attrs if (x, a) in dep}, (attrs, fds, x)
    assert {frozenset(k) for k in candidate_keys(attrs, fds)} == set(ref_keys(attrs, dep)), (attrs, fds)
    for form in ('bcnf', '3nf'):
        assert (not violations(attrs, fds, form)) == ref_form(attrs, fds, form), (attrs, fds, form)

# ---- the lesson's examples -------------------------------------------------------------------------------------------------
wide = ['order_id', 'product_id', 'qty', 'product_name', 'customer_id', 'customer_email']
wfds = [(('order_id', 'product_id'), ('qty',)), (('product_id',), ('product_name',)),
        (('order_id',), ('customer_id',)), (('customer_id',), ('customer_email',))]
assert candidate_keys(wide, wfds) == [('order_id', 'product_id')]
assert len(violations(wide, wfds, '3nf')) == 3 and len(violations(wide, wfds, 'bcnf')) == 3
parts = {frozenset(p) for p in bcnf_decompose(wide, wfds)}
assert parts == {frozenset(['order_id', 'product_id', 'qty']), frozenset(['product_id', 'product_name']),
                 frozenset(['order_id', 'customer_id']), frozenset(['customer_id', 'customer_email'])}, parts
assert preserved(list(parts), wfds)

czs = ['city', 'street', 'zip']
cfds = [(('city', 'street'), ('zip',)), (('zip',), ('city',))]
assert {tuple(k) for k in candidate_keys(czs, cfds)} == {('city', 'street'), ('street', 'zip')}
assert violations(czs, cfds, '3nf') == []                        # zip -> city is allowed: city is part of a key
assert violations(czs, cfds, 'bcnf') == [(('zip',), ('city',))]
split = bcnf_decompose(czs, cfds)
assert {frozenset(p) for p in split} == {frozenset(['zip', 'city']), frozenset(['street', 'zip'])}
assert not preserved(split, cfds)                                # the BCNF split loses (city, street) -> zip
assert preserved([czs], cfds)                                    # the original table keeps it

# ---- the split is BCNF, covers the columns and joins back to exactly the original rows -----------------------------------
def make_instance(rnd, attrs, fds, rows=14, dom=3):
    inst = []
    for _ in range(rows * 6):
        row = {a: rnd.randrange(dom) for a in attrs}
        ok = all(not (all(r[a] == row[a] for a in lhs) and any(r[b] != row[b] for b in rhs)) for r in inst for lhs, rhs in fds)
        if ok and row not in inst:
            inst.append(row)
        if len(inst) >= rows:
            break
    return inst

def natural_join(tables):
    out = tables[0]
    for t in tables[1:]:
        out = [{**r, **s} for r in out for s in t if all(r[k] == s[k] for k in r.keys() & s.keys())]
    return out

def project_rows(inst, cols):
    seen, out = set(), []
    for r in inst:
        key = tuple(r[c] for c in sorted(cols))
        if key not in seen:
            seen.add(key)
            out.append({c: r[c] for c in cols})
    return out

def canon(rows):
    return {tuple(sorted(r.items())) for r in rows}

for trial in range(150):
    attrs, fds = rand_fds(rnd, rnd.randint(3, 5))
    parts = bcnf_decompose(attrs, fds)
    assert set().union(*map(set, parts)) == set(attrs)
    dep = implied(attrs, fds)
    for p in parts:                                              # each part is BCNF under the dependencies that hold inside it
        for x in all_subsets(p):
            inner = {a for a in p if (x, a) in dep}
            assert inner == set(p) or inner == set(x), (attrs, fds, p, x)
    inst = make_instance(rnd, attrs, fds)
    if inst:
        joined = natural_join([project_rows(inst, list(p)) for p in parts])
        assert canon(joined) == canon(inst), (attrs, fds, parts)   # lossless on this instance

# ---- the page model against a simulation -----------------------------------------------------------------------------------
for pages, inserts in ((100, 50), (1000, 1000), (100000, 10000), (50, 500)):
    r2 = random.Random(pages + inserts)
    trials = 200 if pages < 100000 else 20
    mean = sum(len({r2.randrange(pages) for _ in range(inserts)}) for _ in range(trials)) / trials
    want = pages_model(pages, inserts)
    assert abs(mean - want) / want < 0.02, (pages, inserts, mean, want)
assert 9400 < pages_model(100000, 10000) < 9600                # the lesson's "about 9,500"
assert abs(pages_model(1, 5) - 1) < 1e-9 and pages_model(10, 0) == 0

# ---- money as cents ------------------------------------------------------------------------------------------------------
total = 0.0
for _ in range(10):                                              # repeated addition; sum() compensates for rounding in newer Pythons
    total += 0.1
assert total != 1.0 and sum([10] * 10) == 100

# ---- SQL: run the blocks in order, in SQLite, foreign keys on ------------------------------------------------------------------
sql_blocks = [m[1] for m in re.findall(r"```(sql|sqlite)\n(.*?)```", src, re.S)]
param_block = [b for b in sql_blocks if ':new' in b]
assert len(param_block) == 1
setup = [b for b in sql_blocks if ':new' not in b]
pg = re.findall(r"```pgsql\n(.*?)```", src, re.S)
assert len(pg) == 1 and 'NULLS NOT DISTINCT' in pg[0]

def fresh(skip=None):
    db = sqlite3.connect(':memory:')
    db.execute('PRAGMA foreign_keys = ON')
    for b in setup:
        if skip and skip in b:
            b = re.sub(r"CREATE TRIGGER " + skip + r".*?END;", '', b, flags=re.S)
        db.executescript(b)
    return db

def fails(db, sql, *args):
    try:
        db.execute(sql, args)
    except sqlite3.IntegrityError:
        return True
    return False

db = fresh()
try:
    sqlite3.connect(':memory:').execute("CREATE TABLE t (x INTEGER UNIQUE NULLS NOT DISTINCT)")
    raise SystemExit('SQLite accepted NULLS NOT DISTINCT; the lesson says it does not')
except sqlite3.OperationalError:
    pass                                                         # the lesson's claim: SQLite has no such clause

db.execute("INSERT INTO customer (id, email, name) VALUES (1, 'a@x', 'A'), (2, 'b@x', 'B')")
db.execute("INSERT INTO product (id, sku, name, price_cents) VALUES (10, 's10', 'Pen', 150), (11, 's11', 'Ink', 400)")
db.execute("INSERT INTO orders (id, customer_id, placed_at, status) VALUES (100, 1, 't', 'new')")
db.execute("INSERT INTO order_item VALUES (100, 10, 2, 150), (100, 11, 1, 400)")
assert fails(db, "INSERT INTO customer (id, email, name) VALUES (3, 'a@x', 'dup')")                  # UNIQUE on the natural key
assert fails(db, "INSERT INTO product (id, sku, name, price_cents) VALUES (12, 's12', 'x', -1)")      # CHECK
assert fails(db, "INSERT INTO orders (id, customer_id, placed_at, status) VALUES (101, 1, 't', 'lost')")
assert fails(db, "INSERT INTO orders (id, customer_id, placed_at, status) VALUES (101, 99, 't', 'new')")  # no such customer
assert fails(db, "INSERT INTO order_item VALUES (100, 10, 1, 150)")                                    # the pair is already there
db.execute("INSERT INTO orders (id, customer_id, placed_at, status) VALUES (102, 1, 't', 'new')")
assert fails(db, "INSERT INTO order_item VALUES (102, 10, 0, 150)")                                    # qty must be positive
assert fails(db, "INSERT INTO order_item VALUES (102, 10, 1, -5)")                                     # price must not be negative
assert fails(db, "INSERT INTO order_item VALUES (102, 12, 1, 150)")                                    # no such product
assert fails(db, "DELETE FROM customer WHERE id = 1")                                                  # RESTRICT: has orders
assert fails(db, "DELETE FROM product WHERE id = 10")                                                  # RESTRICT: was sold
assert not fails(db, "DELETE FROM customer WHERE id = 2")                                              # no orders, so allowed
# the line keeps the price charged when the product's price changes
db.execute("UPDATE product SET price_cents = 999 WHERE id = 10")
assert db.execute("SELECT SUM(qty * unit_price_cents) FROM order_item WHERE order_id = 100").fetchone()[0] == 700
# CASCADE: deleting the order removes its lines and nothing else
db.execute("DELETE FROM orders WHERE id = 100")
assert db.execute("SELECT COUNT(*) FROM order_item").fetchone()[0] == 0
assert db.execute("SELECT COUNT(*) FROM product").fetchone()[0] == 2

# UNIQUE and NULL: many invoices without a reference, no two with the same one
db.execute("INSERT INTO invoice (id, external_ref) VALUES (1, NULL), (2, NULL), (3, 'r1')")
assert fails(db, "INSERT INTO invoice (id, external_ref) VALUES (4, 'r1')")

# soft delete: a handle can be reused once its holder is deleted, never while two are live
db.execute("INSERT INTO account (id, handle) VALUES (1, 'sam')")
assert fails(db, "INSERT INTO account (id, handle) VALUES (2, 'sam')")
db.execute("UPDATE account SET deleted_at = 'now' WHERE id = 1")
db.execute("INSERT INTO account (id, handle) VALUES (2, 'sam')")
assert fails(db, "INSERT INTO account (id, handle) VALUES (3, 'sam')")

# ---- the stored counter equals the recount after random inserts and deletes; without the delete trigger it does not -------
def counter_run(db, seed):
    r = random.Random(seed)
    for c in range(1, 6):
        db.execute("INSERT INTO customer (id, email, name) VALUES (?, ?, 'n')", (c, f'c{c}@x'))
    live = []
    for i in range(1, 400):
        if live and r.random() < 0.4:
            oid = live.pop(r.randrange(len(live)))
            db.execute("DELETE FROM orders WHERE id = ?", (oid,))
        else:
            db.execute("INSERT INTO orders (id, customer_id, placed_at, status) VALUES (?, ?, 't', 'new')", (i, r.randint(1, 5)))
            live.append(i)
    return db.execute("""SELECT COUNT(*) FROM customer c
                         WHERE c.order_count != (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id)""").fetchone()[0]

for seed in range(20):
    assert counter_run(fresh(), seed) == 0, seed
drift = sum(counter_run(fresh(skip='orders_count_del'), seed) for seed in range(20))
assert drift > 0                                                 # the recount sees the missing trigger

# ---- the closure table, built only by the lesson's own insert statement --------------------------------------------------------
insert_path = param_block[0]
for seed in range(60):
    r = random.Random(seed)
    d = fresh()
    n = r.randint(2, 40)
    parent = {}
    for node in range(1, n + 1):
        p = None if node == 1 else r.randint(1, node - 1)
        parent[node] = p
        d.execute("INSERT INTO category (id, parent_id, name) VALUES (?, ?, 'c')", (node, p))
        if p is None:
            d.execute("INSERT INTO category_path VALUES (?, ?, 0)", (node, node))
        else:
            d.execute(insert_path.strip().rstrip(';'), {'new': node, 'parent': p})
    for anc in range(1, n + 1):
        by_table = {row[0] for row in d.execute("SELECT descendant FROM category_path WHERE ancestor = ?", (anc,))}
        by_cte = {row[0] for row in d.execute(
            "WITH RECURSIVE t(id) AS (SELECT ? UNION ALL SELECT c.id FROM category c JOIN t ON c.parent_id = t.id) SELECT id FROM t", (anc,))}
        by_dfs, stack = set(), [anc]
        while stack:
            x = stack.pop()
            by_dfs.add(x)
            stack += [k for k, v in parent.items() if v == x]
        assert by_table == by_cte == by_dfs, (seed, anc)
    for node in range(1, n + 1):                                  # depth is the distance to the root
        depth, x = 0, node
        while parent[x] is not None:
            x, depth = parent[x], depth + 1
        assert d.execute("SELECT depth FROM category_path WHERE ancestor = 1 AND descendant = ?", (node,)).fetchone()[0] == depth

d = fresh()                                                       # a chain of 100 stores 100 * 101 / 2 pairs
for node in range(1, 101):
    d.execute("INSERT INTO category (id, parent_id, name) VALUES (?, ?, 'c')", (node, None if node == 1 else node - 1))
    if node == 1:
        d.execute("INSERT INTO category_path VALUES (1, 1, 0)")
    else:
        d.execute(insert_path.strip().rstrip(';'), {'new': node, 'parent': node - 1})
assert d.execute("SELECT COUNT(*) FROM category_path").fetchone()[0] == 5050

print("sy47 code checks passed")
