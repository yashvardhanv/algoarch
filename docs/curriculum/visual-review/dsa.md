# Animation fit review: track `dsa`

## Summary

1. Reviewed 29 guides (ds01..ds28, ds30). ds00 has an interactive document but no row in `lesson_guides`; ds29 and ds31 do not exist.
2. Interactive widgets already exist for ds00..ds18 (Trace, frames simulations, parameter models). ds19..ds30 have none, and these are where the gaps are.
3. Strongest unserved lessons: ds28 (recursion tree), ds26 (sorting), ds23 (KMP), ds20 (Fenwick/segment tree), ds19 (Dijkstra/Tarjan), ds25 (Kahn), ds24 (cyclic sort), ds27 (grid rotate/spiral).
4. Seven lessons carry a "Visual (planned)" note (ds20, ds23, ds24, ds25, plus ds26, ds27, ds28 which are NOT yet in docs/curriculum/visual-briefs.md). Those three should be added to the briefs file.
5. Honest low scorers: ds00, ds01, ds18 (prose, advice or a table) and most of ds02/ds04/ds06 (the existing trace already does the job). Lessons ds01..ds18 only score 4+ where a second, different scene is missing.

Value scale: 5 = dynamic/spatial and typically misread from text; 0 = prose. "Existing" = widget already in `lesson_documents` for that lesson. Effort S under half a day, M about a day, L multiple days.

## Table

| id | title | value | kind | tool | effort | attach under heading | storyboard |
|---|---|---|---|---|---|---|---|
| ds00 | The Recognition Engine | 1 | none | HTML cards | S | (no guide row; document only) | A problem sentence lights up trigger phrases that route to a pattern card; the existing quiz widget already does the job. Existing: quiz widget. |
| ds01 | Complexity & the Recognition Reflex | 2 | comparison/chart | SVG+GSAP | S | `## 5. The costs Python actually has` | Same 10^5 input run through O(n), O(n log n), O(n^2) as growing bars, with `list.pop(0)` vs `deque.popleft()` showing the hidden quadratic. Existing: constraint-dial frames widget covers the n limit table. |
| ds02 | Hashmap as an Index | 2 | data-structure-op | HTML cards | S | `### Shape 4 — canonical-key map` | Words `eat`, `tea`, `tan` get sorted keys and drop into dict buckets (`aet`, `ant`). Existing: Two Sum complement-map trace. |
| ds03 | Two Pointers | 3 | algorithm-trace | SVG+GSAP | S | `### Trapping Rain Water — two pointers with running maxima` | Bars `[0,1,0,2,1,0,1,3,2,1,2,1]`; left/right pointers advance toward the taller wall while water fills each column to the running max. Also Dutch flag three-way partition. Existing: Two Sum sorted and Container With Most Water traces (the harder variants are uncovered). |
| ds04 | Sliding Window | 3 | algorithm-trace | SVG+GSAP | S | `### Minimum Window Substring — the have/need counter` | Window over a string with a `need` counter table; `have` ticks up on grow, shrink loop fires repeatedly while the window stays valid. Existing: longest_unique and min_len_subarray traces. |
| ds05 | Prefix Sums & Difference Arrays | 3 | algorithm-trace | SVG+GSAP | S | `### D — 2D prefix sum` | A grid with the query rectangle assembled by inclusion-exclusion (add big block, subtract two strips, add back corner overlap). Difference array range-update `+v at l, -v at r+1` as a step then a sweep is a second scene. Existing: range-sum simulation and subarray_sum trace. |
| ds06 | Binary Search & Search on Answer | 3 | algorithm-trace | SVG+GSAP | S | `### C — rotated sorted array` | Rotated array with `lo`/`mid`/`hi`; each step highlights which half is sorted and discards the other. Existing: predicate-view frames widget and min_eating_speed trace. |
| ds07 | Monotonic Stack & Deque | 3 | data-structure-op | SVG+GSAP | S | `### D — monotonic deque for sliding-window maximum` | Window slides over `[1,3,-1,-3,5,3,6,7]`, smaller tail values are popped, front expires by index. Existing: daily_temperatures, largest_rectangle traces, stack simulation. |
| ds08 | Heaps & Top-K | 3 | data-structure-op | SVG+GSAP | M | `### D — two heaps for a running median` | Stream of numbers lands in max-heap or min-heap, rebalances across the median line, median read from the two roots. Existing: k_largest trace and size-3 heap simulation. |
| ds09 | Linked List Surgery | 4 | data-structure-op | SVG+GSAP | M | `### Reverse Nodes in k-Group` | Nodes as boxes with next-arrows; `[1..6]`, k=3: the group is cut, three pointers flip arrows one at a time, the group is spliced back via the dummy head. LRU dict+DLL splice is the second scene. Existing: reverse_list and Floyd cycle traces. |
| ds10 | Trees & DFS Return-Value Design | 4 | algorithm-trace | SVG+GSAP | M | `## 3. The three DFS shapes` | Tree call stack: `dfs` descends, each node returns a value that bubbles up while a global `best` updates for the diameter; shape 3 shows state passed down instead. Existing: diameter post-order trace only. |
| ds11 | Graphs: BFS, DFS & Modelling | 3 | algorithm-trace | SVG+GSAP | M | `### A — BFS, and the visited placement that decides correctness` | Side by side: mark visited at push vs at pop; the queue fills with duplicates in the second case. Grid flood wave for multi-source BFS is already covered. Existing: Rotting Oranges frames widget. |
| ds12 | Union-Find (DSU) | 3 | data-structure-op | SVG+GSAP | S | `### Optimisation 1 — path compression` | A chain of 6 parents; `find(5)` walks up, then every visited node re-points to the root and the tree flattens. Existing: "same unions, two implementations" frames widget (partly overlaps). |
| ds13 | Backtracking | 4 | algorithm-trace | SVG+GSAP | M | `## 5. Duplicates — sort, then skip siblings` | Decision tree for `[1,2,2]` subsets; the same-level duplicate branch greys out and is pruned, path list grows and pops under the tree. Existing: choose-explore-unchoose frames widget; this adds the duplicates and pruning scenes. |
| ds14 | Dynamic Programming I: 1D | 3 | algorithm-trace | SVG+GSAP | S | `## 5. LIS — the problem with two very different solutions` | Patience tails array: each number replaces the first tail >= itself via binary search while the length counter only grows when appended. Existing: naive fib call counts and coin_change frames widgets. |
| ds15 | Dynamic Programming II: 2D & Sequences | 4 | algorithm-trace | SVG+GSAP | M | `## 5. Knapsack — and the loop order that decides everything` | 1D knapsack row, capacity loop forward (item reused, wrong) vs backward (each item once), with cell arrows showing which already-updated slot is read. Existing: edit-distance simulation. |
| ds16 | Greedy & Intervals | 3 | algorithm-trace | SVG+GSAP | S | `## 5. The exchange argument, applied` | Intervals on a timeline sorted by end; the optimal set's first interval is swapped for the earliest-ending one and still fits. Sweep-line concurrent count is a second scene. Existing: max non-overlapping frames widget. |
| ds17 | Tries & Bit Manipulation | 3 | data-structure-op | SVG+GSAP | M | `## 4. Where a trie earns its keep — Word Search II` | Grid DFS walks beside the trie; a dead branch with no words below is pruned and the whole search path is cut. Bit tricks (`x & (x-1)` clearing lowest set bit) are a cheap S-size second scene. Existing: trie over 12 words and "integer is a set" frames widgets. |
| ds18 | Mock Rounds & 45-Min Protocol | 1 | comparison/chart | HTML cards | S | `## 2. The 45-minute protocol` | A 45-minute timeline with phase blocks (clarify, plan, code, test) filling in. Mostly advice. Existing: scorecard and cold-write timer widgets. |
| ds19 | Advanced Graphs: Shortest Paths, MST & SCC | 5 | algorithm-trace | SVG+GSAP | L | `## 3. Dijkstra, the One You Must Write From Memory` | Weighted graph; the heap pops the cheapest node, relaxes edges (dist labels update in place), stale `(d, u)` entries are skipped. Later scenes: Bellman-Ford rounds, Kruskal edge sort with DSU, Tarjan low-link on a bridge graph. None existing, no brief. |
| ds20 | Segment Trees & Fenwick Trees (BIT) | 5 | data-structure-op | SVG+GSAP | M | `## 3. Fenwick Tree` (segment-tree scene under `## 4. Segment Tree for a Non-Invertible Operation (Iterative, Min)`) | 8 leaves; query `[2, 6]` splits into 4 highlighted nodes; Fenwick `prefix(6)` hops 6, 4, 0 via `i -= i & -i` and `add(2)` hops 2, 4, 8 via `i += i & -i` with binary labels. Existing brief: yes (visual-briefs.md). |
| ds21 | Bitmask DP & State Compression | 3 | algorithm-trace | SVG+GSAP | M | `## 3. Route Cost: Held-Karp` | Masks of 4 cities drawn as a layered lattice (by bit count); `dp[mask][last]` fills layer by layer along `mask | 1<<k` edges. Submask `3^n` counting is a second scene. No brief. |
| ds22 | Math, Probability & Reservoir Sampling | 3 | algorithm-trace | SVG+GSAP | S | `## 5. Reservoir Sampling` | k=2 slots, stream 1..6; item N enters with probability k/N and evicts a random slot; a probability bar per item stays equal at k/N. Sieve of Eratosthenes crossing-out grid is a second S scene. No brief. |
| ds23 | String Algorithms: KMP, Rabin-Karp & Rolling Hash | 5 | algorithm-trace | SVG+GSAP | M | `## 3. KMP: the Prefix Function` | Pattern `aabaaab` drawn twice; at index 5 the mismatch falls back k=2 to `pi[1]=1` by an arrow, then matches; text pointer never moves back. Rolling hash window as a second scene. Existing brief: yes. |
| ds24 | Cyclic Sort & In-Place State Encodings | 4 | data-structure-op | SVG+GSAP | S | `## 3. The Core Routine and What You Read Off It` | `[3,1,4,2]` as boxes with arrows value to home slot; swap chain 3, 4, 2 lands each value home in 3 swaps while `i` stays put. Floyd cycle on the array is a second scene. Existing brief: yes. |
| ds25 | Topological Sort & DAG Dependency Resolution | 4 | algorithm-trace | SVG+GSAP | S | `## 3. Kahn's Algorithm` | `find_order(4, [[1,0],[2,0],[3,1],[3,2]])`: in-degrees `[0,1,1,2]` on nodes; peel 0, neighbours' counts tick down, queue and output list fill; add a cycle and the leftover nodes stay lit. Existing brief: yes. |
| ds26 | Sorting and Selection | 5 | algorithm-trace | SVG+GSAP | M | `## 3. Merge Sort, Stability and Counting Inversions` (quicksort partition under `## 4. Quicksort, Done So It Cannot Blow Up`) | Array as bars; merge sort splits then merges with two read heads and an inversion counter, quicksort Lomuto partition sweeps around the pivot, plus a comparisons counter against the `lg(n!)` line. Existing note: "Visual (planned)" in the lesson only; NOT yet in visual-briefs.md. |
| ds27 | Matrix and Grid Problems | 4 | algorithm-trace | SVG+GSAP | M | `## 4. Rotate, Transpose and Spiral` | A 4x4 grid: transpose swaps pairs across the diagonal, then rows reverse, giving a 90 degree clockwise turn; spiral shows four boundaries (top, bottom, left, right) shrinking. Flood fill stars as an opening scene. Existing note: "Visual (planned)" in the lesson only; NOT yet in visual-briefs.md. |
| ds28 | Recursion Fundamentals | 5 | algorithm-trace | SVG+GSAP | S | `## 4. The Recursion Tree, Its Cost, and the Cache` | Call tree of `fib(5)` (15 calls) with repeated subtrees shaded, then memo cache hits collapse them to 9 calls; a second scene grows the call stack up and down for stack depth. Existing note: "Visual (planned)" in the lesson only; NOT yet in visual-briefs.md. |
| ds30 | Design a Data Structure | 3 | data-structure-op | HTML cards | M | `## 5. LFU Cache: LRU With One More Dimension` | Count buckets as columns of key cards; a `get` moves a key from bucket 1 to 2, `min_count` marker updates, a `put` at capacity evicts the oldest card in the lowest bucket. Min Stack pairs `(value, min)` as a second S scene. No brief. |

## Ranked top 8

1. **ds28 Recursion Fundamentals (5, S)**
   Learners cannot see how 15 calls collapse to 9 under a cache from text; the tree is the whole lesson.
   Cheapest scene in the batch (fixed `fib(5)` tree), and the same composition can be reused in ds14 and ds13.
   Planned note already in the lesson, but missing from visual-briefs.md.
2. **ds26 Sorting and Selection (5, M)**
   Sorting bars is the canonical animation people expect, and merge vs partition vs counting differ visibly.
   The comparisons counter against the `lg(n!)` line turns an abstract floor argument into something watchable.
   Scene reuse across merge, quick, quickselect gives three or four videos from one engine.
3. **ds23 KMP and Rolling Hash (5, M)**
   The fall-back via `pi[k-1]` is notoriously misread; the two-row pattern with an arrow is exactly a scrubbable picture.
   Uses the lesson's own `aabaaab` trace with known values, so correctness is easy to check.
   A brief already exists.
4. **ds20 Segment Trees and Fenwick Trees (5, M)**
   Which 4 nodes a query `[2, 6]` decomposes into and why `i & -i` hops land there is purely spatial.
   Binary-labelled slot hops make the bit trick visible, which text cannot do.
   A brief already exists; no widget yet.
5. **ds19 Advanced Graphs (5, L)**
   Dijkstra relaxation, Bellman-Ford rounds and Tarjan low-link are all state-on-a-graph and a top FAANG topic.
   No widget exists for any of it, and stale-heap-entry skipping is a classic misunderstanding.
   Largest effort because it is four algorithms; start with Dijkstra only.
6. **ds25 Topological Sort (4, S)**
   In-degree counts ticking down as nodes are peeled is a perfect time-based picture, with a tiny known example.
   Adding a cycle at the end shows the "stuck" condition clearly.
   A brief already exists.
7. **ds24 Cyclic Sort (4, S)**
   Swap chains where `i` does not advance are confusing in text; arrows from value to home slot make the argument obvious.
   Very small scene, `[3,1,4,2]`, quick to build.
   A brief already exists.
8. **ds27 Matrix and Grid Problems (4, M)**
   Transpose-then-reverse as rotation and the four shrinking spiral boundaries are spatial and often misremembered.
   Lesson text already flags a planned visual and has no widget.
   Needs adding to visual-briefs.md.

Runners-up (existing widget already, so a second scene rather than a first): ds13 duplicates/pruning tree, ds15 knapsack loop direction, ds09 k-group reversal, ds10 DFS return-value flow.
