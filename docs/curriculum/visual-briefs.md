# Visual briefs

> Superseded by `docs/curriculum/animation-plan.md` and the per-lesson tables in `docs/curriculum/visual-review/`. Kept for the original wording.
One-line descriptions of the figure or video each lesson should get. They are currently notes inside the lesson text ("Visual (planned): ..."). Use them as scene briefs for the video work.

- **ds20** Segment Trees & Fenwick Trees (BIT): a segment tree over 8 leaves with a query `[2, 6]` highlighting the 4 nodes it decomposes into, and a Fenwick tree with the slots visited by `prefix(6)` and `add(2)`.
- **ds23** String Algorithms: KMP, Rabin-Karp & Rolling Hash: the pattern drawn twice, with arrows showing the fall-back from a mismatch to the border given by `pi[k-1]`.
- **ds24** Cyclic Sort & In-Place State Encodings: the array as boxes with arrows from each value to its home slot, animating a swap chain.
- **ds25** Topological Sort & DAG Dependency Resolution: a small DAG with in-degree numbers on each node, and nodes disappearing as they are peeled.
- **ai23** High-Throughput LLM Serving: vLLM & PagedAttention: two sequences' logical blocks pointing through block tables to scattered physical blocks, with a shared prompt block showing reference count 2.
- **sy39** Case Study: Real-Time Gaming Leaderboard at 10M QPS: a game server writing to a durable score log and to the sorted set, with read replicas serving rank and a cache serving the top 100.
- **sy37** Case Study: Distributed Search Engine (Elasticsearch at Scale): a coordinator node fanning a query out to 15 shard copies and merging 15 small top-10 lists into one.
- **sy38** Case Study: Real-Time Collaborative Whiteboard & Docs (Google Docs / Figma): clients connected over WebSockets to a per-document session server, which appends to an operation log and periodically writes a snapshot.
- **sy40** Distributed Transactions, Spanner TrueTime & Multi-Region DR: a timeline of one transaction: commit request arrives, s = TT.now().latest, Paxos replication and commit wait overlapping, TT.after(s) becomes true, locks released.
- **sy43** Proximity Service & Location-Based Systems (Google Maps / Uber): a search circle over a grid of geohash cells, the covering cells shaded, candidates inside the cells and the true matches inside the circle.
- **sy41** Machine Coding: Parking Lot, Splitwise & In-Memory DB: the three designs side by side, each showing the core class, its strategy objects and the single lock.
- **sy42** Flash Sale & High-Concurrency Ticket Reservation (Ticketmaster): fans to a waiting room at the edge, a steady stream admitted into the protected zone, the reservation service writing holds to the seat table, payment, then confirm.
- **sy44** Ultra-Low Latency Stock Exchange & Order Matching Engine: gateways and risk checks feeding a sequencer; the sequenced log going to the journal, a replica and the matching engine in parallel; trades and book updates flowing out to clearing and market data.
- **be08** India Tech CTC Breakdown & Equity Playbook: two stacked bars per offer per year, split into guaranteed, variable and equity, with equity shaded by liquidity, showing the year-five drop when only the initial grant is counted.
- **sy54** Case Study: Web Crawler: the crawl loop as a ring: frontier, fetcher, content-seen, link extractor, URL filter, duplicate-URL eliminator, back to the frontier, with the partition router on the extractor-to-eliminator edge.
- **sy55** Case Study: File Sync and Storage (Dropbox / Google Drive): two devices and a server; a blocklist commit returning "need blocks", the block upload, the second commit, and the other device's long-poll waking to read the new journal row.
- **sy56** Case Study: Top-K and Trending (YouTube top videos, hashtags): events into a partitioned log; per-partition aggregators filling one-minute buckets; a merger combining the last 60 buckets into the top-K list that the API serves from a cache.
- **be09** What Staff Engineers Do: Scope and Archetypes: a four-column strip, one column per archetype, showing the scope each covers (one team, one domain, one problem, one organisation) against the organisation size at which it tends to appear.
 
 Larson also reports that the archetypes appear at different organisation sizes. Tech Leads exist almost everywhere, and he says an organisation needs roughly one per eight engineers. Architects tend to appear as organisations grow large or carry heavy technical debt. Solvers are common where individuals rather than teams are the unit of planning. Right Hands appear only in organisations of many hundreds or thousands of engineers. Treat these as his observations from his interviews, not as measurements.
 
 > **Why this helps in an interview.** "Tell me about your Staff-level impact" is easy to answer badly by describing a big project. It is easier to answer well once you know which shape you are. A Solver story ends with the problem contained and handed over. A Tech Lead story ends with a team that decides better without you. Mixing the endings makes you sound unsure which job you did.
 
 ---
 
 ## 3. What Staff Engineers Do All Week
 
 Larson's overview names a small shared foundation under all four archetypes. This section reads each item as an interview signal.
 
 | Activity | What it looks like | What a story about it must contain |
 |---|---|---|
 | **Setting and editing technical direction** | Helping a group agree where they are trying to get, and a rough path there. It is acceptable that they never fully arrive | The vague shared "we want it better" that you turned into a stated target; who disagreed; what you gave up |
 | **Mentorship and sponsorship** | A moderate amount of advice, and considerably more of putting your weight behind other people's growth | A named change in someone's scope or visibility you caused, not "I answered questions" |
 | **Injecting engineering context into decisions** | Being pulled into a time-sensitive room (a reorganisation, a roadmap call, a hiring loop for a rare role) and supplying what would otherwise be missing | A decision that changed because of context only you had, and your care to represent engineering, not only your team |
 | **Exploration** | Being one of a few trusted people given an ambiguous, important problem and a few months | What you tried, what you ruled out, what you reported, and how you handled the real possibility of failure |
 | **Being glue** | The needed but often invisible work that keeps the team shipping (see Tanya Reilly's talk in Sources) | The cost of the work if it had not been done, stated in outcomes. Lesson 12 covers how to frame it |
 
 On writing code: Larson's interview answers, taken together, say most Staff engineers write some, a few write none, none write as much as before, and an occasional all-coding week is normal while frequent ones can signal comfortable rather than important work. One interviewee he quotes gives a reason to keep some hands-on work: it keeps strategy and other large decisions informed by what the rest of the team experiences. Have a one-sentence answer ready for "do you still code?" that names what you wrote recently and why (Lesson 03 already drills the manager version of this question).
 
 **Slow feedback is part of the job.** Larson notes that the timeframes lengthen from days to weeks, months and years, and that ending some days feeling you accomplished nothing is normal. In a story, this shows up as a measure with a long horizon. If every result in your story landed within a sprint, the interviewer may reasonably conclude your scope was a sprint.
 
 ---
 
 ## 4. Reading a Real Ladder: IC4 to IC5
 
 The Dropbox Engineering Career Framework is public, so we can compare two of its levels directly. This is Dropbox only; do not map the numbers to another company.
 
 | Dimension | IC4 Software Engineer (nearest to Senior) | IC5 Staff Software Engineer |
 |---|---|---|
 | **Scope** | Owns the team's half-year and yearly goals; defines technical solutions and processes that level up the team | Delivers multi-year, multi-team product or platform goals; defines both the what and the how of open-ended work |
 | **Collaborative reach** | A strong team leader whose impact is beginning to extend outside the team | Increasingly influences other teams' roadmaps; favours the wider engineering organisation over a locally best result |
 | **Decision making** | Makes independent technical decisions under open-ended requirements and tough prioritisation | Leads decisions in critical situations even when unpopular, seeking diverse views and then disagreeing and committing when needed, rather than waiting for consensus |
 | **Strategy** | Plays a key role in medium-to-long-term strategy for business-impacting projects | Defines a long-term strategy for the team that accounts for company priorities, customer needs and technical limits |
 | **Talent** | Levels up less-experienced teammates; gives quality feedback on teammates' designs | Coaches teammates toward the next level, spreads knowledge through talks and writing, takes part in hiring for senior candidates |
 | **Craft** | Designs coherent multi-component systems and rolls out features reliably, with monitoring in place | Reduces complex designs to simple foundations; reviews cross-team designs; owns the health of a system so it does not depend on the maintainers having the author's expertise |
 
 *Source: Dropbox Engineering Career Framework, IC5 Staff Software Engineer page and the Archetypes Behaviors and Clarifications and Myths pages, read 2026-11-26. The IC4 column is from the IC4 Software Engineer page, also read 2026-11-26. Paraphrased, not quoted.*
 
 Two details in that framework are worth carrying into an interview.
 
 1. **It treats "reaching Staff" as sustained impact, not a project.** Its promotion principles say promotions recognise demonstrated, sustained impact at the next level, that there is no checkbox set that guarantees one, and that it does not promote on hope. If your best story is one big week, it is a weak Staff story.
 2. **It says you need not match every behaviour.** The framework states it is not a checklist and that individuals take on different personas. That is permission to be deep in one shape instead of thin across all, which is how to present yourself.
 
 ---
 
 ## 5. Choosing What to Work On
 
 If the job is choosing problems, then what you decline is part of your story. Larson's "work on what matters" guide gives a vocabulary that works in an interview as well as in a week. "Snacking" is a term he takes from Hunter Walk; "preening" and "chasing ghosts" are his own.
 
 | Trap | What it is | How to recognise it in your own stories |
 |---|---|---|
 | **Snacking** | Easy, low-impact work that feels productive | The story has many finished items and no hard one |
 | **Preening** | Low-impact work that happens to be visible | The result was praised in a meeting but nothing downstream changed |
 | **Chasing ghosts** | Importing the last company's problems into this one | You pushed a strategy that, in hindsight, solved a problem you had before you joined |
 
 His positive list, restated as questions to ask of a candidate story:
 
 - Was there an existential risk, and did you engage with it? (If something dire is happening, that is where to be.)
 - Was there room and attention? Larson advises being sceptical of piling onto leadership's top priority, where many people already work; the better places matter to the company but still have room to do the work.
 - Did you invest in growing people (onboarding, mentoring, coaching), which he calls both underinvested and highly leveraged?
 - Did you make a small edit that unblocked a project, or help finish one that could not close itself?
 - Did you do something that would not have happened without you?
 
 The last one is the best Staff-story question. "What would not have happened if I had not been here?" has an answer for Staff work and often has none for busy senior work.
 
 ---
 
 ## 6. Worked Examples (all illustrative)
 
 These are invented. They show how the same facts read differently under different archetypes, and what a missing piece sounds like.
 
 ### 6.1 Lifting a team-lead story to Staff altitude
 
 If you wrote your Lesson 02 inventory, one of your stories is probably a hands-on lead who became the bottleneck on every decision, then split decisions into "mine" and "the owner's" and made code review a teaching surface (Lesson 02, Story 3). That is a good Tech Lead story: it has a real failure and a result inside the team. By this lesson's own tests it is still a team-scope story, because nothing in it reaches another team, nobody loses, and the result lands within the team's own horizon. The lift is not a new project; it is finding the part of the true story that already reaches further and telling that part. The example below is **illustrative**: invented facts showing what the lifted version contains. If your true facts do not reach this far, keep the Senior-scope version and do not stretch it.
 
 *Illustrative scenario: three teams that share one service interface; you lead one of them.*
 
 **Team scope (what the interview already knows).** "Cross-service changes waited on me for review, so I split which decisions were mine and which were the owner's, and the team stopped waiting."
 
 **Lifted.** "The same wait showed up on the two neighbouring teams, because all three of us changed one shared interface and none of us owned it. I proposed that the three teams rotate an interface owner and that the owner, not a central reviewer, decide breaking changes, with a written compatibility rule. The lead of one neighbouring team wanted a single central reviewer instead; I lost that argument, so I offered to run the rotation as a pilot for one quarter and agreed that we would switch if the pilot failed on the measure we had agreed beforehand, the time a change waits for a decision. It held for the first quarter, so we kept it. I kept tracking it for the next three quarters through two reorganisations, and the rotation survived because the rule was written down and the owner list lived in the repository. What I would change: I should have asked the neighbour's lead for their failure case before the pilot, not after."
 
 Check it against the lesson's own tests. It reaches two teams you did not manage. It has a decision and a named loser, and a written way to be proved wrong. The measure has a horizon longer than one release. It says what lasted without you, and has an unprompted mistake. (Use a real number from your own work if one exists; if you did not measure it, say so.)
 
 ### 6.2 A Solver story
 
 *Illustrative scenario: a nightly job that occasionally corrupts a downstream report.*
 
 The skeleton: leadership flagged it as a risk to a launch; no team could reproduce it; you were given a few weeks and no new staff. You describe the hypotheses you ruled out in order, the experiment that separated two of them, the fix, and the check that proved it. Then the part that separates a Staff Solver from a clever debugger: you wrote up the failure mode and handed the area to the owning team with a test and an alert, so it did not become theirs to rediscover. Larson notes the risk of leaving the teams that maintain a "solved" problem annoyed; naming the handover shows you saw it.
 
 ### 6.3 What a missing piece sounds like
 
 | The interviewer hears | The likely gap | The fix, if the fact is true |
 |---|---|---|
 | "…and then the team adopted it." | You do not say how | One sentence on who objected and what you changed to win them over |
 | A large project, no decision | Scope without judgement | Name the choice between two real options and why you picked one |
 | "I was the only one who could do it." | A Solver story with no handover | Add what you did so someone else can maintain it |
 | Every result lands within one release | Senior altitude | Add the longer-horizon measure, even if it is still maturing |
 
 ---
 
 ## 7. Pitfalls
 
 1. **"Staff is Senior with a bigger project."** The job changes: direction and people, not only throughput.
 2. **Claiming an archetype you did not live.** A Right Hand story needs borrowed authority from a senior leader; claiming one from a team-level job will not survive a follow-up.
 3. **A hero story.** Larson argues you are more likely to change a company's trajectory by growing the people around you than by personal heroics. A story where everything depended on you reads as a risk, not a strength.
 4. **Treating mentorship as a ladder checkbox.** Larson says this wastes one of the most valuable activities at the level. Describe a person who changed, not a meeting held.
 5. **No loser in the story.** Someone's preferred option was not chosen. Say who, and how you left that relationship.
 6. **Local optimisation.** A story that benefits your team at the organisation's cost is exactly what the Dropbox IC5 expectation warns against.
 7. **Vision with no specifics.** "I aligned stakeholders around a strategy" gives the interviewer nothing to challenge, which makes it sound hollow. Lesson 10 shows what specific looks like.
 8. **Inventing a number.** If you did not measure it, say what you would measure. An invented figure fails the first follow-up.
 
 ---
 
 ## Drills
 
 1. In two sentences, explain why "a Staff engineer is a faster Senior engineer" is a misleading description. Name two things that move from the centre of the week to the edge.
 2. Name Larson's four archetypes and give the typical ending of a good story for each.
 3. Why does the Dropbox framework say its archetype tables are not a checklist, and how should that change the way you present yourself?
 4. Rewrite this at Staff altitude, keeping the facts invented but plausible and labelled as illustrative: "I was tech lead for the search migration and we finished on time." Your rewrite must name a team beyond your own, a loser, and a measure with a horizon longer than one release.
 5. What is the difference between snacking and preening? Give one example of each from your own week.
 6. Name the five shared activities in §3. Pick the one you have least evidence for and say what story you would need to find.
 7. An interviewer says: "Your result all landed in one quarter." What does the interviewer suspect about your scope, and what could you add if it is true?
 8. Larson notes that Solvers often leave teams maintaining a "solved" problem. What two artefacts would you hand over so the problem does not return?
 
 ---
 
 ## Homework
 
 **Part A.** Write one sentence for each archetype describing what a typical week would contain. Mark the one that fits your best story. Mark a second if you are a real blend, and say which parts of each.
 
 **Part B.** Take your highest-scoring story from Lesson 07's calibration. Add the three Staff signals this lesson stresses: the decision and its loser, the thing that would not have happened without you, and a measure with a horizon longer than one release. If you cannot add one honestly, write down what is missing rather than inventing it.
 
 **Part C.** List your last six months of work in one column. Next to each item mark S (snack), P (preen), or M (mattered). Find the largest M item and write it as a two-minute story following the "weak to better" example in §6.1. Time it aloud.
 
 **Part D.** Write your "do you still code?" answer in two sentences: what you wrote recently, and why you do or do not keep some hands-on work.
 
 ---
 
 ## Sources
 
 All pages below were read in full or in the stated part on 2026-11-26. Statements about what an organisation's internal rubric says are limited to the public Dropbox framework.
 
 - Will Larson, *Staff Engineer* guides, staffeng.com/guides: "Staff archetypes", "What do Staff engineers actually do?", "Work on what matters", read in full. Used for: the four archetypes and where they tend to appear; the shared foundation of activities; the observations about writing code and slow feedback; snacking (Larson credits the word to Hunter Walk), preening and chasing ghosts (both Larson's). The interview-derived statements (one Tech Lead per eight engineers, the stages at which archetypes appear) are Larson's reports from his own interviews, not measured data.
 - Dropbox Engineering Career Framework, dropbox.github.io/dbx-career-framework: IC5 Staff Software Engineer page, "What is Impact?", "Archetypes Behaviors", "Clarifications and Myths", and "Promotion Principles", read in full; the IC4 Software Engineer page was read as well. No page shows a date. The Staff expectations paraphrased in §4 come from these pages.
 - Tanya Reilly, "Being Glue" (talk text), noidea.dog/glue, read in part (the opening abstract and the first half of the story). Used only to define glue work.
 
 **Not consulted** (named so you do not assume they were): Larson's guides on interviewing for Staff-plus roles, ladders from other companies, and the full text of *The Staff Engineer's Path* and *Staff Engineer*. The staffeng.com stories pages were not read; only the guides.
 
 *Last reviewed: 2026-11-26. This lesson states no compensation figures.*
- **be10** Writing Engineering Strategy and Design Docs: a three-rung ladder with five boxes under each rung, showing five design docs feeding one strategy and five strategies feeding one vision, with the audience and length beside each rung.
 
 The audience of a strategy is mostly future authors. That is why its success is quiet, a point §6 returns to.
 
 ---
 
 ## 2. Recognise What to Write
 
 | If the situation is... | Reach for | Why |
 |---|---|---|
 | The approach is unclear, contentious or costly to change, and several people must agree | A design doc | Cheapest moment to find a flaw is before code exists |
 | The same debate has happened three or four times in different reviews | A strategy | You are paying the discussion cost repeatedly |
 | Two of your strategies pull against each other, and the future is hazy | A vision | It reconciles them over a longer horizon |
 | The solution is obvious and nobody would disagree | Nothing; write the code | A doc that only says how it will be implemented is an implementation manual |
 | A small change inside an agreed design | A mini doc of one to three pages, or a comment in the existing doc | Same steps, tighter scope |
 
 Larson's rules of thumb for requiring a design doc: the work will be built on by many later projects, it meaningfully affects users, or it will take more than a month of engineering time. The Google article's test is different and sharper: write one when the solution is ambiguous, whether from problem complexity or solution complexity. Use whichever test fits; both agree that when the solution is not ambiguous, the doc is overhead.
 
 ---
 
 ## 3. The Design Doc: Anatomy and What Each Part Is For
 
 The Google article says design docs are informal and rule number one is to write them in whatever form suits the project, then describes a structure that has proved useful. The sections below follow it, with what each section is really testing.
 
 | Section | What goes in it | What a reviewer checks | Common failure |
 |---|---|---|---|
 | **Context and scope** | Objective background facts, briefly; link detail rather than paste it | Can a new reader get oriented without asking you? | A requirements dump, or opinions disguised as background |
 | **Goals and non-goals** | What the system must do, and things that could reasonably have been goals but are chosen not to be | Is each non-goal a real option you declined, not a negated goal? | "The system shouldn't crash" listed as a non-goal |
 | **The actual design** | An overview first, then detail, focused on the trade-offs | Could a competent engineer disagree with a statement here? | A description of what will be built with no reasons |
 | **APIs and data storage** | The parts relevant to the design and its trade-offs | Is it the interface, not a pasted schema? | Copying full interface or schema definitions that go stale |
 | **Alternatives considered** | Designs that would have reasonably met the goals, and the trade-off that lost each | Would a reader who thought of option B find it answered? | A straw man, or no section |
 | **Cross-cutting concerns** | Security, privacy, observability, and whatever your team standardises | Was each considered, even if the answer is "no impact"? | Left to the end, then forgotten |
 
 Two sections carry most of the value.
 
 **Non-goals.** A non-goal is something that could plausibly be a goal and is explicitly not. The Google article's example is full transactional guarantees for a database: you would certainly want to know whether that is in or out. A non-goal protects the doc from scope creep and tells reviewers what not to argue about.
 
 **Alternatives considered.** The Google article calls this one of the most important sections, even though it is fine to be brief about the losers. It shows why the chosen design is best given the goals and answers the question the reader is already forming.
 
 **Length and code.** Design docs should rarely hold code or pseudo-code except to describe a novel algorithm; link a prototype instead. Brevity matters because busy people have to finish reading.
 
 ---
 
 ## 4. Lifecycle: Where Docs Go Wrong in Practice
 
 The Google article names four phases: creation and rapid iteration, review, implementation and iteration, and maintenance and learning. Each has a failure that Staff-level stories can expose.
 
 1. **Creation.** Larson's advice is to start from the problem, because a clear problem statement makes solutions more obvious; keep the template minimal, because overloaded templates discourage people from writing at all; and gather perspectives widely but write alone, since most people write better than they edit as a group.
 2. **Review.** The Google article notes reviews add value and also risk becoming overhead. Its stated main value is catching issues while changes are still cheap, and ensuring cross-cutting concerns are covered. It suggests getting the crucial feedback directly rather than blocking on a wider review.
 3. **Implementation.** Plans collide with reality. If the system has not shipped, update the doc; if you add amendments elsewhere, link them from the original so a future maintainer can follow the trail.
 4. **Maintenance and learning.** Both sources suggest re-reading your own design after the system exists and studying where it deviated from the plan. Keep a short deviation ledger: what changed, what you believed then, what you know now.
 
 Larson adds one more rule: prefer good over perfect. Do not hold a colleague's design to the standard of your best one; push it to good.
 
 > **Interview angle.** "The review changed my recommendation" (Lesson 07) is a senior signal. A Staff-level addition is: "I kept a ledger of where the build departed from the doc, and it changed how I write the next one." That shows you treat your own judgement as something to calibrate.
 
 ---
 
 ## 5. From Design Docs to Strategy
 
 When your organisation has five design docs, read them together. Look for the decision that came up repeatedly, especially the ones that were hard to agree on. Rather than restarting that argument in each review, record how you decided and why.
 
 Larson's definition borrows from *Good Strategy, Bad Strategy*: a strategy is a diagnosis plus guiding policies, and the "coherent action" part lives in the design docs. His practical rules:
 
 | Rule | What it means | A check you can apply |
 |---|---|---|
 | **Start where you are** | Waiting for missing information does not work; write what you have and fix it | Is there a draft yet? |
 | **Write the specifics** | Write until you start to generalise, then stop; if you cannot be specific, write more design docs first | Could two engineers interpret this sentence differently? |
 | **Be opinionated** | A strategy with no opinion gives no help deciding | Does it rule something out? |
 | **Show your work** | State the rationale, so others can change the policy when the context changes | Would the policy still be understandable in two years? |
 
 The first test of a strategy sentence is whether it tells someone what to do on Monday. "We value reliability" is not a strategy. "A service that holds data other services read must declare an owner and a rollback path before it takes production traffic, because the last three incidents each involved an unowned data store" is.
 
 **Strategies can be small.** Larson says some of the best strategies feel too obvious to write, such as when to write a design doc or which database fits which use case, and that casual strategies are fine because you can deprecate one that goes unused.
 
 **Vision.** Five strategies extrapolated over two to three years become a vision. Larson's focus points: two to three years out, grounded in your business and users, optimistic rather than audacious, concrete and specific (details illustrative rather than binding), and one to two pages. Do not judge a vision by the initial excitement; his proposed test is to compare a design doc from two years ago to one from last week and see whether the quality improved.
 
 ---
 
 ## 6. Worked Examples (all illustrative)
 
 ### 6.1 A mini design doc, annotated
 
 *Illustrative scenario: a team that sends email and push notifications wants retries for failed sends.*
 
 > **Context and scope.** Sends can fail transiently. Today a failed send is dropped after one attempt. Out of scope: rewriting the provider integration.
 > **Goals.** Redeliver sends that fail for transient reasons. Avoid sending the same message twice from the user's point of view.
 > **Non-goals.** Guaranteeing delivery for permanently invalid addresses. Ordering across different message types. (Both could reasonably be goals; we decline them.)
 > **Design.** A retry queue keyed by message id; an attempt counter; exponential delays with a ceiling; a bounded number of attempts; a dead-letter store for exhausted sends that an operator can inspect.
 > **Alternatives considered.** (A) Retry inline in the request path: simplest, but it holds user-facing requests open and multiplies load during provider outages. (B) Let the provider's own retry handle it: removes our code, but we lose control of attempt limits and cannot tell users the status. We chose the queue because the goals require visibility and bounded behaviour.
 > **Cross-cutting.** Privacy: the queue stores message ids, not message bodies. Observability: attempt counts and dead-letter depth are metrics with an alert on growth.
 
 What this extract does that a weak doc does not: the non-goals are real options declined; alternatives are specific and each loses on a named trade-off; the design has a reason attached to each choice; cross-cutting concerns have an answer.
 
 ### 6.2 Five docs to one strategy
 
 *Illustrative scenario: five docs in a year each argued about whether a particular store may be the system of record.*
 
 | Doc | The recurring argument | How it was settled that time |
 |---|---|---|
 | Notifications retry | Can a queue be the only copy of unsent work? | Yes, with a dead-letter store and replay |
 | Profile cache | Can a cache be the only copy of anything? | No |
 | Search index | Can an index be the only copy? | No; rebuildable from the primary |
 | Audit log | Can a log be the primary record for compliance? | Yes, append-only with retention rules |
 | Session store | Is losing a few seconds of state acceptable? | Yes |
 
 A strategy extracted from the pattern might read:
 
 > **Diagnosis.** We keep re-arguing which stores may hold the only copy of data, because we lack a rule.
 > **Guiding policy.** A store may be the only copy of data if an owner is named and either (a) it is append-only or transactional and has a documented recovery path, or (b) losing the data is an accepted outcome, written down with its limit (for example, a few seconds of session state). Caches and indexes must be rebuildable from another source and are never accepted as the record. Anything else needs a short doc.
 > **Why.** In four of the five reviews the deciding question was recovery, not speed; in the fifth (sessions) it was whether loss was acceptable. Route (a) covers the queue and the audit log, route (b) covers sessions, and the cache and index rows fall under the rebuildable rule, so the same text decides all five. Writing the rule once saves one meeting per future design.
 
 It is opinionated (it rules things out), specific (a named owner plus two routes) and shows its work (the pattern in the docs). Apply it back to all five precedents before you publish it: if one approved decision would be rejected by your own rule, either the rule or that precedent is wrong, and finding out is the point of writing the rule. With that check passing, the §5 test (could two engineers read it differently?) holds. What it deliberately does not do: pick a database product. Strategy guides the trade-off, and the design docs choose.
 
 ### 6.3 Rewriting a generic strategy into a real one
 
 | Generic (illustrative) | What is wrong | Rewritten |
 |---|---|---|
 | "We will build scalable, resilient services." | Nobody can disagree, so nobody can decide | "New services must declare a load limit and a shed behaviour in their design doc; services without both do not go to production." |
 | "Teams should use the right tool for the job." | Delegates the question the strategy exists to answer | "Default to the two approved data stores; a third needs a doc that names the capability the first two lack." |
 | "We will modernise the platform." | No diagnosis, no policy | "Diagnosis: builds take longer than the team can iterate on. Policy: reduce build time before adding features to the platform; measure median build time monthly." |
 
 ---
 
 ## 7. Pitfalls
 
 1. **A strategy from a blank page.** Without real design docs behind it, it will be generic. Wait, or write the docs.
 2. **A policy without a reason.** Without context it becomes incomprehensible, and cannot be adapted when the context shifts.
 3. **Non-goals that are negated goals.** "Do not crash" is a requirement, not a non-goal.
 4. **No alternatives section, or a straw man.** The reader is already thinking of option B.
 5. **Pasting schemas and interfaces.** They go stale; describe what the design depends on.
 6. **An overloaded template.** If the template discourages the doc, the doc will not be written.
 7. **Perfect over good.** Particularly when reviewing a colleague: push to good, not to your best.
 8. **Measuring a vision by applause.** The audience is small and the response is usually muted; measure by the quality of later documents.
 9. **A design doc for an obvious change.** Write the code.
 10. **Never going back.** Not re-reading your doc after the system exists throws away the main learning.
 
 ---
 
 ## Drills
 
 1. In one sentence each, distinguish a design doc, a strategy and a vision, and say which is written first.
 2. What is a non-goal? Give an example from a system you know that is a real non-goal, and one that is only a negated goal.
 3. Why does the Google article treat "Alternatives considered" as one of the most important sections even though losing options may be treated briefly?
 4. When should you not write a design doc? Give the signal that a doc has become an implementation manual.
 5. State Larson's "five and five" recipe. What problem does basing a strategy on real design docs solve?
 6. Rewrite this as a specific strategy sentence, keeping the facts illustrative: "We should be careful with data migrations."
 7. Why does Larson suggest gathering input widely but writing alone? What is the risk of editing a group draft?
 8. How would you measure whether a vision is good, given that the initial reaction is usually muted?
 
 ---
 
 ## Homework
 
 **Part A.** Write a mini design doc of one to two pages for a real change you made or could make. Sections: context, goals, non-goals (at least two real ones), design, alternatives (at least two, each with a named losing trade-off), cross-cutting concerns. Have one colleague read only the non-goals and alternatives and say what they would argue about.
 
 **Part B.** Find three design docs, yours or your team's, and list the decisions that came up in more than one. If any repeated, draft a diagnosis, a guiding policy and a why. If none repeated, write what would have to be true for one to.
 
 **Part C.** Take a strategy-sounding line from your company's materials and rewrite it so two engineers cannot interpret it differently. If you cannot, note which specifics are missing and which documents would supply them.
 
 **Part D.** Start a deviation ledger for one finished project: the three biggest differences between the doc and the build, what you believed then, what you know now. Use one of them as the "what I would change" sentence in a Lesson 02 story.
 
 ---
 
 ## Sources
 
 All read on 2026-11-26.
 
 - Will Larson, "Writing engineering strategy", staffeng.com/guides/engineering-strategy, read in full. Used for: the five-docs-to-strategy-to-vision recipe, when to write strategy, the advice on writing design docs and strategies, and the vision focus points. The recipe and rules are his recommendations, not measured results.
 - Malte Ubl, "Design Docs at Google", industrialempathy.com/posts/design-docs-at-google, published 6 July 2020 as shown on the page, read in full. Used for: the anatomy, goals and non-goals, alternatives considered, cross-cutting concerns, the ten-to-twenty page guideline and mini docs, when not to write one, and the lifecycle phases. It describes Google practice as of 2020; this lesson draws no claim about current Google practice.
 **Not consulted:** *Good Strategy, Bad Strategy* (cited by Larson; I rely only on his description of its diagnosis and guiding-policy parts), the other design doc references Larson links (the Markdown and Git approach, and the remote-culture article), and the two example strategies he links. Examples of real strategies were not read.
 
 *Last reviewed: 2026-11-26. This lesson states no compensation figures.*
- **be11** Operating at Staff: Quality, Alignment and Presenting to Executives: a staircase of seven steps from hot spots up to a quality program, with a marker showing that real organisations step up and down rather than climb once.
- **be12** Career Growth: Promotion Packets, Sponsors and Visibility: a timeline of the packet loop, from first one-hour draft through peer edit, manager edit and periodic review, with a marker where a manager change resets progress unless the packet is reviewed with the new manager.
 
 His sequence, in short: decide why you want this (many people choose not to; you need a reason or you may land in a job you dislike); temper expectations, because promotions at this level are built over quarters and years; bring your manager in and say that Staff is your goal; write a first version in an hour; reread it two days later; share it with trusted peers, preferably already Staff-plus; share it with your manager and ask specifically for gaps; then review it periodically with your manager, especially after a manager change, which otherwise tends to reset progress.
 
 ### 3.3 A packet entry, illustrative
 
 *Illustrative scenario: an engineer who led a reliability effort across three teams. The bracketed items are placeholders you fill from your own evidence; never fill them with a guess.*
 
 > **Project.** Cut paging noise for the three teams that share the ingestion pipeline. Goal set with the teams' managers: [target metric, agreed before work began].
 > **What I did.** Wrote the diagnosis and the rule for what may page ([link to doc]); ran the migration plan; moved the alerts of two teams myself and coached the third.
 > **Result.** [measured change in pages per shift, with the date range]. [One sentence on what is still not fixed.]
 > **Why complex.** Three owners with different priorities; the metric needed new instrumentation; the rule changed two teams' on-call habits.
 > **Advocates.** [Names of the three on-call leads and what each said, as given to me.]
 > **Gap I am working on.** I escalate to my manager late; I now send a weekly note.
 
 Two things this does: it names the complexity (not only the outcome), and it ends with a real gap. A packet with no gaps is not credible to the reader.
 
 > **Interview link.** The packet is also your story bank for Lessons 02 and 07. Each entry is a candidate Staff story: the decision, its loser, what changed afterwards. Keep the entries and the stories in step.
 
 ---
 
 ## 4. Sponsors
 
 ### 4.1 Sponsor versus mentor
 
 Lara Hogan's essay on sponsorship draws the line this way: a sponsor takes responsibility for someone's advancement and puts their name forward when visible, valuable work is handed out, where a mentor mainly gives advice. (Larson makes the related point that a sponsor in a room is spending social capital and being judged on how you perform there; that cost is his observation, not Hogan's.) She notes that you can be sponsored without knowing it, and argues that people from under-represented groups often need opportunity and visibility more than advice. She also notes that the people whose names we raise tend to be those closest to us, which is a bias to counter deliberately.
 
 Larson's reading for promotion: the person speaking up for your work in forums of influence and when advocating for scarce resources. For a Staff promotion that is almost always your direct manager, who turns your packet into the company format and argues for it in the room where others test your qualifications.
 
 ### 4.2 Do you need more than one?
 
 If your manager has never promoted anyone to Staff-plus, they may misstep. Larson advises building a relationship further up the chain, so that your skip-level could recall your impact in a meeting two months from now. A well-known failure he describes: engineers who did the work and have visibility are told to complete a Staff project or create space for others, when what they lacked was someone pushing for recognition of what they had already done.
 
 ### 4.3 Activating a sponsor
 
 | Do | Why |
 |---|---|
 | **State the goal** | "I am looking to be recognised as a Staff engineer" tells them what to look for |
 | **Ask how to support their sponsorship** | Sponsors have more standing than bandwidth; align the pieces for them |
 | **Ask specific, hard-to-fudge questions** | Generic questions get generic answers like "work on larger projects" |
 | **Allow "I don't know"** | Pressing for an answer gets invented advice |
 | **Build the relationship over time** | Showing up only before decision week is noticed |
 
 Larson's example of a good specific question: describe one project you thought was Staff-level, what went wrong, and ask how you could have handled it better. It is easier to answer than "what should I do to get promoted?" because it hands the answerer the context.
 
 **If it is not working.** He argues that if your manager and you do not work well together, you are unlikely to be promoted, because the manager so directly shapes your actual and perceived impact. He cautions against switching teams or companies at the first friction (transfers usually need your manager's approval, and you lose the chance to learn to work with people you do not click with) and suggests that after about six months of honest effort it is reasonable to consider moving.
 
 ---
 
 ## 5. Getting in the Room, and Visibility
 
 ### 5.1 Rooms
 
 Larson's framing: there is no single room; entering rooms is an ongoing challenge. To enter you need to bring something useful that the room does not already have, a sponsor, and the sponsor needs to know you want to be there. Things that lower the cost of including you: staying aligned with your manager, optimising for the group, speaking clearly and concisely, being low friction, coming prepared, and following up. Things that get you removed: misunderstanding the room's purpose, being dogmatic, withholding consent, taking all the oxygen, embarrassing your sponsor, and not showing up. His final point is worth keeping: leave rooms that are not useful, and sponsor someone else into the seat.
 
 ### 5.2 Visibility
 
 | Kind | Examples from the guide | Caution |
 |---|---|---|
 | **Internal** | Long-lived documents such as design docs and specs; leading architecture reviews and forums; cheering on your team's and peers' work; weekly notes anyone can read; office hours | Pick a mix that suits you and does not overload the audience |
 | **Executive** | A relationship with your manager's manager, since people at that layer tend to be in the promotion room and rarely back work they do not know | Visibility comes from the work and the packet, not from pitching |
 | **External** | Talks, podcasts, a site or a mailing list | Optional; many Staff engineers have none |
 
 The most important sentence in the guide: the best single way to be visible is to work on what matters to your company and its leaders. His advice on how much: use the packet exercise to find out whether lack of visibility is likely to hold you back, clear that threshold, and not much further, because visibility is a transient currency and learning is a permanent one. The guide also notes that organisations that rely on whoever advertises themselves most tend to disadvantage others, and inclusive ones design ways for the whole pool of potential leaders to be seen.
 
 ---
 
 ## 6. Staff Projects, Glue Work and Managing the Narrative
 
 **Staff projects.** Larson's survey finds most engineers did not complete a single "Staff project" to reach the role, though a large minority did, particularly those promoted internally. Some companies require one informally as a "soft gate". His characteristics of such a project: complex and ambiguous, many divided stakeholders, and a named bet where failure is visible. Maintaining your packet early is his advice for uncovering unwritten requirements, rather than discovering them when a "sure thing" promotion fails. His summary: if you are seeking an internal promotion and have not held a Staff or management title before, you will likely need one; in other cases you likely will not. Either way he calls them some of the most challenging work available and irreplaceable for long-term growth, even if avoiding one might be quicker for the title.
 
 **Glue work.** Tanya Reilly's talk describes glue work as the needed, often invisible work that makes a team succeed: noticing who is blocked, reviewing designs for hand-waving, onboarding, improving process. She says it is technical leadership, that people are not always rewarded for it, and that doing it too early or without direction can be career limiting. In her illustrative story (she notes it is a composite) the engineer is told her work was not a technical contribution, and she says the manager shares responsibility because the expectation was never made explicit. Use that in practice by asking your manager, explicitly and early: "Which of the things I do does the promotion process count?"
 
 **A caution about narrative.** Your packet should describe glue work in outcomes (what failed to happen, how long people waited), not in adjectives. This is a framing choice, not an inflation of what you did.
 
 ---
 
 ## 7. When the Fit Is the Problem
 
 Larson says to take the idea seriously that the fault may lie with the company, not the packet. Opportunity can concentrate where leadership thinks work is "more complex" (for example, infrastructure over product), reward fixing an outage over preventing one, and favour people who are physically near leadership. He also notes that Staff-plus titles are leadership positions, and it is harder to be seen as a candidate if you do not resemble the existing leadership. He says to take the experiences of people who find this seriously, and that there are many role models who made it anyway.
 
 Practical consequences:
 
 - If after a sustained, honest effort (a packet, a sponsor, visible work on what matters) there is no path, it is a legitimate reason to look elsewhere. Lesson 09's archetypes help you ask which kind of Staff role a company actually has.
 - If you do change companies, the packet entries become your interview stories. That is another reason to keep them factual.
 - Larson also describes engineering management as a possible detour, not a one-way door; several people he interviewed moved between both. Do it for the work, not only for the title, he says, since managing affects other people.
 
 ---
 
 ## 8. Pitfalls
 
 1. **A packet written the week before.** It will read like an archive of what you remember, not a map.
 2. **Telling your manager what you think they want to hear.** Larson's interviewee said this was a mistake they made in one-on-ones; be honest about what you want.
 3. **A packet with no gaps.** The reader will not believe it.
 4. **Treating the sponsor as someone who will do the work for you.** Align the pieces for them.
 5. **Asking vague questions.** You will get vague advice.
 6. **Visibility for its own sake.** Clear the threshold, then stop.
 7. **Showing up only at promotion time.**
 8. **Leaving at the first friction** with a manager.
 9. **Counting on one big project.** The ladder you have read wants sustained impact.
 10. **Unmeasured glue work.** Write it as outcomes.
 11. **Inventing a metric for the packet.** A placeholder you fill from evidence is honest; a made-up number is not.
 
 ---
 
 ## Drills
 
 1. What is the difference between a mentor and a sponsor? Why does Larson say that for a Staff promotion the sponsor is almost always your direct manager?
 2. List the seven questions of the packet template. Which one makes the packet credible to a reader, and why does the lesson say a packet without it is not believed?
 3. Why start a packet long before you expect a promotion? Name two benefits from the lesson.
 4. Your manager changes. What does the lesson say usually happens to your progress, and what do you do in the first month?
 5. Rewrite this question to get a useful answer: "What do I need to do to get promoted?"
 6. What does a room need from you before it lets you in, and what gets you removed?
 7. How much visibility should you pursue, according to Larson, and why does the lesson treat learning as the permanent currency?
 8. When is it reasonable to consider that the fit is the problem rather than your packet? Name two signs from the lesson.
 
 ---
 
 ## Homework
 
 **Part A.** Start a packet today using the seven questions. Use placeholders where you do not have evidence, and mark each placeholder with where the evidence would come from. Time-box the first draft to one hour.
 
 **Part B.** Wait two days, reread, edit for clarity and context, and then share it with two peers (at least one already Staff-plus). Record what they added that you had not seen as your strength.
 
 **Part C.** Book a conversation with your manager. Bring the packet, say Staff is a goal, and ask the specific-question version from §4.3 about one of your own projects. Write down the answers and the things they said they did not know.
 
 **Part D.** List the rooms you are in and the rooms you would like to be in. For one of the latter, write what you could bring that it does not have, and who might sponsor you. Separately, list one room you should leave.
 
 **Part E.** Turn two packet entries into two-minute interview stories using the shape from Lesson 07, and check each has a decision, its loser, and a measure.
 
 ---
 
 ## Sources
 
 All read on 2026-11-26. The Staff-promotion material is the opinion and survey of one author, with quoted accounts from people he interviewed; it is not a study, and sample sizes are not given on the pages.
 
 - Will Larson, staffeng.com/guides: "Getting the title where you are", "Promotion packets" (staffeng.com/guides/promo-packets), "Getting in the room, and stay there", "Find your sponsor", "Staff projects", "Being visible", and "Staying aligned with authority". Each read in full except where stated. Used for: the packet template and process, sponsor activation, rooms, visibility, Staff projects, uneven opportunity and the management detour. The two-thirds figure is from his survey of Staff engineers, as he reports it.
 - Lara Hogan, "What does sponsorship look like?", larahogan.me/blog/what-sponsorship-looks-like, read in part (the definition, why it differs from mentorship, and the in-group bias point). The remainder of the essay, including its recommended practices for sponsors, was not read.
 - Tanya Reilly, "Being Glue", noidea.dog/glue, read in part (the abstract and the first half, through the promotion outcome in the story). The later parts on framing glue work and choosing a path were not read, so this lesson makes no claim about her recommendations there.
 - Dropbox Engineering Career Framework, dropbox.github.io/dbx-career-framework: "Promotion Principles", "Clarifications and Myths", and the IC5 Staff Software Engineer page. Used for: no checkbox set, evidence not hope, the framework is not a checklist. The "Promotion Guidelines" page carries typical time-in-level figures and was not used.
 
 **Not consulted:** Larson's guides on deciding to switch companies, interviewing for Staff-plus roles and negotiating (this lesson does not cover them), the staffeng.com stories pages, and the sources those guides recommend (for example the "engineer/manager pendulum" essay). No company's internal promotion process is described here.
 
 *Last reviewed: 2026-11-26. This lesson states no compensation figures.*
- **sy46** Time, Clocks and Ordering: a space-time diagram of three processes with messages, showing Lamport and vector stamps on each event and the concurrent pairs highlighted.
- **sy48** SLOs, SLIs and Error Budgets: the six alert rules as detection-time versus error-rate curves, with the budget spent at each point marked.
- **sy49** Overload, Load Shedding and Cascading Failures: goodput against offered load for the stable, vulnerable and metastable regions, with the 150 and 300 QPS boundaries marked, and a time series of one run per defence.
- **sy51** Scaling Patterns I: Reads, Writes and Contention: a timeline with three replicas applying a write at different times, and a read for each policy landing on a replica that has or has not applied it.
- **sy52** Scaling Patterns II: Large Blobs, Long-Running Tasks and Real-Time Updates: a 10-part upload with parts arriving out of order and one retried, beside a byte bar with an offset marker that moves after each acknowledged request.
- **sy71** Case Study: Fitness Activity Tracking (Strava): a track, the first split point, and the corridor of width eps around the simplified path.
- **sy72** Case Study: Multiplayer Game Backend and Matchmaking (online chess): a timeline of one move with the client send time, the server receive time, the lag credit and the clock charge.
- **sy73** Case Study: Price Tracker and Alerts: intervals against the square root of the weight, with the two clamps flattening the ends.
