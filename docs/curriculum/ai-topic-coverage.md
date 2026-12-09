# AI course: coverage of the requested topics

Checked 2026-12-08 against the live guides of the AI Engineering track (ai00 to ai33) by keyword scan plus reading the relevant sections. "Covered" means a section teaches it with an example, not only a mention.

| topic | status | where it is taught | what is missing |
|---|---|---|---|
| Transformers | covered | ai30 (Attention and the Transformer Block: block, residuals, layer norm, positions, masking) | none |
| Self-attention | covered | ai30 (scaled dot-product, multi-head, causal mask, with checks) | none |
| Context window | covered, spread out | ai07 (token budgeting, lost in the middle), ai09 (context length vs latency), ai06 (long context vs RAG) | no single place defines it and its limits; the new memory lesson (ai35) recaps it |
| KV cache | covered | ai23 (what it is, how big, PagedAttention, continuous batching), ai09 | none |
| Temperature (sampling) | covered | ai09 section 2 (sampling, determinism, measured), ai24 | none |
| Prompt caching | covered | ai09 section 4 (prefix caching: static first, volatile last, measured hit rate), ai24 (semantic cache) | provider-specific mechanics (explicit cache breakpoints, expiry) are only mentioned |
| Reasoning models | **thin** | one table row and one drill in ai09; the training side (verifiable-reward RL) in ai26 | no lesson on how they work at inference, thinking budgets, cost and latency, when to use. Planned in the outline as `ai32` but never written |
| ReAct | **missing** | not named anywhere; ai10 teaches a tool loop without the pattern | the Thought, Action, Observation loop and when it beats plain tool calling |
| Planning | **missing** | not taught in ai10, ai13 or ai21 | plan-and-execute, task decomposition, replanning |
| Reflection | **missing** | not taught | self-critique, retry with feedback, when it helps and when it only costs tokens |
| Agent SDKs | **thin** | one paragraph in ai11 section 7 (LangGraph and vendor SDKs, generic) | what the SDK primitives are (agents, tools, handoffs, guardrails, sessions, tracing) and how they map to the from-scratch loop |
| Short-term memory | covered | ai07 section 6 (four conversation-memory strategies, priced) | none |
| Long-term memory | **missing** | not taught (zero mentions) | episodic, semantic and profile memory, write and retrieval policies, forgetting |
| Compaction strategies | covered | ai11 section 4 (bounding context growth), ai07 section 6 | the new memory lesson compares strategies side by side |
| Orchestrator and workers | covered | ai13 (multi-agent: when it helps, coordination cost), ai21 (platform case study) | none |
| Human in the loop | covered | ai11 section 3 (interrupts, persisted approval state), ai21 | none |
| Stop conditions | covered | ai10 sections 4 and 5 (the five controls, stop reasons, budgets) | none |
| Evals | covered | ai05 (RAG evals, LLM-as-judge), ai08 (automated harness, CI gate), ai15 (red-teaming) | none |
| DeepEval | **missing** | not mentioned | tool-specific coverage |
| Langfuse (tracing and evals tooling) | **missing** | ai16 teaches tracing and OpenTelemetry attribute names from scratch; no tool named | tool-specific coverage |

## Done 2026-12-08: five new lessons (live)

All five are written, reviewed, registered and loaded. The table below lists what each closes. Pointers added on 2026-12-09 (owner approved): a `> **Go further:**` line before the Cheat sheet in the live guides of ai09 (-> Lessons 32, 35), ai10 (-> 34, 36), ai11 (-> 35, 34, 36), ai13 (-> 34, 36) and ai16 (-> 37), through `update-guide.js`'s guarded `updateGuide`, with a backup `data/algoarch.db.bak-pointers-<ts>`. These five guides have no source file in `data/new_lessons`, so the live database is the only copy of that line.

## The lessons

Written under `docs/curriculum/lesson-standard.md` (tested code, sources actually read, no compensation figures), reviewed independently, then registered with the safe loader. Per the owner's rule, **one first, then review, then the rest**.

| id | working title | closes | placed after |
|---|---|---|---|
| ai34 | ReAct, Planning and Reflection | ReAct, planning, reflection (and links stop conditions and human in the loop back to ai10 and ai11) | ai13 |
| ai32 | Reasoning Models and Test-Time Compute | reasoning models | ai26 |
| ai35 | Agent Memory: Short-Term, Long-Term and Compaction | long-term memory, a side-by-side of compaction strategies, context window recap | ai34 |
| ai36 | Agent SDKs in Practice | agent SDKs (primitives, handoffs, guardrails, sessions, tracing, mapped to the ai10 loop) | ai35 |
| ai37 | Evals and Observability Tooling: DeepEval and Langfuse | DeepEval, Langfuse | ai36 |

Existing lessons ai09, ai10, ai11, ai13 and ai16 get one-line pointers to the new lessons once they are live (a guide edit, so it needs approval).
