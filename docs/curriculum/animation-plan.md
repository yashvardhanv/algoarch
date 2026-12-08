# Lesson animation plan

Written 2026-12-08 after a review of 152 of the 153 lessons (`ai00` has no guide text; five reviewers, one per track group; per-lesson tables are in `docs/curriculum/visual-review/`). The animation for lesson ai28 (gradient descent) is already live and is the template.

## What we are building

Each animation is one **HyperFrames composition** (HTML + a paused GSAP timeline + SVG, or Three.js where 3D helps) under `video/lessons/<name>/`. Its scene is a pure function of time. The same file is (1) played inside the lesson page with play, scrub, speed and full screen (`public/lesson-visuals.js`) and (2) rendered to MP4 by HyperFrames for YouTube (16:9) and Reels (9:16). `tools/content/sync-visuals.js` copies it to the site, and a test keeps the two in step.

## What the review found

| value | meaning | lessons |
|---|---|---|
| 5 | dynamic or spatial, usually misread from text | 26 |
| 4 | clear win | 42 |
| 3 | useful, not urgent | 48 |
| 0 to 2 | prose, advice or already well served | 36 |

- **68 candidates** (value 4 or 5). Almost all are SVG + GSAP. Only `ai02` (embedding space) and optionally `ai30` (query, key, value space) justify Three.js.
- **Most of the Behavioral track stays text.** Only `be08` (offer structure over years 1 to 5) is a clear win; `be07`, `be10` and `be11` are optional HTML-card builds. Keep personal details (salary, employer shutdown dates in `be02`, `be03`, `be05`, `be13`) out of any rendered video.
- **Many lessons already have interactive widgets** (`ds00` to `ds18`, `ai01` to `ai18`, `sy01` to `sy36` have recorded Trace, Bench or simulation documents). A scrubbable animation there is a narrated explainer on top of the widget, not the first visual. `sy37` to `sy77` and `ds19` onward have no widget at all, so animations fill a real gap there.
- **Reviewers read headings and key sections, not every word** (the reports say so). Treat each storyboard as a proposal and re-check it against the lesson when its build starts. Scores for `sy33` to `sy36` rest on thin reading.

## Shared engines (build once, reuse)

The cheapest path is a small shared kit, not 68 hand-made scenes. Each engine takes data (the lesson's own numbers) and returns a timeline.

| engine | what it draws | first user | then |
|---|---|---|---|
| array / cell-row trace | cells, pointers, swaps, highlights | ds26 sorting | ds23, ds20, ds24, ds27, ds15 |
| tree / graph | nodes, edges, call stack, queue | ds28 recursion tree | ds10, ds13, ds25, ds19 |
| space-time diagram | nodes as lanes, messages as arrows, clock ticks | sy46 clocks | sy68, sy69, sy09, sy40 |
| sequence / pipeline | boxes, request arrows, state badges | sy12 Kafka | ai12, ai10, ai01, sy10, sy16, sy23 |
| interleaving enumerator | two actors, every ordering, the bad one highlighted | sy51 | sy45 |
| token and mask grid | tokens, attention heat map, masked vocabulary | ai30 | ai25, ai09 |
| geo grid | cells, prefixes, neighbour lookup | sy26 | sy43 |
| stacked bars over time | bars scrubbed across years | be08 | sy30, ai31 |

## Build order

Rule from the owner: **one first, then review, then the rest.** Wave 1 is five lessons covering four engine families (`ds28` and `ds25` share the tree and graph engine), built one at a time. The first one (`ds28`) is shown to the owner before the others start.

### Wave 1: pilots (5 lessons: S 2, M 2, L 1)

prove the kit and the pipeline across the engine families.

| id | lesson | value | kind | effort | attach under |
|---|---|---|---|---|---|
| ds28 | Recursion Fundamentals | 5 | algorithm-trace | S | `## 4. The Recursion Tree, Its Cost, and the Cac |
| ds25 | Topological Sort & DAG Dependency Resolution | 4 | algorithm-trace | S | `## 3. Kahn's Algorithm` |
| sy12 | Kafka II: Consumers & Compaction | 5 | system-flow/sequence | M | 3. The Two Rebalance Protocols |
| sy46 | Time, Clocks and Ordering | 5 | system flow | M | ## 4. Deep Dive 2: Happened-Before and Three Log |
| ai30 | Attention and the Transformer Block | 5 | math/3D + algorithm-trace | L | 3. Scaled Dot-Product Attention (mask under 6. M |

Wave 1 storyboards (from the reviews):

- **ds28** Recursion Fundamentals: Call tree of `fib(5)` (15 calls) with repeated subtrees shaded, then memo cache hits collapse them to 9 calls; a second scene grows the call stack up and down for stack depth. Existing note: "Visual (planned)" in the lesson only; NOT yet in visual-briefs.md.
- **ds25** Topological Sort & DAG Dependency Resolution: `find_order(4, [[1,0],[2,0],[3,1],[3,2]])`: in-degrees `[0,1,1,2]` on nodes; peel 0, neighbours' counts tick down, queue and output list fill; add a cycle and the leftover nodes stay lit. Existing brief: yes.
- **sy12** Kafka II: Consumers & Compaction: Same group, same new consumer joining, shown as two lanes on one time axis: eager revokes every partition and everyone stalls, cooperative moves only the partitions that must move in two rounds while the rest keep consuming; a throughput strip shows the gap. E
- **sy46** Time, Clocks and Ordering: Space-time diagram of three processes with messages; Lamport counters, then vector stamps appear on each event, concurrent pairs flash, and a skewed-clock LWW write loses a causally later write (section 3). (Brief: same diagram.)
- **ai30** Attention and the Transformer Block: Existing note. Tokens produce q/k/v; Q K^T / sqrt(d_k) fills the n x m score grid cell by cell, softmax row-normalises into a heat map, the upper triangle goes -inf grey (causal mask), output rows are weighted V sums; a d_k slider shows softmax saturating with

### Wave 2: value 5 (22 lessons: S 0, M 19, L 3)

the rest of the strongest lessons.

| id | lesson | value | kind | effort | attach under |
|---|---|---|---|---|---|
| ai12 | Model Context Protocol (MCP) Server | 5 | sequence | M | 2. The protocol, byte by byte |
| ai25 | Constrained Generation & Logits Guardrails | 5 | algorithm-trace | M | 4. A Grammar as an Automaton (mask under 3. Mask |
| be08 | Offer Structure and Equity Playbook | 5 | stacked bars scrubbed across years 1 to  | M | ## 5. Comparing Two Offers by Structure |
| ds20 | Segment Trees & Fenwick Trees (BIT) | 5 | data-structure-op | M | `## 3. Fenwick Tree` (segment-tree scene under ` |
| ds23 | String Algorithms: KMP, Rabin-Karp & Rolling H | 5 | algorithm-trace | M | `## 3. KMP: the Prefix Function` |
| ds26 | Sorting and Selection | 5 | algorithm-trace | M | `## 3. Merge Sort, Stability and Counting Invers |
| sy09 | Distributed Consensus & Raft | 5 | system-flow/sequence | M | 2. Raft: Leader Election (and 3. Log Replication |
| sy24 | Case Study: Newsfeed | 5 | system-flow/sequence | M | 5. The Core Problem: Fan-Out |
| sy26 | Case Study: Uber / Geospatial | 5 | math/3D (2-D spatial) | M | 4. Why You Can't Use a Normal Index |
| sy38 | Case Study: Collaborative Docs/Whiteboard | 5 | algorithm-trace | M | 5. Deep Dive 1: Operational Transformation, Work |
| sy40 | Distributed Transactions, Spanner TrueTime | 5 | system flow | M | ## 6. Deep Dive 2: TrueTime and Commit Wait, Sim |
| sy43 | Proximity Service (geohash) | 5 | algorithm trace | M | ## 5. Deep Dive 1: Geohash, Built |
| sy45 | Caching Patterns and Consistent Hashing | 5 | algorithm trace + data structure op | M | ## 5. Deep Dive 1: The Stale Fill, Enumerated (p |
| sy49 | Overload, Load Shedding, Cascading Failures | 5 | algorithm trace + comparison/chart | M | ## 4. Deep Dive 1: Run the Loop |
| sy51 | Scaling Patterns I: Reads, Writes, Contention | 5 | algorithm trace + system flow | M | ## 5. Contention: When the Hardware Is Idle and  |
| sy53 | Workflow Orchestration (durable execution) | 5 | algorithm trace | M | ## 4. A Workflow, and a Crash at Every Point |
| sy56 | Top-K and Trending | 5 | data structure op + algorithm trace | M | ## 5. Deep Dive 1: Counting Under a Memory Budge |
| sy68 | Distributed Lock Service | 5 | system flow | M | ## 8. Deep Dive 3: The Pause, and What Fencing F |
| sy69 | Dynamo-style Key-Value Store | 5 | system flow | M | ## 5. Deep Dive 1: Quorums, and the Hole a Slopp |
| ai02 | Tokens & Embeddings | 5 | math/3D + algorithm-trace | L | 4. What an embedding actually is (tokenizer part |
| ai23 | High-Throughput LLM Serving: vLLM & PagedAtten | 5 | data-structure-op | L | 5. PagedAttention: The KV Cache as Virtual Memor |
| ds19 | Advanced Graphs: Shortest Paths, MST & SCC | 5 | algorithm-trace | L | `## 3. Dijkstra, the One You Must Write From Mem |

### Wave 3: value 4 (41 lessons: S 5, M 35, L 1)

after the kit is stable; roughly 40 lessons.

| id | lesson | value | kind | effort | attach under |
|---|---|---|---|---|---|
| ds24 | Cyclic Sort & In-Place State Encodings | 4 | data-structure-op | S | `## 3. The Core Routine and What You Read Off It |
| sy11 | Kafka I: The Log & Producers | 4 | data-structure-op | S | 3. Ordering — the Q7 answer |
| sy16 | Networking, TLS & Load Balancing | 4 | system-flow/sequence | S | 1. The Round Trips Before Your First Byte |
| sy23 | Case Study: WhatsApp / Real-Time Chat | 4 | system-flow/sequence | S | 5. The Core Problem: Connection Routing |
| sy30 | Case Study: Task Scheduler | 4 | comparison/chart | S | 5. Smearing the Spike |
| ai01 | RAG, From Scratch | 4 | system-flow | M | 3. The Six Steps |
| ai04 | Hybrid Retrieval & Reranking | 4 | algorithm-trace | M | 4. Reciprocal Rank Fusion |
| ai09 | Model Behaviour & Prefix Caching | 4 | math/chart + data-structure-op | M | 2. Sampling: Q8 answered (prefix cache under 4.  |
| ai10 | The Agent Loop from Scratch | 4 | system-flow/sequence | M | 1. Mental Model |
| ai31 | Pretraining Data and Scaling Laws | 4 | math/chart | M | 6. Compute-Optimal Allocation |
| be07 | Leveling: Mid-Level vs Senior in the Behaviora | 4 | annotation build with a level needle | M | ## 3. The Same Story at Two Levels |
| be10 | Writing Engineering Strategy and Design Docs | 4 | convergence (five docs merge to one stra | M | ### 6.2 Five docs to one strategy |
| be11 | Operating at Staff: Quality, Alignment and Pre | 4 | structured answer built step by step (SC | M | ### 5.3 The structured document |
| ds09 | Linked List Surgery | 4 | data-structure-op | M | `### Reverse Nodes in k-Group` |
| ds10 | Trees & DFS Return-Value Design | 4 | algorithm-trace | M | `## 3. The three DFS shapes` |
| ds13 | Backtracking | 4 | algorithm-trace | M | `## 5. Duplicates — sort, then skip siblings` |
| ds15 | Dynamic Programming II: 2D & Sequences | 4 | algorithm-trace | M | `## 5. Knapsack — and the loop order that decide |
| ds27 | Matrix and Grid Problems | 4 | algorithm-trace | M | `## 4. Rotate, Transpose and Spiral` |
| sy03 | Postgres II: MVCC & Locking | 4 | data-structure-op | M | 2. MVCC Mechanics |
| sy04 | Postgres III: Planner & Pooling | 4 | algorithm-trace | M | 2. The Three Join Algorithms |
| sy05 | NoSQL, LSM Trees & Cassandra | 4 | data-structure-op | M | 2. LSM Trees from Scratch |
| sy07 | Replication & Sharding | 4 | system-flow/sequence | M | 3. Replication Lag and the Read Anomalies |
| sy08 | CAP Theorem to PACELC | 4 | system-flow/sequence | M | 6. Detecting Concurrency: Clocks and Vectors |
| sy10 | Idempotency, Outbox & Sagas | 4 | system-flow/sequence | M | 4. The Outbox Pattern |
| sy14 | Kubernetes I: Control Plane | 4 | system-flow/sequence | M | 1. Kubernetes Is a Control Loop |
| sy15 | Kubernetes II: Networking & Rollouts | 4 | system-flow/sequence | M | 6. Rollouts and Graceful Shutdown |
| sy18 | Resilience: Rate Limiting & Breakers | 4 | algorithm-trace | M | 5. Rate Limiting (and 3. Circuit Breakers) |
| sy22 | Case Study: Distributed Rate Limiter | 4 | system-flow/sequence | M | 5. The Core Problem: Coordination |
| sy25 | Case Study: Video Streaming | 4 | system-flow/sequence | M | 5. The Transcoding Pipeline |
| sy27 | Case Study: Ad-Click Aggregator | 4 | system-flow/sequence | M | 5. The Hard Parts |
| sy37 | Case Study: Search (Elasticsearch) | 4 | system-flow/sequence | M | 6. Deep Dive 2: Scatter-Gather and the Local-Sta |
| sy44 | Stock Exchange & Matching Engine | 4 | data structure op + system flow | M | ## 5. Deep Dive 1: The Book and the Matching Loo |
| sy52 | Scaling Patterns II: Blobs, Tasks, Real-Time | 4 | system flow | M | ## 3. Large Blobs (subsection "Deep dive 2: the  |
| sy54 | Web Crawler | 4 | system flow | M | ## 6. Deep Dive 2: The Polite, Prioritising Fron |
| sy55 | File Sync and Storage | 4 | data structure op + system flow | M | ## 5. Deep Dive 1: Chunking and Delta |
| sy61 | Video Conferencing (WebRTC) | 4 | system flow + comparison/chart | M | ## 5. Three Topologies |
| sy65 | Live Streaming with Live Comments | 4 | system flow | M | ## 6. Deep Dive 2: The Herd at a New Segment |
| sy67 | Content Delivery Network | 4 | system flow | M | ## 7. Deep Dive 3: Protecting the Origin |
| sy71 | Fitness Activity Tracking | 4 | algorithm trace | M | ## 7. Deep Dive 3: Segment Matching (and ## 6 Do |
| sy77 | DNS at Scale | 4 | system flow | M | ## 6. Deep Dive 1: The Stampede on Expiry |
| sy57 | Maps Routing and ETA | 4 | algorithm trace | L | ## 5. Deep Dive 1: Searching a Graph, and Why th |

Effort guide: S under half a day, M about one to one and a half days, L about three days (rough, for the animation only, excluding the video script and render). Wave 1 plus the kit is about two weeks of work.

## Quality rules for every animation

- The scene is a pure function of time: no `Date.now`, no `Math.random` (a test already enforces this).
- Numbers come from the lesson. Where the lesson has a Python check, assert the animation's numbers against it (as done for ai28's final losses 2.49e-7, 1.14e-29, 1.12e-4).
- Paused by default with a good poster frame, keyboard-operable controls, a text caption that carries the same message (the player does this); no autoplay.
- Check phone width: the 16:9 scene is small at 375 px. For the top lessons add a 9:16 layout; everyone gets full screen.
- Look at snapshot stills before rendering. A 30 s render takes about 16 minutes, so iterate on stills and render once.
- No personal data from the Behavioral lessons in any video.

## Video pass (separate, later)

The owner has their own skills for hooks and scripts. Each composition would get a `script.md` (hook, narration, call to action) written with those skills, then captions and a voice or music bed, then two renders. Machine time is the constraint: about 16 minutes per 30 s render, so 68 videos at two formats is roughly 36 hours of rendering. Options: render only wave 1 and 2 first, use `--quality draft` for review, or use HyperFrames' parallel workers or cloud rendering.

## Not worth animating

36 lessons scored 0 to 2 (mostly advice, rubrics, quiz-style or already well served), including `be01`, `be02`, `be03`, `be04`, `be06`, `be12`, `be13`, `sy20`, `sy32`, `sy41`, `sy47`, `sy50`, `ds00`, `ds18`, `ai05`, `ai08`, `ai15`, `ai17`, `ai18`, `ai19`. `ai27` is a stub: expand the text first. `ai00` and `ds00` have no guide.

## Decisions needed from the owner

- Approve the wave 1 pilot list and the rule that `ds28` is built first and reviewed before the rest.
- Where a lesson already has interactive widgets, do we still add an animation (as the explainer/video), or skip those lessons?
- Approve removing the "Visual (planned)" notes from live lesson text (they would stay in the review files and `docs/curriculum/visual-briefs.md`).
- Video scripts: which of your skills, and what input they need (lesson id, storyboard, duration).

## Files

- Per-track tables: `docs/curriculum/visual-review/{dsa,system-design-a,system-design-b,ai-engineering,behavioral}.md`
- Template composition: `video/lessons/gradient-descent/`; site player: `public/lesson-visuals.js`; sync: `tools/content/sync-visuals.js`
