# Lesson 32 — Reasoning Models and Test-Time Compute

> **Priority:** ★★★★☆ — "when would you use a reasoning model, and what does it cost?" is a standard follow-up in AI system design rounds, and a good answer has numbers in it.
>
> **Study time:** 60 minutes. **Do this after:** Lesson 26 (Post-training and Verifiable-Reward RL), Lesson 09 (Model Behaviour) and Lesson 08 (the eval harness).
>
> **Level:** advanced.

A reasoning model spends tokens thinking before it answers, and you pay for them in money and waiting time. Lesson 26 showed how such models are trained; this lesson is the inference side: how extra compute becomes accuracy, where that stops, what it costs, and how to evaluate it. The code runs in `test/lesson_code/ai32_check.py` against direct simulations. **Every number in sections 4 to 10 comes from this lesson's own code and stated assumptions**, unless the sentence names a source.

---

## 1. Mental Model

> **Test-time compute is a second budget beside model size: you buy accuracy by generating more tokens per question, as one longer chain or as several chains combined by a vote or a verifier. It pays only when the extra tokens change the answer, and every token is billed and waited for.**

- **Voting amplifies the model's most common answer,** right or wrong. A verifier helps only as far as it can tell right from wrong.
- **Samples share mistakes.** A vote cannot fix an error every sample makes.
- **A leaky verifier caps best-of-n at its own precision.**
- **Thinking tokens are output tokens,** billed in full even though you mostly see a summary or nothing.
- **Hidden thinking comes before the first visible token,** so time to first token grows with it.

---

## 2. Recognition Reflex

| The prompt says | Reach for |
|---|---|
| "Multi-step math, code, planning, many constraints" | Reasoning model or higher effort; measure the gain on your own eval first |
| "Extract fields, classify, route, look up, reformat" | Non-reasoning model or lowest effort; thinking is cost with no answer change |
| "We can afford 10 calls per question" | Vote if answers come from a fixed set; best-of-n if you have a checker (tests, solver, schema) |
| "Voting stopped helping, or made it worse" | The most common answer is wrong on those questions, or samples share a mistake (sections 4, 5) |
| "Best-of-100 is no better than best-of-10" | The verifier's precision is the ceiling (section 6) |
| "Responses come back empty or cut off" | Thinking counts toward the output cap (section 8) |
| "Model A beats model B" | At how many tokens and samples per question, and with what standard error? (section 11) |

---

## 3. What a Reasoning Model Is

*A model trained, usually with verifiable-reward RL, to spend output tokens on a hidden chain of reasoning before answering; it trades latency and cost for accuracy where intermediate steps matter.*

**Training.** Lesson 26 section 7 covered the method: sample answers, reward those a program can check. The DeepSeek-R1 paper is the clearest public account at scale. R1-Zero was trained with RL alone, no supervised fine-tuning first, using GRPO and a rule-based reward (accuracy plus a format reward for reasoning inside think tags). The paper reports that its thinking time grew steadily during training without being asked to, that reflection and verification behaviours emerged, and that average pass@1 on AIME 2024 rose from 15.6% to 77.9% (86.7% with self-consistency). It avoided neural reward models for reasoning as "susceptible to reward hacking".

**Serving.** The chain is mostly hidden (you get a summary or nothing) but billed in full as output; section 8 has the per-vendor details.

---

## 4. More Samples: Self-Consistency, and When Voting Hurts

Self-consistency (Wang et al., 2022): sample several reasoning paths at non-zero temperature and return the most common final answer. The paper reports +17.9% over chain-of-thought on GSM8K, used 40 paths, saw most of the gain by 5 or 10, and found probability weighting no better than a plain vote. Its stated limits: more compute, and answers must come from a fixed set (a number, a choice), not open text.

Model one question: each sample is right with probability `p`, otherwise it gives one of several wrong answers with their own probabilities. The vote wins when the right answer has the most votes.

```python
from math import factorial

def plurality_accuracy(p, k, wrong):
    """Exact probability that a plurality vote over k independent samples returns the right answer.
    Each sample is right with probability p, or gives wrong answer i with probability wrong[i]
    (distinct wrong answers; p + sum(wrong) must be 1). Ties are broken uniformly at random.
    Fine up to k of about 170; beyond that the factorials overflow a float."""
    probs = [p] + list(wrong)
    if k < 1 or min(probs) < 0 or abs(sum(probs) - 1) > 1e-9:
        raise ValueError("k >= 1 and probabilities summing to 1")
    total = 0.0
    def walk(i, left, counts, prob):
        nonlocal total
        if i == len(probs) - 1:                      # last answer takes the votes that are left
            counts = counts + [left]
            prob *= probs[i] ** left / factorial(left)
            top = max(counts)
            if counts[0] == top:                     # right answer tied for first: wins the tie-break 1/t
                total += factorial(k) * prob / counts.count(top)
            return
        for c in range(left + 1):
            walk(i + 1, left - c, counts + [c], prob * probs[i] ** c / factorial(c))
    walk(0, k, [], 1.0)
    return total
```

It sums the multinomial over every way the `k` votes can fall, so it is exact.

| Per-sample answers | k = 1 | k = 5 | k = 25 |
|---|---|---|---|
| right 0.6, one wrong answer 0.4 | 0.600 | 0.683 | 0.846 |
| right 0.4, four wrong answers at 0.15 | 0.400 | 0.549 | 0.888 |
| right 0.4, one wrong answer 0.6 | 0.400 | 0.317 | 0.154 |
| right 0.4, wrong answers 0.45 and 0.15 | 0.400 | 0.415 | 0.391 |

- **Voting converges to the most likely answer.** Right (rows 1, 2): accuracy rises towards 1. Wrong (rows 3, 4): more votes eventually make it worse; row 4 rises briefly (0.400 to 0.415 at k = 5) before falling.
- **A solver right less than half the time can still be fixed** if its wrong answers scatter (row 2): many ways to be wrong, and they disagree.
- **With two answers, even `k` is wasted:** at `k = 2` the result is exactly `p`, because a split is a coin flip.

Visual (planned): accuracy against `k` for the four rows, two lines rising and two falling.

---

## 5. Samples Share Mistakes

Two things break independence. **Within a question**, a systematic error (a misread constraint, a confident wrong formula) repeats in every sample; model it with one parameter: with probability `rho` all samples copy one draw (Lesson 33 uses the same model for human raters). **Across questions**, a benchmark mixes easy and hard items, and the vote fixes only those where the right answer is the most common.

```python
def correlated_vote_accuracy(p, k, wrong, rho):
    """With probability rho the k samples are copies of one draw; otherwise they are independent."""
    if not (0 <= rho <= 1):
        raise ValueError("rho must be in [0, 1]")
    return rho * p + (1 - rho) * plurality_accuracy(p, k, wrong)

def pool_vote_accuracy(ps, k):
    """Questions with per-question success rates ps, each with one competing wrong answer.
    Returns (one-sample accuracy, k-vote accuracy) averaged over the questions."""
    one = sum(ps) / len(ps)
    return one, sum(plurality_accuracy(p, k, [1 - p]) for p in ps) / len(ps)
```

With `p = 0.6`, 25 independent votes gave 0.846; with `rho = 0.5` they give 0.723, and no number of votes passes 0.8 (`0.5 * 0.6 + 0.5 * 1`). Ten questions, five at `p = 0.9` and five at `p = 0.3`: one sample scores 0.600, a 9-vote scores 0.549. The easy half goes to 1, the hard half to 0. **Report the vote's effect per difficulty bucket**, not only the average.

---

## 6. A Verifier: Best-of-n

Generate `n` candidates and let a checker pick. With a perfect checker, best-of-n succeeds when any candidate is right: `1 - (1 - p) ** n`, the pass@n number papers report, and an upper bound for any selection method. Real checkers leak: model one that accepts a right answer with probability `tpr` and a wrong one with probability `fpr`, then pick uniformly among accepted candidates.

```python
def pass_at_n(p, n):
    """Probability that at least one of n independent samples is right: best-of-n with a perfect verifier."""
    return 1 - (1 - p) ** n

def best_of_n_accuracy(p, n, tpr, fpr):
    """Yes/no verifier: accepts a right answer with probability tpr, a wrong one with probability fpr.
    Pick uniformly among accepted samples; if none is accepted, return the first sample."""
    a, b = p * tpr, (1 - p) * fpr          # P(right and accepted), P(wrong and accepted)
    r = 1 - a - b                            # P(rejected)
    if a + b == 0:
        return p
    fallback = p * (1 - tpr) / r if r > 0 else 0.0   # the first sample, given it was rejected
    return (1 - r ** n) * a / (a + b) + r ** n * fallback
```

Each accepted sample is independently right with probability `a / (a + b)`, so a uniform pick among them is too; `r ** n` is the case where nothing passes. With `p = 0.3`:

| n | perfect checker | tpr 0.9, fpr 0.1 | tpr 0.9, fpr 0.3 |
|---|---|---|---|
| 1 | 0.300 | 0.300 | 0.300 |
| 4 | 0.760 | 0.652 | 0.526 |
| 16 | 0.997 | 0.793 | 0.562 |
| ceiling as n grows | 1 | 0.794 | 0.5625 |

The leaky checkers flatten at their precision `a / (a + b)`: 0.27 / 0.34 = 0.794 and 0.27 / 0.48 = 0.5625. **Past that, more samples are pure cost; improve the verifier instead.**

"Let's Verify Step by Step" (Lightman et al., 2023) compares best-of-n selectors over one generator's samples: a process reward model (scores each step; a solution scores the product of its step probabilities), an outcome reward model and majority voting. On their MATH test subset at best-of-1860 they report 78.2%, 72.4% and 69.6%, with the process model's lead growing with `n`. The verifier's quality decides how far best-of-n goes.

---

## 7. Longer Chains or More Chains

A thinking budget makes one chain longer; sampling makes more chains. To compare them the lesson uses **an assumed curve, not a measurement**: one chain's success rises from 0.30 towards 0.70 with diminishing returns. Swap in a curve you measure; the method transfers.

```python
from math import exp

def chain_accuracy(budget, p0=0.30, p_max=0.70, tau=4000):
    """THE LESSON'S OWN ASSUMED CURVE, not a measurement: one chain's success rate rises with its thinking
    budget from p0 towards p_max, with diminishing returns set by tau."""
    return p_max - (p_max - p0) * exp(-budget / tau)

def best_allocation(total, budgets, wrong_split=3):
    """Spend `total` thinking tokens as k = total // b chains of b tokens, plurality vote, wrong answers spread
    evenly over wrong_split values. Tries every b and returns the best (accuracy, b, k)."""
    best = None
    for b in budgets:
        k = total // b
        if k < 1:
            continue
        p = chain_accuracy(b)
        acc = plurality_accuracy(p, k, [(1 - p) / wrong_split] * wrong_split)
        if best is None or acc > best[0] + 1e-12:
            best = (acc, b, k)
    return best
```

One chain: 0.553 at 4k tokens, 0.646 at 8k, 0.693 at 16k, 0.700 at 32k. Doubling 8k to 16k buys 4.7 points, the next doubling under 1. Splitting totals over chains of 1k to 32k:

| total tokens | best split | vote accuracy | one chain of it all |
|---|---|---|---|
| 8,000 | 1 chain of 8k | 0.646 | 0.646 |
| 16,000 | 4 chains of 4k | 0.712 | 0.693 |
| 32,000 | 8 chains of 4k | 0.847 | 0.700 |
| 64,000 | 16 chains of 4k | 0.955 | 0.700 |

**Make each chain just long enough that the right answer is clearly the most common one, then spend the rest on more chains.** A 4k chain is right 0.553 of the time against about 0.149 for each wrong answer, so a vote amplifies it, and it costs a quarter of a 16k chain that is only 14 points better. This holds only if the answer can be voted on or checked and wrong answers scatter; shared mistakes (section 5) shrink the right-hand gains.

---

## 8. Thinking Budgets in the APIs

Pages read 2026-12-08; names and values change often.

| | Anthropic | OpenAI | Google |
|---|---|---|---|
| Control | Adaptive thinking with `output_config.effort` (`low` to `max`); older models: `budget_tokens`, minimum 1,024, now legacy | `reasoning.effort` (`none` to `max`, per model) | `thinking_level` (`low`, `medium`, `high`; some models `minimal` or `xhigh`) |
| Hard cap | `max_tokens`, which includes thinking; the budget is "a target rather than a strict cap" | `max_output_tokens`, including reasoning | `max_output_tokens` covers thinking |
| Usage field | `usage.output_tokens_details.thinking_tokens` | `usage.output_tokens_details.reasoning_tokens` | `total_thought_tokens` |
| Cap hit | `stop_reason: "max_tokens"` | `status: "incomplete"`, possibly before any visible output | status `"incomplete"`, truncated or empty output, thinking still billed |

All three bill thinking as output. Three consequences:

1. **Size the cap for thinking plus answer.** OpenAI recommends reserving at least 25,000 tokens when you start experimenting; a too-small cap can bill reasoning and return nothing visible.
2. **Changing the knob can break your prompt cache.** Anthropic says changing `budget_tokens` or effort between requests invalidates cache breakpoints, since the value is rendered into the prompt (Lesson 09 section 4).
3. **Adaptive models may skip thinking on easy inputs** at lower effort (Anthropic), so do not assume every turn has a thinking block.

```python
def fits(max_tokens, thinking, answer):
    """Thinking counts toward the output cap; if it does not fit, the visible answer is truncated or missing."""
    return thinking + answer <= max_tokens
```

---

## 9. The Price: Tokens and Time to First Token

Lesson 09 measured that output length, not input, drives latency. Thinking is output. **Every parameter below is this lesson's own assumption**, not a vendor's price or speed: 1 price unit per million input tokens, 5 per million output, prefill 5,000 tokens/s, decode 100 tokens/s, 0.3 s overhead.

```python
def request_cost(inp, thinking, answer, price_in, price_out, samples=1):
    """Cost in price units per million tokens. Thinking is billed as output; each sample repeats the bill."""
    return samples * (inp * price_in + (thinking + answer) * price_out) / 1e6

def latency(inp, thinking, answer, prefill_tps, decode_tps, overhead_s=0.3, samples=1, parallel=True):
    """THE LESSON'S OWN MODEL: (time to first visible token, total time) in seconds. Hidden thinking is decoded
    before the first visible token. A vote needs every final answer, so with several samples nothing shows until
    all finish; parallel samples finish together here (real ones wait for the slowest)."""
    first = overhead_s + inp / prefill_tps + thinking / decode_tps
    total = first + answer / decode_tps
    if samples == 1:
        return first, total
    done = (1 if parallel else samples) * total
    return done, done
```

2,000 input tokens, 300-token answer:

| setup | cost (units) | first visible token | total |
|---|---|---|---|
| no thinking | 0.0035 | 0.7 s | 3.7 s |
| 8,000 thinking tokens | 0.0435 | 80.7 s | 83.7 s |
| 5 such samples voted, parallel | 0.2175 | 83.7 s | 83.7 s |
| 5 samples in sequence | 0.2175 | 418.5 s | 418.5 s |

Thinking multiplies cost by about 12 and time to first token by over 100. The input bill does not change: **reasoning cost is output cost**, so prompt caching barely helps. Voting also removes streaming.

---

## 10. When to Use One, and When It Is Waste

If a right answer is worth `V` and a wrong one costs `E`, the expensive setup pays when the accuracy gain times `V + E` exceeds the extra cost.

```python
def break_even_gain(extra_cost, value_right, cost_wrong):
    """Accuracy gain (as a fraction) needed for the extra per-request cost to pay for itself."""
    return extra_cost / (value_right + cost_wrong)
```

With section 9's extra 0.04 units: a field extraction worth 0.05 when right and costing 0.05 when wrong needs a 40-point gain, impossible from a plain model already at 97%. A code-change plan where a wrong answer costs 5 units needs under 1 point. Latency is a separate gate: no gain justifies 80 seconds in an autocomplete box.

| Use reasoning or higher effort | Do not |
|---|---|
| Multi-step math, algorithm design, proofs | Extraction, classification, routing |
| Code changes that must pass tests; debugging | Fact lookup, or answers retrieval already returns |
| Planning with many constraints | Reformatting, simple translation, short summaries |
| Agent steps that decide what to do next | Steps that only read a tool result (Anthropic: these can skip thinking) |
| Batch jobs where minutes are fine | Interactive paths with a seconds budget |

The usual design is a router: low effort by default, escalate on task type, low confidence or a failed check (Lesson 09 section 6).

---

## 11. How Prompting Changes, and How to Evaluate

**Prompting.** Give "a clear goal, strong constraints, and an explicit output contract" without prescribing every step, and say what counts as done and how the model should verify its work (OpenAI's guide). Use effort for cost and latency, not as the fix for quality. Anthropic says to lower effort before prompt-based steering, and its steering page reports that on some of its models an instruction to answer directly did not stop the model from thinking. If you vote or verify, demand the final answer in a fixed field so code can compare samples (Lesson 26's parser warning applies). In tool loops, pass thinking blocks back unmodified when the vendor asks (Anthropic does); preserved thinking is billed as input.

**Evaluation** adds three things to the Lesson 08 harness. First, **report accuracy at a stated spend**: tokens per question from the usage fields, samples per question, and the selection method (single, majority of k, best-of-n with which verifier). Second, **estimate pass@k without bias**: draw `n` samples per question, count `c` right, and compute the chance a random size-`k` subset contains a right one.

```python
from math import comb

def pass_at_k(n, c, k):
    """Unbiased estimate of pass@k from n samples per question of which c are right: 1 - C(n-c, k) / C(n, k)."""
    if not (0 <= c <= n and 1 <= k <= n):
        raise ValueError("need 0 <= c <= n and 1 <= k <= n")
    return 1.0 - comb(n - c, k) / comb(n, k)

def standard_error(acc, questions):
    """Binomial standard error of an accuracy measured on `questions` independent items."""
    return (acc * (1 - acc) / questions) ** 0.5
```

`C(n - c, k) / C(n, k)` is the share of size-`k` subsets with no right sample. With 20 samples and 2 right, pass@1 is 0.10 and pass@10 is 0.763; plugging `c/n` into `1 - (1 - c/n) ** k` gives 0.651 and is biased. Checking only the first `k` samples is unbiased but ignores the other `n - k`, so it is noisier; the formula averages that check over every size-`k` subset. Keep pass@k (can it ever solve it?) apart from pass@1 or majority-of-k (what users get). Third, **know your noise**: at 70% on 200 questions the standard error is 3.2 points, so a 3-point gap between effort levels is noise; on 1,000 questions it is 1.4. Long chains are still sampled, so repeat runs (Lesson 09 section 3).

---

## 12. Pitfalls Checklist

1. Reasoning or high effort on extraction, classification or routing: many times the cost, no measured gain.
2. An output cap sized for the answer only, giving empty or cut-off responses that were still billed.
3. Voting where the most common answer is wrong, and reporting the average as a gain.
4. Treating votes as independent; a shared mistake survives any number of samples.
5. Raising `n` past the point where the verifier's precision caps accuracy.
6. Comparing settings without tokens per question, samples and selection method.
7. Reporting pass@k as the accuracy users get.
8. Ignoring time to first token, which hidden thinking delays (a user feels this as a hang).
9. Changing effort per request and silently losing the prompt cache.
10. Presenting a toy curve or one benchmark gain as a law.

---

## Drills

1. Define a reasoning model in one sentence. How was R1-Zero rewarded, and what problems does the paper report?
2. Right 0.4, four wrong answers at 0.15: does voting help? And with wrong answers 0.45 and 0.15?
3. With `p = 0.6`, one wrong answer, `rho = 0.5`: what is the best any number of votes reaches, and why?
4. Verifier `tpr 0.9`, `fpr 0.3`, `p = 0.3`: what does best-of-n approach, and how would you go higher?
5. Why does the best split at 32,000 tokens use 8 chains of 4,000 rather than one of 32,000? Compare a 4k chain's chance of being right with each wrong answer's.
6. Name each vendor's thinking-token usage field. What happens when the cap is too small, and are the thinking tokens still billed?
7. In the section 9 model, why does time to first token grow far more than total time, relatively?
8. Twenty samples, three right: compute pass@1 and pass@5 with `pass_at_k`. Why average over all subsets instead of checking only the first five samples?

## Homework

1. Run `plurality_accuracy` for `k` from 1 to 41 on three answer distributions of your own; mark where voting hurts.
2. Replace `chain_accuracy` with a curve you measure (50 GSM8K-style problems, three effort settings, tokens from the usage field) and rerun `best_allocation`.
3. Extend `best_of_n_accuracy` to a scoring verifier (pick the highest score) and simulate it against the yes/no ceiling.
4. Add thinking tokens, time to first token, samples per question and a standard error column to your Lesson 08 harness; gate a change only beyond two standard errors.
5. Build a router choosing low or high effort; compare cost per correct answer on 100 mixed requests against always-low and always-high.

---

## Sources

All read 2026-12-08.

- Wang et al., "Self-Consistency Improves Chain of Thought Reasoning in Language Models" (arXiv 2203.11171), abstract and most of the HTML text.
- Lightman et al., "Let's Verify Step by Step" (arXiv 2305.20050), abstract and HTML text.
- DeepSeek-AI, "DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning" (arXiv 2501.12948 v2, revised 4 Jan 2026; v1 is 22 Jan 2025), abstract and the first part of the current HTML text: R1-Zero's RL-only training and rewards, growing thinking time, the AIME 2024 figures (taken from v2; v1 may report them differently), the reward-hacking reason. Later sections were not read.
- Anthropic docs, "Extended thinking" and "Steering thinking" (platform.claude.com/docs/en/build-with-claude/extended-thinking and .../thinking-steering-and-cost): budget rules, effort, caps, caching, billing, usage field, steering (including the answer-directly note).
- OpenAI, "Reasoning models" guide (developers.openai.com/api/docs/guides/reasoning): effort, billing, caps, the 25,000-token reserve, incomplete responses, usage field, prompting advice.
- Google, "Thinking" (aistudio.google.com/docs/thinking, redirected from ai.google.dev): `thinking_level`, billing, usage field, behaviour at the cap.

No vendor price is used; the cost model uses abstract units.

## Further reading (not consulted)

The Codex paper (Chen et al., 2021), the usual citation for the pass@k estimator derived in section 11; tree search at inference; compute-optimal test-time scaling studies.

*Last reviewed: 2026-12-08.*
