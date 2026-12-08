# Lesson 37 — Evals and Observability Tooling: DeepEval and Langfuse

> **Priority:** ★★★☆☆ — "what did you use for evals and tracing?" is followed by "and what does that tool decide for you?". This lesson answers both.
>
> **Study time:** 60 minutes. **Do this after:** Evaluation (ai05), The Eval Harness (ai08), Observability & Cost (ai16) and Agent SDKs in Practice (ai36).
>
> **Level:** advanced.

Lessons 05, 08 and 16 built evals, a CI gate and tracing from scratch. On a team you meet those ideas through DeepEval (pytest-style test cases scored by metrics) or Langfuse (traces, sessions, datasets, scores, prompts, managed judges). This lesson maps the ideas onto both tools, then measures what they leave to you: judge bias, threshold choice, judge cost.

**What is real and what is ours.** Blocks tagged `python tool-not-run` are DeepEval or Langfuse code **adapted from the docs pages named in each block: names checked against the page, not copied verbatim, and not run here**; pages read 2026-12-08. No DeepEval page showed a version; the Langfuse SDK page described Python SDK v5. Every plain `python` block is **this lesson's own harness** (scripted fake model, rule-based fake judge, toy tracer), run by `test/lesson_code/ai37_check.py`, which asserts the harness numbers quoted below. Nothing here was measured on either tool.

---

## 1. Mental Model

> **An eval tool is a test runner plus a set of opinions. Use the runner; audit every opinion: which model judges, what counts as a claim, where the threshold sits, who pays for the judge.**

- **The concepts do not change when you buy a tool:** test case, metric with a pass line, trace tree with cost on the leaves.
- **You buy plumbing:** pytest and CI failure (DeepEval); storage, UI, sessions, dataset and prompt versions, judges on production traffic (Langfuse).
- **You also get defaults:** a judge model, a 0.5 threshold, a meaning of "faithful", a way of counting tokens into cost. Lessons 05 and 08 said to choose each deliberately.

---

## 2. Recognition Reflex

| The prompt says | Reach for |
|---|---|
| "Gate PRs on answer quality" | Test cases with metrics and thresholds in CI (DeepEval or your ai08 harness); ask for the calibration set first |
| "Why did the bot say that last Tuesday?" | Traces holding the context the model saw (ai16), grouped by session |
| "Did prompt v2 help?" | A dataset run of both versions on the same items, compared per item |
| "Score production with a judge" | Managed LLM-as-judge on a sampled rule, plus deterministic checks on all traffic (ai08 section 7) |
| "Our faithfulness is 0.95" | Ask: what is a claim, do unsupported claims pass, which judge, what threshold? |

---

## 3. The Map

| Idea (lesson) | DeepEval (docs) | Langfuse (docs) |
|---|---|---|
| Test case (05, 08) | `LLMTestCase`: `input`, `actual_output`, `expected_output`, `retrieval_context`, `tools_called`, `expected_tools` | dataset item: `input`, `expected_output`, `metadata` |
| Metric and pass line (08) | score 0 to 1, passes at or above `threshold` (default 0.5, `None` = score only) | score: `NUMERIC`, `CATEGORICAL`, `BOOLEAN`, `TEXT` |
| Faithfulness (05) | `FaithfulnessMetric` | an LLM-as-judge evaluator you configure |
| Tool use (10) | `ToolCorrectnessMetric` | an LLM-as-judge evaluator; its page lists tool calls as a variable-mapping source |
| CI gate (08) | `assert_test`, `deepeval test run` | scores sent from your CI job |
| Trace, session, cost (16) | not covered here | observations sharing a `trace_id`; `session_id`; usage and cost on generations |
| Experiment (08) | not covered here | `run_experiment(..., task=, evaluators=, run_evaluators=)` |

"Not covered here": the page was not read, so the lesson says nothing about it.

---

## 4. DeepEval: Test Cases, Metrics, Thresholds, CI

A DeepEval test is a function that builds an `LLMTestCase`, picks metrics with thresholds and calls `assert_test`. The block below is a composite: the getting-started page's `assert_test` skeleton (which uses `GEval` there) with the answer-relevancy page's metric dropped in, threshold 0.5 in place of the page's 0.7, and invented refund content.

```python tool-not-run
# Adapted from DeepEval getting-started + metrics-answer-relevancy; names checked, not verbatim, not run. Read 2026-12-08.
from deepeval import assert_test
from deepeval.test_case import LLMTestCase
from deepeval.metrics import AnswerRelevancyMetric

def test_refund_answer():
    metric = AnswerRelevancyMetric(threshold=0.5, model="gpt-4.1", include_reason=True)
    test_case = LLMTestCase(input="How long is the refund window?",
                            actual_output="The refund window is 30 days.")
    assert_test(test_case, [metric])
# run with:  deepeval test run test_example.py
```

What the pages say, as read:

- **Thresholds.** Default 0.5 on all four metric pages read; `None` means score only; `strict_mode` forces 1-or-0 with threshold 1.
- **`FaithfulnessMetric`** needs `input`, `actual_output`, `retrieval_context`. The judge extracts claims from the output; a claim is truthful if it **does not contradict** any fact in the context; score = truthful claims / all claims. So a claim the context neither supports nor contradicts passes by default; `penalize_ambiguous_claims=True` makes it fail (the harness's `mode="supported"`). The page's FAQ says faithfulness "only rewards claims supported by" the context, which disagrees with its calculation section.
- **`GEval`** takes `name`, `criteria` or `evaluation_steps` (not both) and usually `evaluation_params` (`SingleTurnParams` values; for single-turn it may be omitted to judge the whole trace); the page says it is not deterministic and suggests explicit steps, a rubric or `strict_mode` for stabler scores.
- **`ToolCorrectnessMetric`** compares `tools_called` with `expected_tools` (`ToolCall(name=...)`); deterministic core score. **Page and code disagree:** the page says correctly used tools / tools *called*; the source (`deepeval/metrics/tool_correctness/tool_correctness.py`, `_calculate_non_exact_match_score`, read 2026-12-08) divides by `len(expected_tools)`. A skipped required tool costs score, but **extra calls are free** unless `should_exact_match=True` (0.0 when the lengths differ). The page's own example (called `WebSearch` and `ToolQuery`, expected `WebSearch`) scores 1.0 in code, not the 0.5 its formula gives.
- **CI.** `deepeval test run` in GitHub Actions; `assert_test` raises `AssertionError` below threshold, failing the build; `flaky=True` only warns. The default judge uses `OPENAI_API_KEY`, which pays for every judge call on every run.

The harness version. Its fake judge takes one claim per sentence and parses `<subject> is <value>`, so every verdict can be checked by hand.

```python
import re

def claims_of(text):
    return [s.strip().lower() for s in re.split(r"[.!?]", text) if s.strip()]

def parse(claim):
    m = re.fullmatch(r"(.+?) (?:is|are) (.+)", claim)
    return (m.group(1), m.group(2)) if m else (claim, None)

def faithfulness(output, context, mode="no_contradiction"):
    """'no_contradiction' passes unsupported claims (DeepEval's default); 'supported' fails them (like penalize_ambiguous_claims=True)."""
    claims = claims_of(output)
    if not claims:
        raise ValueError("no claims to score")
    facts = dict(parse(f) for f in claims_of(". ".join(context)))
    verdicts, ok = [], 0
    for c in claims:
        subject, value = parse(c)
        if subject in facts and facts[subject] == value:
            v = "supported"
        elif subject in facts and value is not None:
            v = "contradicted"
        else:
            v = "unsupported"
        verdicts.append((c, v))
        ok += v == "supported" or (mode == "no_contradiction" and v == "unsupported")
    return ok / len(claims), verdicts

def tool_correctness(called, expected, exact=False):
    """Default mirrors DeepEval's code path by name: matched expected tools / len(expected), so extra calls
    are free. exact=True is this harness's simplification of exact match: the lists must be equal."""
    if exact:
        return float(called == expected)
    if not expected:
        return 1.0 if not called else 0.0
    remaining, hits = list(called), 0
    for t in expected:
        if t in remaining:
            remaining.remove(t)
            hits += 1
    return hits / len(expected)

class Metric:
    def __init__(self, name, fn, threshold=0.5):
        if threshold is not None and not 0 <= threshold <= 1:
            raise ValueError("threshold must be in [0, 1] or None")
        self.name, self.fn, self.threshold, self.score = name, fn, threshold, None
    def measure(self, case):
        self.score = self.fn(case)
        return self.score
    def passed(self):
        return self.threshold is None or self.score >= self.threshold

def assert_case(case, metrics):
    for m in metrics:
        m.measure(case)
    failures = [(m.name, m.score, m.threshold) for m in metrics if not m.passed()]
    if failures:
        raise AssertionError(f"{case['input']!r} failed: {failures}")
```

Two facts the check script asserts:

- `faithfulness("refund window is 30 days. refunds are instant", ["refund window is 30 days"])` is **1.0** in the `no_contradiction` reading and **0.5** in the `supported` reading. "Refunds are instant" is nowhere in the context.
- `tool_correctness(["search"], ["search", "lookup"])` is **0.5**: the skipped tool costs. `tool_correctness(["search", "delete_account"], ["search"])` is **1.0**: the extra, possibly harmful call is free; with `exact=True` it is **0.0**. Pin the behaviour of the version you run with a test like this, because the page and the code already disagree once.

---

## 5. Langfuse: Traces, Sessions, Cost

Per the data-model page: an **observation** is one step (Langfuse's word for a span); a **trace** is the observations sharing a `trace_id`; observations nest; `user_id`, `session_id`, `tags` and `metadata` are trace attributes the SDKs copy onto every observation; a **session** groups one conversation's traces. Langfuse is built on OpenTelemetry, like lesson 16's `gen_ai.*` spans.

```python tool-not-run
# Adapted from Langfuse Python SDK overview + sessions pages; names checked, not verbatim, not run. Read 2026-12-08.
from langfuse import get_client, propagate_attributes

langfuse = get_client()   # reads LANGFUSE_PUBLIC_KEY, LANGFUSE_SECRET_KEY, LANGFUSE_BASE_URL
with propagate_attributes(session_id="your-session-id"):
    with langfuse.start_as_current_observation(as_type="span", name="handle-request") as span:
        with langfuse.start_as_current_observation(as_type="generation", name="answer", model="gpt-4.1") as gen:
            gen.update(output="The refund window is 30 days.")
langfuse.flush()          # the page says to call this in short-lived applications
```

Session ids must be US-ASCII and under 200 characters, or they are dropped. **Cost** (token-and-cost page): `generation` and `embedding` observations carry `usage_details` and `cost_details`, keyed by usage type (`input`, `output`, `cache_read_input_tokens`, ...). Cost is **ingested** (you send it; it wins) or **inferred** (the `model` matched to a priced model definition, times the usage you sent). Three details decide whether it is right:

1. **Buckets are exclusive.** If reasoning tokens go in an `output_*` bucket (the page's example key is `output_reasoning_tokens`), `output` must exclude them, or inferred cost bills them twice. Cost you ingest in `cost_details` is stored as sent.
2. **No usage, or no matching model definition, means no inferred cost**; the page says Langfuse no longer estimates tokens from text.
3. **Changing a model definition does not recompute stored costs.**

The harness: children inherit trace and session ids, generations carry usage, cost rolls up. **Prices are invented** (dollars per million tokens).

```python
from contextlib import contextmanager
import itertools

PRICES = {   # illustrative only, invented for this lesson
    "big-model":   {"input": 3.00, "output": 15.00, "output_reasoning_tokens": 15.00},
    "small-model": {"input": 0.25, "output": 1.25},
    "judge-model": {"input": 1.00, "output": 5.00},
}

def usage_cost(model, usage):
    unknown = set(usage) - set(PRICES[model])
    if unknown:                      # this harness refuses; a real tool may leave the cost empty
        raise KeyError(f"no price for {sorted(unknown)} on {model}")
    return sum(n * PRICES[model][k] for k, n in usage.items()) / 1_000_000

def to_exclusive(input_tokens, output_incl_reasoning, reasoning):
    return {"input": input_tokens, "output": output_incl_reasoning - reasoning, "output_reasoning_tokens": reasoning}

class Tracer:
    def __init__(self):
        self.spans, self._stack, self._ids = [], [], itertools.count(1)

    @contextmanager
    def span(self, name, kind="span", model=None, trace_id=None, session_id=None):
        parent = self._stack[-1] if self._stack else None
        sid = next(self._ids)
        s = {"id": sid, "name": name, "kind": kind, "model": model, "usage": {}, "cost": 0.0,
             "parent": parent["id"] if parent else None,
             "trace_id": parent["trace_id"] if parent else (trace_id or f"trace-{sid}"),
             "session_id": parent["session_id"] if parent else session_id}
        self.spans.append(s)
        self._stack.append(s)
        try:
            yield s
        finally:
            self._stack.pop()

    def record_usage(self, usage):
        s = self._stack[-1]
        if s["kind"] != "generation":
            raise ValueError("only generations carry usage")
        s["usage"], s["cost"] = dict(usage), usage_cost(s["model"], usage)

    def trace_cost(self, trace_id):
        return sum(s["cost"] for s in self.spans if s["trace_id"] == trace_id)
    def session_cost(self, session_id):
        return sum(s["cost"] for s in self.spans if s["session_id"] == session_id)

def demo_session():
    t = Tracer()
    with t.span("handle", session_id="s1") as first:
        with t.span("retrieve", kind="retriever"):
            pass
        with t.span("generate", kind="generation", model="big-model"):
            t.record_usage({"input": 2000, "output": 300})
        with t.span("judge-faithfulness", kind="generation", model="judge-model"):
            t.record_usage({"input": 1500, "output": 100})
    with t.span("handle", session_id="s1") as second:
        with t.span("generate", kind="generation", model="small-model"):
            t.record_usage({"input": 1000, "output": 200})
    return t, first["trace_id"], second["trace_id"]
```

Hand-computed and asserted:

- First trace: answer 0.0060 + 0.0045 = **0.0105**, inline judge 0.0015 + 0.0005 = **0.0020**, total **0.0125**; the judge is **16%** of it, on every scored trace.
- Second trace **0.0005**; session `s1` **0.0130**.
- A reasoning model reports 1000 output tokens, 600 of them reasoning. Sent through `to_exclusive`, the output side costs **0.015**; sent as `output: 1000` plus `output_reasoning_tokens: 600`, the inferred cost is **0.024**, a 60% overstatement no dashboard flags.

---

## 6. Datasets and Experiments: Two Prompt Versions

Langfuse dataset items carry `input`, `expected_output`, `metadata` (`create_dataset`, `create_dataset_item`). Experiments run a task over items with item evaluators returning `Evaluation(name=..., value=..., comment=...)` and optional `run_evaluators`, one trace per task execution. Prompt management (`create_prompt(..., labels=["production"])`, `get_prompt(name)` fetching `production` by default, `prompt.compile(...)`) is lesson 16's "pin the prompt version".

```python tool-not-run
# Adapted from Langfuse experiments-via-SDK; names checked, not verbatim, not run; content invented. Read 2026-12-08.
from langfuse import get_client, Evaluation
langfuse = get_client()

def my_task(*, item, **kwargs):
    return call_my_app(item["input"])      # placeholder for your app

def exact_match(*, input, output, expected_output, metadata, **kwargs):
    return Evaluation(name="exact_match", value=1.0 if output == expected_output else 0.0)

result = langfuse.run_experiment(name="prompt v2", description="grounded prompt",
                                 data=local_data, task=my_task, evaluators=[exact_match])
print(result.format())
```

The harness, with a scripted model: v1 is chatty, v2 told to stay grounded. The fake judge calls a claim "contradicted" when the context gives its subject a different value, so v1's "shipping is free" against "shipping is free over 50 dollars" is contradicted; a real judge might say incomplete, which is the kind of call you calibrate.

```python
CONTEXT = ["refund window is 30 days", "shipping is free over 50 dollars",
           "support hours are 9 to 5", "warranty is 1 year"]
DATASET = [
    {"id": "q1", "input": "how long is the refund window", "expected_output": "refund window is 30 days"},
    {"id": "q2", "input": "is shipping free", "expected_output": "shipping is free over 50 dollars"},
    {"id": "q3", "input": "what are support hours", "expected_output": "support hours are 9 to 5"},
    {"id": "q4", "input": "how long is the warranty", "expected_output": "warranty is 1 year"},
]
SCRIPTED = {   # the fake model: a fixed answer per prompt version and item
    "v1": {"q1": "refund window is 30 days. refunds are instant", "q2": "shipping is free",
           "q3": "support hours are 9 to 5", "q4": "warranty is 2 years"},
    "v2": {"q1": "refund window is 30 days", "q2": "shipping is free over 50 dollars",
           "q3": "support hours are 9 to 5. support is closed on sundays", "q4": "warranty is 1 year"},
}

def evaluate(item, output):
    return {"correct": float(item["expected_output"] in claims_of(output)),
            "faith_lenient": faithfulness(output, CONTEXT)[0],
            "faith_strict": faithfulness(output, CONTEXT, mode="supported")[0]}

def run_experiment(name, data, task, evaluators):
    items = []
    for item in data:
        output, scores = task(item), {}
        for ev in evaluators:
            scores.update(ev(item, output))
        items.append({"id": item["id"], "output": output, "scores": scores})
    means = {k: sum(i["scores"][k] for i in items) / len(items) for k in items[0]["scores"]}
    return {"name": name, "items": items, "means": means}

def compare(run_a, run_b, metric):
    """Per item, B against A: ids where B wins, loses, ties."""
    a = {i["id"]: i["scores"][metric] for i in run_a["items"]}
    wins, losses, ties = [], [], []
    for i in run_b["items"]:
        d = i["scores"][metric] - a[i["id"]]
        (wins if d > 0 else losses if d < 0 else ties).append(i["id"])
    return wins, losses, ties

def prompt_experiment():
    return {v: run_experiment(f"prompt {v}", DATASET, lambda item, v=v: SCRIPTED[v][item["id"]], [evaluate])
            for v in ("v1", "v2")}
```

| run | correct | faithfulness, no contradiction | faithfulness, supported only |
|---|---|---|---|
| v1 | 0.50 | 0.50 | 0.375 |
| v2 | 1.00 | 1.00 | 0.875 |

v2 wins every mean (v1's q2 and q4 are contradicted, scoring 0). Per item, lenient: wins on q2 and q4, ties on q1 and q3. Strict: wins on q1, q2, q4 and **a loss on q3**: v2 invented "support is closed on sundays", which the lenient reading scored faithful. Read per-item results, and know which "faithful" your metric means before trusting a 1.0.

---

## 7. What the Tools Hide

### Threshold choice

A default of 0.5 is a number someone typed, not a calibration. Ten judge scores and the human verdicts for the same cases:

```python
SCORES = [0.30, 0.48, 0.52, 0.55, 0.62, 0.68, 0.71, 0.74, 0.85, 0.93]
HUMAN  = [0,    0,    0,    0,    1,    1,    1,    1,    1,    1]

def pass_rate(scores, threshold, shift=0.0):
    return sum(s + shift >= threshold for s in scores) / len(scores)

def agreement(scores, human, threshold):
    return sum((s >= threshold) == bool(h) for s, h in zip(scores, human)) / len(scores)

def best_threshold(scores, human):
    best = max(agreement(scores, human, t) for t in scores)
    return min(t for t in scores if agreement(scores, human, t) == best), best
```

- Pass rate is **0.8** at 0.5, **0.6** at 0.6, **0.4** at 0.7, **0.2** at 0.75. Same outputs, same judge.
- At 0.7, a judge drifting by +0.03 reports **0.5**, by -0.03 **0.3**. Three cases (0.68, 0.71, 0.74) sit within 0.05 of 0.7: that is where judge noise becomes flaky CI (ai08's noise floor, now inside the metric).
- Against humans, 0.5 agrees on **0.8** of cases and passes 80% where humans pass 60%. `best_threshold` gives **0.62** with agreement **1.0**. Pick thresholds from labelled cases and recheck when the judge changes.

### Position bias in a pairwise judge

Lesson 05 found no position bias in its real judge. This fake judge has one by construction (gap under 0.1: it picks the first answer), so you can watch the correction work.

```python
PAIRS = [(0.90, 0.50), (0.50, 0.90), (0.70, 0.65), (0.65, 0.70),
         (0.60, 0.60), (0.80, 0.78), (0.30, 0.80), (0.55, 0.50)]

class PairwiseJudge:
    def __init__(self, margin=0.1):
        self.margin, self.calls = margin, 0
    def __call__(self, first, second):
        self.calls += 1
        if abs(first - second) < self.margin:
            return "first"                          # the bias: close calls go to slot one
        return "first" if first > second else "second"

def single_order(judge, pairs):
    return ["X" if judge(x, y) == "first" else "Y" for x, y in pairs]

def both_orders(judge, pairs):
    """Ask with the order swapped too; a win counts only when both verdicts agree."""
    out = []
    for x, y in pairs:
        a = "X" if judge(x, y) == "first" else "Y"
        b = "Y" if judge(y, x) == "first" else "X"
        out.append(a if a == b else "tie")
    return out

def first_slot_rate(judge, pairs):
    verdicts = [judge(x, y) for x, y in pairs] + [judge(y, x) for x, y in pairs]
    return verdicts.count("first") / len(verdicts)

def judge_cost(cases, calls_per_case, in_tokens, out_tokens, model="judge-model"):
    return cases * calls_per_case * usage_cost(model, {"input": in_tokens, "output": out_tokens})
```

- One order: X wins **6 of 8**; by quality X is better in 4 pairs, Y in 3, one tie. Two verdicts are wrong: pair 4 (Y is better) and pair 5 (a true tie, judged a decisive X). Its right answers on pairs 3, 6 and 8 are luck.
- In both orders the first slot wins **13 of 16** verdicts (0.8125); unbiased would be near half. Measure this on any judge, bought or built.
- Requiring agreement across orders gives X 1, Y 2 and **5 ties**, every decisive verdict correct, for **16 calls instead of 8**: it drops the wrong verdicts and the lucky ones together and doubles the bill. That trade is the interview answer.

### Judge cost

Calls per case for a given DeepEval or Langfuse metric were not established from the pages read, so `judge_cost` takes them as input. With the invented prices, 500 cases at an assumed 3 calls of 1500 input and 200 output tokens cost 500 x 3 x 0.0025 = **3.75** dollars a run, **75** for 20 runs a day, double for both-order pairwise. Measure your own inputs before quoting it. Levers (lesson 08): deterministic checks everywhere, judges on a sample, a smaller suite per PR than nightly.

---

## 8. Build or Buy

| Question | Lean to the tool | Lean to your own |
|---|---|---|
| UI, trace storage, sessions, retention for many people? | Langfuse, cloud or self-hosted | rarely worth building |
| Eval tests that fail CI, today? | DeepEval | your ai08 harness if it exists |
| Deterministic metric (exact match, citation ids, tool names, schema)? | either | own code: no judge bill, no drift |
| Judgment metric (faithfulness, rubric)? | the tool's runner | rubric, threshold and calibration set versioned in your repo |
| Data must stay in your network? | Langfuse self-hosted (Docker or Kubernetes; some features need an Enterprise licence key, per its page) | own storage |

**The tool owns plumbing; you own judgment.** Version the calibration set, the judge's kappa against humans (ai05), the thresholds with reasons, and a position-bias check. When a default judge model or template changes, rerun them before trusting the next green build. A sourced example: Langfuse's LLM-as-a-judge page says changing the project default model changes the model of every evaluator that uses it, a silent judge swap.

---

## 9. Pitfalls Checklist

1. Shipping the default threshold of 0.5 with no labelled cases behind it.
2. Reporting faithfulness without saying whether unsupported claims pass.
3. Comparing prompt versions on the mean and missing a per-item regression.
4. Letting the model under test be the judge (ai05).
5. Running a pairwise judge in one order and calling its preference a result.
6. Sending inclusive output tokens plus a reasoning bucket, so inferred cost bills reasoning twice.
7. Expecting inferred cost when no usage was sent or no model definition matches: the cost is empty, not zero.
8. Running the full judged suite on every commit and never looking at the judge bill.
9. Reading a tool-correctness score of 1.0 as "the agent called only the right tools": by default extra calls are free.

---

## Drills

1. Map to a DeepEval or Langfuse concept: a gold example, a CI gate, a trace with a session id, a judge on 5% of production traffic.
2. Compute `faithfulness` in both readings for "warranty is 1 year. warranty covers water damage" against `CONTEXT`.
3. In section 6, why does the lenient metric show a tie on q3 while the strict one shows a loss?
4. With `SCORES` and `HUMAN`, what is the agreement at 0.55 and at 0.68? Why is 0.5 not the best threshold?
5. One big-model generation (input 4000, output 500) and an inline judge (input 2000, output 150): what share of the trace cost is the judge, with `PRICES`?
6. Your pairwise judge picks slot one in 13 of 16 verdicts. What do you change, and what does it cost?
7. Name two judgments DeepEval makes by default and how you would audit each.

## Homework

1. Port one RAG test from your ai08 harness to DeepEval-style test cases on paper: the `LLMTestCase` fields, the metric and threshold for each, each threshold justified from labelled cases.
2. Add a verbosity-biased judge (plus 0.01 per 10 characters of length) and measure its win rate on padded versus unpadded pairs, as in ai05 section 5.
3. Write a one-page build-or-buy note for your system from section 8, naming what stays in your repo.

---

## Sources

Read on 2026-12-08:

- DeepEval docs (`deepeval.com/docs/...`): getting-started; metrics-faithfulness (its other evaluation modes are not covered here); metrics-answer-relevancy; metrics-llm-evals (G-Eval); metrics-tool-correctness; evaluation-unit-testing-in-ci-cd.
- Langfuse docs (`langfuse.com/docs/...`): observability overview, data-model, sessions, token-and-cost-tracking, Python SDK overview; datasets, experiments-via-SDK, scores-via-SDK, LLM-as-a-judge; prompt-management overview and get-started; and `langfuse.com/self-hosting`.
- The live guides of ai05, ai08 and ai16 in this course.

- DeepEval source `deepeval/metrics/tool_correctness/tool_correctness.py` on GitHub (main branch): the scoring branches only.

Not read, so nothing above relies on them: DeepEval's CLI flags reference, tracing, dataset and `DAGMetric` pages and the rest of its source; Langfuse's observation-types, link-prompts-to-traces, OpenTelemetry integration and pricing pages. No price or plan limit of either product is quoted; every dollar figure comes from the invented `PRICES` table.

*Last reviewed: 2026-12-08.*
