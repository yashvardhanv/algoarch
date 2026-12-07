"""Runs the python blocks of data/new_lessons/ds30-design-a-data-structure.md against brute-force models:
MinStack, FreqStack, LFUCache (count, then recency), PeekingIterator, NestedIterator (laziness) and ZigzagIterator."""
import re, sys, random
src = open(sys.argv[1], encoding='utf-8').read()
ns = {}
for b in re.findall(r"```python\n(.*?)```", src, re.S):
    exec(b, ns)
MinStack, FreqStack, LFUCache = ns['MinStack'], ns['FreqStack'], ns['LFUCache']
PeekingIterator, NestedIterator, ZigzagIterator = ns['PeekingIterator'], ns['NestedIterator'], ns['ZigzagIterator']
rnd = random.Random(30)

def raises(exc, fn):
    try:
        fn()
    except exc:
        return True
    return False

# ---- MinStack against a list
for trial in range(300):
    m, ref = MinStack(), []
    for _ in range(rnd.randint(0, 60)):
        if ref and rnd.random() < 0.45:
            assert m.pop() == ref.pop()
        else:
            x = rnd.randint(-5, 5)                       # small range: many equal minimums
            m.push(x); ref.append(x)
        assert len(m) == len(ref)
        if ref:
            assert m.top() == ref[-1] and m.get_min() == min(ref)
e = MinStack()
assert all(raises(IndexError, f) for f in (e.pop, e.top, e.get_min))
d = MinStack(); d.push(2); d.push(1); d.push(1)          # a repeated minimum survives one pop
d.pop(); assert d.get_min() == 1

# ---- FreqStack against a scan: highest count, ties to the latest push
def ref_pop(lst):
    cnt = {}
    for v in lst:
        cnt[v] = cnt.get(v, 0) + 1
    best = max(cnt.values())
    for i in range(len(lst) - 1, -1, -1):
        if cnt[lst[i]] == best:
            return lst.pop(i)

for trial in range(400):
    f, ref = FreqStack(), []
    for _ in range(rnd.randint(0, 70)):
        if ref and rnd.random() < 0.4:
            assert f.pop() == ref_pop(ref)
        else:
            x = rnd.randint(0, 4)
            f.push(x); ref.append(x)
        assert len(f) == len(ref)
assert raises(IndexError, FreqStack().pop)
f = FreqStack()
for x in (5, 7, 5, 7, 4, 5):
    f.push(x)
assert [f.pop() for _ in range(6)] == [5, 7, 5, 4, 7, 5]

# ---- LFUCache against a model that evicts min (count, last-use tick)
class RefLFU:
    def __init__(self, cap):
        self.cap, self.d, self.t = cap, {}, 0
    def get(self, k):
        if k not in self.d:
            return -1
        self.t += 1
        v, c, _ = self.d[k]
        self.d[k] = (v, c + 1, self.t)
        return v
    def put(self, k, v):
        if self.cap == 0:
            return
        self.t += 1
        if k in self.d:
            _, c, _ = self.d[k]
            self.d[k] = (v, c + 1, self.t)
            return
        if len(self.d) >= self.cap:
            victim = min(self.d, key=lambda q: (self.d[q][1], self.d[q][2]))
            del self.d[victim]
        self.d[k] = (v, 1, self.t)

for trial in range(500):
    cap = rnd.randint(0, 5)
    a, b = LFUCache(cap), RefLFU(cap)
    for _ in range(rnd.randint(1, 120)):
        k = rnd.randint(0, 7)
        if rnd.random() < 0.5:
            assert a.get(k) == b.get(k), (cap, k)
        else:
            v = rnd.randint(0, 99)
            a.put(k, v); b.put(k, v)
        assert set(a._value) == set(b.d), (cap,)
        assert len(a._value) <= cap
assert raises(ValueError, lambda: LFUCache(-1))
c = LFUCache(2)
log = []
c.put(1, 1); c.put(2, 2); log.append(c.get(1)); c.put(3, 3)
log += [c.get(2), c.get(3)]; c.put(4, 4)
log += [c.get(1), c.get(3), c.get(4)]
assert log == [1, -1, 3, -1, 3, 4], log

# ---- PeekingIterator, including None as a real element
for trial in range(200):
    data = [rnd.choice([None, 0, 1, 2, 'a']) for _ in range(rnd.randint(0, 10))]
    p, out = PeekingIterator(data), []
    while p.has_next():
        assert p.has_next() and p.peek() == p.peek()      # peeking and asking twice consume nothing
        out.append(p.next())
    assert out == data
    assert raises(StopIteration, p.peek) and raises(StopIteration, p.next)

# ---- NestedIterator against a recursive flatten, and laziness
def nest(depth):
    return [nest(depth - 1) if depth and rnd.random() < 0.4 else rnd.randint(0, 9) for _ in range(rnd.randint(0, 4))]

def flat(x):
    for i in x:
        if isinstance(i, list):
            yield from flat(i)
        else:
            yield i

for trial in range(400):
    data = nest(4)
    it, out = NestedIterator(data), []
    while it.has_next():
        it.has_next()                                     # idempotent
        out.append(it.next())
    assert out == list(flat(data)), data
    assert raises(StopIteration, it.next)
assert not NestedIterator([[], [[]], [[], []]]).has_next()
pulled = []
class Probe(list):                                         # a list whose iteration reports how far it was read
    def __iter__(self):
        for i in range(1000):
            pulled.append(i)
            yield i
it = NestedIterator([Probe()])
assert it.has_next() and len(pulled) == 1                  # reading ahead costs one element, not the whole input
assert it.next() == 0 and it.next() == 1 and len(pulled) == 2

# ---- ZigzagIterator
def ref_zig(lists):
    out, i = [], 0
    while any(i < len(l) for l in lists):
        out += [l[i] for l in lists if i < len(l)]
        i += 1
    return out

for trial in range(300):
    lists = [[rnd.randint(0, 9) for _ in range(rnd.randint(0, 5))] for _ in range(rnd.randint(0, 4))]
    z, out = ZigzagIterator(*lists), []
    while z.has_next():
        out.append(z.next())
    assert out == ref_zig(lists), lists
    assert raises(StopIteration, z.next)

print("ds30 code checks passed")
