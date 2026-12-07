# Lesson — Design a Data Structure: Min Stack, Frequency Stack, LFU Cache and Iterators

> **Priority:** ★★★★ — "design a data structure with these operations, each in O(1)" is a standing coding-round format, and it is graded on the reasoning you say aloud as much as on the code.
>
> **Study time:** 75 minutes. **Do this after:** Lesson 7 (monotonic stack), Lesson 9 (linked lists, which already builds the LRU cache) and Lesson 10 (trees, which already builds the paused inorder traversal). It pairs with the System Design lesson "Low-Level Design (LLD) & Machine Coding" (sy32), which treats LRU as an object-design exercise.
>
> **Level:** core.

Lesson 9 builds an LRU cache from a dictionary and a doubly linked list. the System Design lesson on Low-Level Design (sy32) uses it as the warm-up for low-level design. Lesson 10 shows an iterative inorder traversal as "an iterator paused between `next()` calls". This lesson does not repeat any of that. It teaches the method those three examples share, then applies it to the four designs that those lessons name only in a problem table or not at all: a stack that reports its minimum, a stack that pops its most frequent element, an LFU cache, and iterators that look ahead, flatten and interleave.

---

## 1. Mental Model

> **Every "design it" problem is a list of operations with a cost for each. You pick one structure per cost you cannot afford to pay by scanning, and then you state the one fact that keeps all of them in agreement.**

The method has four moves, in this order:

1. **Write the operation list and the target cost of each**, aloud, before any code. "`push`, `pop`, `top`, `get_min`, all O(1)."
2. **Find the operation that cannot be done by looking at the data you already keep.** For a min stack that is `get_min`: a plain stack cannot answer it without a scan.
3. **Add exactly the state that answers it, and attach it to the thing that changes it.** The minimum is a property of the stack *as it was at each push*, so it is stored beside each pushed value.
4. **State the invariant in one sentence** and check that every operation preserves it. "The second field of the top entry is the minimum of everything at or below it."

Two habits come with this. Define the behaviour of the empty and degenerate cases yourself before the interviewer asks (what does `pop` on an empty stack do; what does capacity zero mean). And keep the extra state in one place: when two structures must agree, a bug is always a path that updated one and not the other.

---

## 2. Recognition

### Triggers

- "Design a structure that supports X, Y and Z in O(1)." The statement names the costs; each one rules out a scan.
- "Implement an iterator for ..." or "`has_next` and `next`". The structure is hidden; what you control is when work happens.
- "Evict the least ... item." Eviction order is the whole problem; the lookup is a dictionary.

### Anti-triggers

- Operations that need ordering by a changing key and range queries: that is a balanced tree or a heap with lazy deletion, not a constant-time design.
- A plain LRU cache. It is Lesson 9, section 5, and in the System Design lesson "Low-Level Design (LLD) & Machine Coding" (sy32), section 6. This lesson only extends it by one dimension.

---

## 3. Min Stack: Keep the Answer Beside the Value

Recipe: each stack entry carries the minimum of the stack up to and including itself.

```python
class MinStack:
    def __init__(self):
        self._s = []                      # (value, minimum of this entry and everything below it)

    def push(self, x):
        low = x if not self._s else min(x, self._s[-1][1])
        self._s.append((x, low))

    def pop(self):
        if not self._s:
            raise IndexError("pop from empty MinStack")
        return self._s.pop()[0]

    def top(self):
        if not self._s:
            raise IndexError("top of empty MinStack")
        return self._s[-1][0]

    def get_min(self):
        if not self._s:
            raise IndexError("get_min of empty MinStack")
        return self._s[-1][1]

    def __len__(self):
        return len(self._s)
```

Invariant: for every index `i`, `_s[i][1] == min(value for value, _ in _s[:i+1])`. `push` keeps it because the new minimum is the smaller of the new value and the old top's minimum. `pop` keeps it because removing the top leaves every lower entry untouched; the minimum of the remaining stack is already stored in the new top. That is why no recomputation is ever needed: the answer was stored at the moment it was cheap.

Two follow-ups that come up every time:

- **"Can you use less space?"** Yes, by storing a second stack of minima that only grows when a new value is less than or equal to the current minimum (equal values must be stored, or a pop of one duplicate would lose the minimum). Same time, less space when pushes are mostly larger. Say the trade, then write the simple version first.
- **"What about the maximum, or both?"** The same entry carries two numbers. The structure does not change.

`MinStack` is also the smallest example of the whole lesson: the extra state is not a second index over the data, it is a summary that rides along with each change.

---

## 4. Frequency Stack: Group by Count, Stack Within the Group

Operations: `push(x)`, and `pop()` which removes the **most frequent** element, breaking ties by whichever was pushed **most recently**. Both O(1).

A heap would give O(log n). The O(1) design uses the fact that a count only ever changes by one.

```python
class FreqStack:
    def __init__(self):
        self._count = {}                  # value -> how many copies are in the stack
        self._groups = {}                 # count f -> stack of values, in the order they reached count f
        self._top = 0                     # highest count present; 0 means empty

    def push(self, x):
        f = self._count.get(x, 0) + 1
        self._count[x] = f
        self._groups.setdefault(f, []).append(x)
        if f > self._top:
            self._top = f

    def pop(self):
        if not self._top:
            raise IndexError("pop from empty FreqStack")
        group = self._groups[self._top]
        x = group.pop()
        if not group:
            del self._groups[self._top]
            self._top -= 1
        self._count[x] -= 1
        if not self._count[x]:
            del self._count[x]
        return x

    def __len__(self):
        return sum(self._count.values())
```

Why `_top -= 1` is enough: a value reaches count `f` only by first having count `f - 1`, so whenever group `f` exists, group `f - 1` exists too. After group `_top` empties, the next highest count is exactly `_top - 1`; no search is needed. A value with count 3 appears in groups 1, 2 and 3, once each, and popping it removes it from group 3 only. That is the point of the design: the groups are *layers*, not a partition.

---

## 5. LFU Cache: LRU With One More Dimension

Operations: `get(key)` returns the value or -1; `put(key, value)` inserts or updates; both O(1). When full, a `put` of a new key evicts the key with the **lowest use count**, and among those the **least recently used**. Both `get` and `put` of an existing key count as a use.

Take Lesson 9's LRU idea and apply it per count. One ordered bucket per count, oldest first, plus one integer, `min_count`, naming the lowest non-empty bucket.

```python
from collections import OrderedDict

class LFUCache:
    def __init__(self, capacity):
        if capacity < 0:
            raise ValueError("capacity must be >= 0")
        self.capacity = capacity
        self._value = {}                  # key -> value
        self._count = {}                  # key -> use count
        self._bucket = {}                 # count -> OrderedDict of keys, least recently used first
        self._min = 0                     # lowest count that has a non-empty bucket

    def _touch(self, key):
        f = self._count[key]
        bucket = self._bucket[f]
        del bucket[key]
        if not bucket:
            del self._bucket[f]
            if self._min == f:
                self._min = f + 1         # the key moved up by one, so that bucket is non-empty
        self._count[key] = f + 1
        self._bucket.setdefault(f + 1, OrderedDict())[key] = None

    def get(self, key):
        if key not in self._value:
            return -1
        self._touch(key)
        return self._value[key]

    def put(self, key, value):
        if self.capacity == 0:
            return
        if key in self._value:
            self._value[key] = value
            self._touch(key)
            return
        if len(self._value) >= self.capacity:
            bucket = self._bucket[self._min]
            victim, _ = bucket.popitem(last=False)     # oldest in the lowest bucket
            if not bucket:
                del self._bucket[self._min]
            del self._value[victim]
            del self._count[victim]
        self._value[key] = value
        self._count[key] = 1
        self._bucket.setdefault(1, OrderedDict())[key] = None
        self._min = 1                     # a new key always has the lowest possible count
```

Invariant: `_min` is the smallest count with a non-empty bucket whenever the cache is non-empty. It is maintained in exactly two places, and each is a one-line argument:

- **`_touch`.** If the bucket the key left became empty and was the minimum, the key is now in bucket `f + 1`, so `f + 1` is the new minimum. Nothing else can be lower.
- **Inserting a new key.** It lands in bucket 1, which is the lowest possible count, so `_min = 1`. This is also correct after an eviction, because the eviction happens before the insert.

Eviction happens **before** the new key is added. Evicting after would sometimes evict the key you just inserted, since it has the lowest count.

`OrderedDict` gives O(1) delete by key, append, and pop from the front, which stands in for the doubly linked list of Lesson 9. In an interview where you must show the list, say that this is the same list with a hash index and write it if asked.

---

## 6. Iterators: Decide When the Work Happens

An iterator design has two cost questions: how much work does construction do, and how much does each `next` do? A good answer pulls from the source **lazily** and holds the smallest state that remembers where it is.

Every design below needs `has_next` to be answerable without consuming anything. The cleanest way is one slot of lookahead.

```python
_EMPTY = object()                         # a value that cannot appear in the data, not even None


class PeekingIterator:
    def __init__(self, source):
        self._it = iter(source)
        self._ahead = next(self._it, _EMPTY)

    def has_next(self):
        return self._ahead is not _EMPTY

    def peek(self):
        if self._ahead is _EMPTY:
            raise StopIteration
        return self._ahead

    def next(self):
        value = self.peek()
        self._ahead = next(self._it, _EMPTY)
        return value
```

The sentinel is an `object()` rather than `None` because `None` is a legal element; a data structure that treats `None` as "end" silently drops it.

**Flatten a nested list, lazily.** The input is a list whose items are integers or further lists, to any depth. Do not flatten it up front: construction would cost the whole input and memory for a full copy. Keep a stack of iterators, one per open level.

```python
class NestedIterator:
    def __init__(self, nested):
        self._stack = [iter(nested)]
        self._ready = _EMPTY

    def _fill(self):
        while self._ready is _EMPTY and self._stack:
            try:
                item = next(self._stack[-1])
            except StopIteration:
                self._stack.pop()
                continue
            if isinstance(item, list):
                self._stack.append(iter(item))
            else:
                self._ready = item

    def has_next(self):
        self._fill()
        return self._ready is not _EMPTY

    def next(self):
        if not self.has_next():
            raise StopIteration
        value, self._ready = self._ready, _EMPTY
        return value
```

`has_next` does the descent, because an empty inner list means "there is a next list but no next integer", and only walking can tell. It is safe to call repeatedly: once `_ready` is filled the loop does not run. This is the same trade as Lesson 10's iterative inorder: the stack is the recursion, held between calls. The memory held is the nesting depth, not the input size.

**Interleave several sources (zigzag).** Take one element from each source in turn, skipping a source once it is exhausted. A queue of lookahead iterators does it; a source rejoins the back of the queue only if it still has something.

```python
from collections import deque


class ZigzagIterator:
    def __init__(self, *sources):
        self._queue = deque(p for p in map(PeekingIterator, sources) if p.has_next())

    def has_next(self):
        return bool(self._queue)

    def next(self):
        if not self._queue:
            raise StopIteration
        p = self._queue.popleft()
        value = p.next()
        if p.has_next():
            self._queue.append(p)
        return value
```

Each `next` is O(1). Construction pulls one element from every source, which is the price of an honest `has_next`; state that, because a source that is expensive to advance (a network page) may make it the wrong design.

---

## 7. The Interview Script

> *"Let me write the operations and what each should cost. For `get_min` a plain stack needs a scan, so I'll store the minimum so far next to every value. The invariant is that each entry's second field is the minimum of everything at or below it. `push` computes it from the old top; `pop` needs no repair because the new top already holds the right answer. I'll define `pop` on an empty stack to raise, and I'll test one element, a repeated minimum, and pushing then popping back down."*

For the LFU cache add: *"I have two things to evict by, count and then recency. One ordered bucket per count gives recency inside a count, and one integer, `min_count`, finds the lowest bucket. I update `min_count` in two places only, and I evict before I insert."*

---

## 8. Pitfalls

| Pitfall | What happens | Fix |
|---|---|---|
| Recomputing the minimum on `pop` | O(n) pop, fails the stated cost | Store it with each entry |
| Storing the minimum only when strictly smaller (space-saving variant) | Popping one of two equal minimums loses it | Store on `<=` |
| LFU: evict after inserting | The new key, with the lowest count, can be evicted at once | Evict first |
| LFU: forget `_min = 1` on insert | Next eviction looks in an empty or wrong bucket | Reset on every new key |
| LFU: `put` on an existing key does not count as a use | Wrong eviction order versus the statement | Call `_touch` |
| LFU with capacity 0 | Eviction from an empty bucket raises | Return early |
| Treating `None` as "end of data" in an iterator | Drops a legal element | Use a private sentinel |
| Flattening in the constructor | Violates lazy pulls and costs full memory | Stack of iterators |
| `has_next` that consumes | Calling it twice skips an element | Fill a slot once, then only read it |

---

## 9. Drills

1. Write `MinStack` with the second, smaller-space stack of minimums. State why `<=` is required, with a three-push counterexample.
2. Extend `MinStack` to support `get_max` in the same entries, then explain why the cost of `get_min` and `get_max` together is still O(1).
3. Trace `FreqStack` on pushes `5, 7, 5, 7, 4, 5` and write the groups after each push; then list the order of six pops.
4. Write a brute-force `FreqStack` (scan for the highest count, break ties by latest position) and compare it with the O(1) version on random operations.
5. Trace `LFUCache(2)` on `put 1, put 2, get 1, put 3, get 2, get 3, put 4, get 1, get 3, get 4`. Which key is evicted at each `put`?
6. Add a `delete(key)` to `LFUCache` and say what must be repaired if the deleted key was the only one in the minimum bucket.
7. Write `PeekingIterator` without a sentinel, using `None`, and find the input that breaks it.
8. Make `NestedIterator` accept tuples as well as lists, and explain why strings must not be treated as nested sequences.
9. Generalise `ZigzagIterator` from taking one element per source to taking `k` per source per round, and say what changes in the queue logic.

---

## 10. Homework

Do these in order. Each pairs a problem family with a section of this lesson.

1. **Min Stack** (155). Section 3.
2. **Maximum Frequency Stack** (895). Section 4.
3. **LFU Cache** (460). Section 5; write the brute-force version first and compare.
4. **Peeking Iterator** (284). Section 6.
5. **Flatten Nested List Iterator** (341). Section 6; compare with the recursion exercise in Lesson 28.
6. **Zigzag Iterator** (281). Section 6, then the k-source version.
7. **Binary Search Tree Iterator** (173), as in Lesson 10, then rewrite it with the lookahead idea of section 6.
8. **LRU Cache** (146), from Lesson 9 without looking, then say in one sentence what LFU adds.

---

## Sources and further reading

Read and used for this lesson:

- This course's own Lessons 7, 9, 10 and 28 and the System Design lesson sy32, read in full in this repository before writing. Used for: what each already teaches (LRU from a dictionary and a doubly linked list; the Min Stack, LFU Cache and BST Iterator named only as rows in problem tables; the paused iterative inorder traversal; Flatten Nested List Iterator as a recursion exercise; LRU as a low-level design warm-up), so that this lesson adds the designs they leave out and does not repeat them.

Not consulted: the Python documentation for `collections.OrderedDict` and `collections.deque` (their O(1) operations are used here, and the code is checked for behaviour by `test/lesson_code/ds30_check.py`, not for running time), Blind 75, *Elements of Programming Interviews*, and any paper on LFU caches. The statements about which problems are common in interviews, the LeetCode problem numbers and the idea of the space-saving minimum stack are from memory and were not read from a source for this lesson; check the problem numbers on the site before relying on them. The frequency-stack and LFU designs are standard techniques with no source behind them here; they are verified for correctness against brute-force models, not for time bounds.

*Last reviewed: 7 December 2026.*
