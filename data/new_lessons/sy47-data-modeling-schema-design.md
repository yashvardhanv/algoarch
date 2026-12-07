# Lesson 47 — Data Modeling and Schema Design

> **Priority:** ★★★★☆ — every system design answer has a data model step, and the follow-ups ("what is the key?", "what happens on delete?", "why is that column duplicated?") are where a loose schema shows.
>
> **Study time:** 60 minutes. **Do this after:** Postgres I: Indexes & Scans; NoSQL, LSM Trees & Cassandra.
>
> **Level:** core.

Most interview schemas are a list of boxes with arrows. This lesson is about what a schema promises: which facts are stored once, which rules the database enforces so that application bugs cannot break them, and which copies you keep on purpose and how you keep them right. The tool code is checked in `test/lesson_code/sy47_check.py`: the normal-form tools against the textbook definitions on random inputs, and the SQL against SQLite. Postgres-only statements are marked and are not run. See Sources for what was read.

---

## 1. Mental Model

> **A schema is a set of invariants you push into the database. Store each fact once, make the database refuse states that cannot be true, and keep a copy only when you can name the read it speeds up and the mechanism that keeps it correct.**

- **A fact lives in one row.** If a customer's email is on every order row, changing it is many writes, and a missed one is a contradiction no query can detect.
- **Constraints are cheaper than code.** `NOT NULL`, `UNIQUE`, `CHECK` and foreign keys run on every writer, including the script someone runs at 2 a.m.
- **Normalise first, copy second.** A normalised schema is correct by construction. Denormalisation is a performance decision with a cost, and you should be able to state both.
- **Some copies are facts, not duplicates.** The price on an order line is the price at the time of the sale; it must not follow the product table. Section 6 shows how to tell the difference.
- **The key choice is a storage and locality decision,** not only an identity one (section 4).

*Visual (planned): the order schema as boxes, with a delete on the customer, on an order and on a product showing which rows each foreign-key action touches. Not built yet.*

---

## 2. Recognition Reflex

| The prompt or the schema says… | Reach for |
|---|---|
| "the same value appears in many rows" | split it out; one row owns the fact (section 3) |
| "a user can have many of X" | foreign key on X pointing to the user, with an index on that column |
| "many users, many groups" | a join table with a composite primary key (section 5) |
| "what happens when we delete a user?" | name the foreign-key action per relationship (section 5) |
| "email must be unique but is optional" | `UNIQUE` allows several NULLs; decide if that is what you want (section 5) |
| "unique among live rows, deleted rows kept" | partial unique index (section 7) |
| "a category tree, find all descendants" | adjacency list, closure table or path; pick by the query (section 7) |
| "the dashboard needs an order count per customer" | a stored counter, with a way to prove it right (section 6) |
| "ids across shards or services" | UUIDs, and time-ordered ones if the index matters (section 4) |
| "flexible attributes per item" | a typed column if you query it, a JSON column if you only carry it (section 8) |

---

## 3. Normalisation, Without the Folklore

A **functional dependency** `X → Y` says: any two rows that agree on X agree on Y. A **superkey** is a set of columns whose closure is every column (it determines the whole row). A **candidate key** is a *minimal* superkey: remove any column and it stops being one. A column is **prime** if it is part of some candidate key. A dependency is **trivial** if its right side is already inside its left side. The normal forms are rules about which dependencies you are allowed to have.

- **Second normal form:** no non-prime column depends on a proper subset of a candidate key.
- **Third normal form (3NF):** for every non-trivial dependency `X → A`, either X is a superkey, or A is prime (part of some candidate key).
- **Boyce–Codd normal form (BCNF):** for every non-trivial dependency `X → A`, X is a superkey. Stricter than 3NF.

The anomalies are what you are avoiding. With a wide order-lines table `(order_id, product_id, qty, product_name, customer_id, customer_email)`: the product's name is repeated per line (update anomaly), a new product cannot be stored until it is ordered (insert anomaly), and deleting an order's last line loses the fact of which customer placed the order, and the customer's email too if it was that customer's last line anywhere (delete anomaly).

The tools below compute attribute closure, candidate keys and the dependencies that break 3NF or BCNF (2NF is not checked separately; a partial dependency on a key also breaks 3NF unless its right side is prime). They are written for small schemas: the key search tries every column subset.

```python
from itertools import combinations

def closure(attrs, fds):
    out = set(attrs)
    changed = True
    while changed:
        changed = False
        for lhs, rhs in fds:
            if set(lhs) <= out and not set(rhs) <= out:
                out |= set(rhs)
                changed = True
    return out

def candidate_keys(attrs, fds):
    attrs, keys = set(attrs), []
    for size in range(1, len(attrs) + 1):
        for cols in combinations(sorted(attrs), size):
            if closure(cols, fds) == attrs and not any(set(k) <= set(cols) for k in keys):
                keys.append(cols)
    return keys

def violations(attrs, fds, form="bcnf"):
    """Dependencies that break the form, as (lhs, sorted new columns)."""
    keys = candidate_keys(attrs, fds)
    prime = {a for k in keys for a in k}
    bad = []
    for lhs, rhs in fds:
        extra = set(rhs) - set(lhs)
        if not extra or closure(lhs, fds) == set(attrs):
            continue                                  # trivial, or the left side is a superkey
        if form == "3nf" and extra <= prime:
            continue                                  # allowed in 3NF: the right side is part of a key
        bad.append((tuple(lhs), tuple(sorted(extra))))
    return bad
```

For the wide table, with the dependencies `(order_id, product_id) → qty`, `product_id → product_name`, `order_id → customer_id` and `customer_id → customer_email`, the only key is `(order_id, product_id)` and three dependencies break both 3NF and BCNF. Splitting on a violation gives the textbook design: lines, products, orders, customers.

```python
def project(sub, fds):
    """The dependencies that hold inside `sub`, as one entry per column subset (exponential; small schemas only)."""
    sub, out = set(sub), []
    for size in range(1, len(sub)):
        for cols in combinations(sorted(sub), size):
            rhs = (closure(cols, fds) & sub) - set(cols)
            if rhs:
                out.append((cols, tuple(sorted(rhs))))
    return out

def bcnf_decompose(attrs, fds):
    attrs = set(attrs)
    for lhs, rhs in violations(attrs, project(attrs, fds)):
        left = closure(lhs, fds) & attrs               # the left side with everything it determines
        return bcnf_decompose(left, fds) + bcnf_decompose((attrs - left) | set(lhs), fds)
    return [attrs]

def preserved(parts, fds):
    """True if every original dependency can still be derived from the dependencies inside the parts."""
    inside = [d for p in parts for d in project(p, fds)]
    return all(set(rhs) <= closure(lhs, inside) for lhs, rhs in fds)
```

**BCNF can lose a rule.** Take `(city, street, zip)` with `(city, street) → zip` and `zip → city`. Both `(city, street)` and `(street, zip)` are keys, so `zip → city` is fine in 3NF (its right side is part of a key) but breaks BCNF. The BCNF split gives `(zip, city)` and `(street, zip)`, and then nothing in the schema stops two rows with the same city and street and different zips. `preserved` returns false for it. The 3NF answer keeps the original table and accepts the repeated city. This is the one place where "more normal" is not "more correct", and it is the answer to "why not always BCNF?".

Normalise to 3NF as the default and say so; reach for BCNF when a repeated value is a real risk and no rule is lost by the split.

---

## 4. Keys: Natural, Surrogate, and the Index Underneath

A **natural key** is a value from the domain (an email, a SKU). A **surrogate key** is an identifier you generate (an integer or a UUID) that means nothing.

| Choice | For | Against |
|---|---|---|
| natural key as the primary key | no extra column; self-explanatory | domains change (emails change); the key is copied into every referencing row and index |
| surrogate integer key | small, ordered by creation | unique only within one database; guessable if exposed |
| random UUID (version 4) | can be generated anywhere; unique across systems | 128 bits; new keys land at random places in the index |
| time-ordered UUID (version 7) | generated anywhere; new keys land near the end | 128 bits; embeds the creation time |

The default that survives most follow-ups: a surrogate primary key, **plus** a `UNIQUE` constraint on the natural key. The surrogate is what other tables reference; the constraint is what stops duplicates.

The PostgreSQL documentation says the `uuid` type holds a 128-bit value as defined by RFC 9562, that PostgreSQL generates version 4 and version 7 natively, and, on the UUID Functions page, that version 7 is time-ordered with a 48-bit millisecond timestamp field. The cost of key size is plain arithmetic: one billion rows and an 8-byte key against a 16-byte key is 8 GB more per copy of the key, before alignment and index overhead, and the key is copied into every foreign-key column and every index that includes it.

**Why order matters.** An index keeps keys sorted. If new keys always sort last, inserts go to the same few pages at the right edge. If they are random, each insert goes to a random page, so the pages being written are spread across the whole index. A model of that, with `pages` leaf pages and `inserts` random keys:

```python
def expected_pages_touched(pages, inserts):
    """Expected number of distinct pages hit by `inserts` keys spread uniformly over `pages` pages."""
    return pages * (1 - (1 - 1 / pages) ** inserts)
```

With 100,000 leaf pages and 10,000 inserts, random keys touch about 9,500 different pages; ordered keys touch only the pages the new rows fill, a few dozen if a page holds a few hundred keys (an illustrative figure). That is a model, not a measurement of Postgres: it counts pages, not cache behaviour or write-ahead-log volume. It is the reason to prefer time-ordered ids when the table is large and the index does not fit in memory, and a reason the choice does not matter for a small table.

---

## 5. Relationships and What Delete Means

One schema, used for the rest of the lesson. Money is stored as integer cents (binary floating point cannot store 0.1 exactly, so ten additions of 0.1 do not make 1.0).

```sql
CREATE TABLE customer (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL
);
CREATE TABLE product (
  id INTEGER PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0)
);
CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customer(id) ON DELETE RESTRICT,
  placed_at TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('new', 'paid', 'shipped', 'cancelled'))
);
CREATE TABLE order_item (
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES product(id) ON DELETE RESTRICT,
  qty INTEGER NOT NULL CHECK (qty > 0),
  unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0),
  PRIMARY KEY (order_id, product_id)
);
CREATE INDEX orders_customer ON orders (customer_id);
CREATE INDEX order_item_product ON order_item (product_id);
```

The statements are run against SQLite, with `PRAGMA foreign_keys = ON` (SQLite does not enforce foreign keys unless you turn that on per connection; Postgres always does). Two things in the DDL are SQLite spellings: `INTEGER PRIMARY KEY` generates ids only in SQLite (in Postgres write `bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY`, as the later `pgsql` block does), and the date column is plain text. The constraint semantics described below are the ones the Postgres documentation states, and were not run on Postgres. Three things in it are choices you should be able to defend:

- **One-to-many is a foreign key on the many side** (`orders.customer_id`), with an index on it. The documentation notes that a foreign key must reference a primary key or unique columns, and that deleting from the referenced table needs a scan of the referencing table, so index the referencing column.
- **Many-to-many is a table of its own** (`order_item`): a composite primary key on the two ids stops the same pair twice, and the extra columns (`qty`) belong to the pair, not to either side.
- **Each foreign key says what a delete does.** The documentation lists the actions: `NO ACTION` (the default) fails the delete unless the check is deferred, `RESTRICT` fails it immediately and cannot be deferred, `CASCADE` deletes the referencing rows, and `SET NULL` or `SET DEFAULT` change the referencing column. Here a customer with orders cannot be deleted (`RESTRICT`), a product that was ever sold cannot be deleted (`RESTRICT`), and deleting an order removes its lines (`CASCADE`). `CASCADE` is right for a part that has no meaning without its parent; the documentation's example is that deleting a product should not silently delete the order lines that mention it.

**NULL and `UNIQUE`.** A `UNIQUE` column accepts any number of NULLs, because two NULLs are not equal. That is what you want for an optional external reference and a trap for "email must be unique" if the column is nullable:

```sql
CREATE TABLE invoice (
  id INTEGER PRIMARY KEY,
  external_ref TEXT UNIQUE
);
```

Many invoices can have no `external_ref`; two cannot share one. The Postgres documentation says the default can be changed with `NULLS NOT DISTINCT` (not run here; the check confirms SQLite rejects the clause):

```pgsql
CREATE TABLE invoice (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  external_ref text UNIQUE NULLS NOT DISTINCT
);
```

**Constraints that span rows.** A `CHECK` sees one row. For "no two bookings of one room overlap", the Postgres documentation points to exclusion constraints (`EXCLUDE USING gist`), which are Postgres-specific (from memory, not from a page read: using one on plain integer or text columns needs the `btree_gist` extension); the portable alternative is a transaction that checks and inserts under a lock, which is an application rule, not a schema rule.

---

## 6. Denormalise on Purpose

There are three kinds of copy, and they behave differently.

1. **A historical fact.** `order_item.unit_price_cents` records what the customer was charged. It is not a copy of `product.price_cents`, even though it starts equal. Change the product's price and old orders must not change. Do not "fix" this by joining to the product.
2. **A derived value kept for reads.** A count, a total, a latest-activity time. It can be recomputed, so it can be wrong, and it needs a mechanism and a check.
3. **A convenience copy** (a customer's name on the order row). Avoid unless a measured read needs it; it creates the update anomaly of section 3.

For the second kind, a stored counter kept by triggers. This block is **SQLite syntax** (tagged `sqlite`, and run by the check); Postgres needs the same logic as a trigger function (`CREATE FUNCTION ... RETURNS trigger`) and `CREATE TRIGGER ... EXECUTE FUNCTION`, which is not run here:

```sqlite
ALTER TABLE customer ADD COLUMN order_count INTEGER NOT NULL DEFAULT 0;
CREATE TRIGGER orders_count_ins AFTER INSERT ON orders
BEGIN
  UPDATE customer SET order_count = order_count + 1 WHERE id = NEW.customer_id;
END;
CREATE TRIGGER orders_count_del AFTER DELETE ON orders
BEGIN
  UPDATE customer SET order_count = order_count - 1 WHERE id = OLD.customer_id;
END;
```

The check inserts and deletes orders at random and requires `order_count` to equal `COUNT(*)` for every customer. Remove the delete trigger and it fails, which is the point: the counter is only as good as the list of writes that touch it. Two costs to state out loud: every order write for a customer updates the same customer row, so a very active customer is a contention point (not measured here), and a counter that drifts needs a recount job to repair it. If the read is rare, `SELECT COUNT(*)` against the indexed foreign key is the denormalisation you did not need.

**Tell the examiner what keeps the copy right:** a trigger or the one code path, a periodic recount that compares, or an append-only event stream that rebuilds the copy.

---

## 7. Trees and Soft Delete

**A tree.** Three layouts, chosen by the question you ask most.

| Layout | Store | Subtree query | Move a subtree |
|---|---|---|---|
| adjacency list | `parent_id` on each row | recursive query, one level per step | change one row |
| closure table | one row per ancestor and descendant pair | one join | delete the pairs from the old ancestors to the subtree, insert the pairs from the new ones; pairs inside the subtree stay |
| materialised path | the path as a string on each row | prefix match | rewrite the path of every row below |

The closure table, with insertion that reuses the parent's rows:

```sql
CREATE TABLE category (
  id INTEGER PRIMARY KEY,
  parent_id INTEGER REFERENCES category(id),
  name TEXT NOT NULL
);
CREATE TABLE category_path (
  ancestor INTEGER NOT NULL REFERENCES category(id) ON DELETE CASCADE,
  descendant INTEGER NOT NULL REFERENCES category(id) ON DELETE CASCADE,
  depth INTEGER NOT NULL,
  PRIMARY KEY (ancestor, descendant)
);
```

To add a node `:new` under `:parent`, copy each of the parent's ancestor rows one level deeper and add the node's own row:

```sql
INSERT INTO category_path (ancestor, descendant, depth)
SELECT ancestor, :new, depth + 1 FROM category_path WHERE descendant = :parent
UNION ALL
SELECT :new, :new, 0;
```

The check builds random trees, inserts through exactly this statement, and compares the descendants query (`SELECT descendant FROM category_path WHERE ancestor = ?`) with a recursive walk of `parent_id` and with a Python depth-first search. The size of the table is the cost: a chain of `d` nodes stores `d(d+1)/2` pairs, which is why closure tables suit shallow, read-heavy trees.

**Soft delete and `UNIQUE`.** If you keep deleted rows, a plain unique constraint blocks reusing a handle. A partial unique index applies the rule only to live rows (the syntax works in both SQLite and Postgres):

```sql
CREATE TABLE account (
  id INTEGER PRIMARY KEY,
  handle TEXT NOT NULL,
  deleted_at TEXT
);
CREATE UNIQUE INDEX account_handle_live ON account (handle) WHERE deleted_at IS NULL;
```

Two live accounts cannot share a handle; a live one and a deleted one can. The costs of soft delete are not in this index: every query now needs `deleted_at IS NULL`, foreign keys still point at deleted rows, and personal data you promised to delete is still there. Say which of those the product requires before choosing it.

---

## 8. Columns, JSON and Evolution

- **Typed column when you filter, join, sort or constrain on it.** The database can only enforce and index what it can see.
- **JSON column when you carry it and show it.** Per-tenant custom fields, a vendor payload, a settings blob. If the same key shows up in a `WHERE` clause twice, promote it to a column.
- **Enumerations as `CHECK (status IN (...))`** are easy to read and need a migration to extend; a lookup table with a foreign key needs a row to extend. Either is fine; say which and why.
- **Time** as one agreed zone-aware type, and money as integer minor units or an exact decimal type, never a binary float.
- **Changing a live schema** is its own topic: add the new column, backfill, switch readers and writers, then drop the old one, with the lock behaviour in *Postgres II: MVCC & Locking*. A schema that is hard to change is usually one with copies nobody listed.

**Document and wide-column stores.** *NoSQL, LSM Trees & Cassandra* already covers query-first modelling: there you design the table from the read, and duplication is the normal price. The two approaches share one rule, name the read, and differ in what the database enforces for you.

---

## 9. Failure Modes

| Failure | What goes wrong | Mitigation |
|---|---|---|
| the same fact stored twice, written separately | the two disagree and no query shows which is right | one owner row, or a named mechanism and a recount |
| foreign key with no index on the child column | a parent delete scans the child table | index every foreign-key column you delete through or join on |
| `ON DELETE CASCADE` on a business record | one delete removes history | `RESTRICT` for records that matter; `CASCADE` only for owned parts |
| nullable `UNIQUE` column used as "unique" | duplicates with NULL pass | `NOT NULL`, or know the NULL rule and the `NULLS NOT DISTINCT` option |
| price read from the product table for an old order | history changes when the price does | store the charged price on the line |
| stored counter with a write path that skips the trigger | the count drifts quietly | one write path, plus a periodic recount |
| random primary keys on a very large table | writes spread over the whole index | time-ordered ids, or accept it for small tables |
| soft delete with a plain `UNIQUE` | a deleted handle can never be reused | partial unique index on live rows |

---

## 10. Pitfalls Checklist

1. **Boxes and arrows with no keys.** Every table needs a primary key and a stated natural key.
2. **A foreign key without an action.** Say what delete does for each relationship.
3. **Storing totals and names "for speed" with no proof of need.** Measure the read first.
4. **Two columns that must agree, with nothing enforcing it.** Use a constraint or remove one.
5. **Using BCNF as a religion.** It can drop a rule (section 3); say when you stop at 3NF.
6. **Floats for money.** Use integer cents or an exact decimal.
7. **Assuming `UNIQUE` means one NULL.** It allows many by default.
8. **A deleted row that still holds personal data.** Soft delete is not erasure.
9. **A foreign-key column nobody indexed.** The child table is scanned on a parent delete.
10. **Forgetting that a surrogate key hides duplicates.** Keep the natural key unique.

---

## Drills

1. Given `(student, course) → grade`, `course → teacher` and the table `(student, course, grade, teacher)`: name the key, name the dependency that breaks 3NF, and write the decomposition.
2. Why is `(city, street, zip)` with `(city, street) → zip` and `zip → city` in 3NF but not BCNF, and what does the BCNF split lose?
3. An order line stores `unit_price_cents`. A colleague wants to delete the column and join to `product.price_cents`. What breaks, and in which scenario?
4. Choose the foreign-key action for: line to order; order to customer; order line to product; comment to a deleted author. Defend each in one sentence.
5. A `users.email` column is `UNIQUE` and nullable. Two rows have no email. Does the database reject the second? How would you change that in Postgres?
6. A table has 100,000 leaf pages and receives 10,000 inserts. Using the model, how many pages do random keys touch, and how many do ordered keys touch? What does the model leave out?
7. A closure table holds a chain of 100 categories. How many rows does it store, and what does adding a node at the bottom insert?
8. Remove the delete trigger from the counter. Describe the exact sequence that makes the stored count wrong.

---

## Homework

1. Run `bcnf_decompose` on the wide order-lines table and on your own schema from a past project; list each dependency that forced a split and decide whether the split is worth it.
2. Add `ON DELETE SET NULL` to an optional relationship (a product manager on a product) and write the check that fails first without it.
3. Write the move-a-subtree statements for the closure table (delete the old ancestor pairs, insert the new ones) and a randomised check against a brute-force tree.
4. Add a periodic recount for `order_count` that reports and repairs drift, and a check that corrupts a count and sees it caught.
5. Design the schema for a calendar with recurring events. State which rules the database enforces and which the application must, and where you would use an exclusion constraint.

---

## Sources

All read on 7 December 2026. The documentation pages displayed PostgreSQL 19 as current.

- PostgreSQL documentation, *5.5 Constraints* (postgresql.org/docs/current/ddl-constraints.html): the not-null, unique (including the NULL rule and `NULLS NOT DISTINCT`), foreign-key actions (`NO ACTION`, `RESTRICT`, `CASCADE`, `SET NULL`, `SET DEFAULT`) and the advice to index referencing columns, and the exclusion-constraint syntax.
- PostgreSQL documentation, *8.12 UUID Type* and *9.15 UUID Functions* (postgresql.org/docs/current/datatype-uuid.html and functions-uuid.html): the 128-bit type, RFC 9562, native version 4 and version 7 generation, the time-ordered version 7 with a 48-bit millisecond timestamp (the last two from the UUID Functions page). RFC 9562 itself was not read.
- Not read: any normalisation textbook or paper (the definitions of 2NF, 3NF and BCNF and the BCNF decomposition procedure are stated from general knowledge and checked against brute-force definitions in the lesson's check), any source on index page splits or UUID insert performance (section 4's page model is the lesson's own and is not a measurement), SQLite's documentation (the SQL is run against SQLite and its behaviour is what the check observed), and any source on closure tables or materialised paths.

## Further reading (not consulted)

- A database-theory text on functional dependencies, normal forms and decomposition.
- The RFC 9562 text on UUID layout.
- Postgres documentation on `CREATE INDEX` and on partial indexes.

*Last reviewed: 7 December 2026.*
