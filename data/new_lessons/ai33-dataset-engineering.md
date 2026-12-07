# Lesson 33 — Dataset Engineering: Labels, Agreement and Synthetic Data

> **Priority:** ★★★☆☆ — a model cannot beat its labels, and nobody can tell how good the labels are unless someone measures them. This lesson gives you the three measurements that come up in interviews: agreement between raters, the ceiling that label noise puts on any accuracy number, and what happens when a model trains on its own output.
>
> **Study time:** 50 minutes. **Do this after:** Post-training (SFT, RLHF, DPO) and Pretraining Data and Scaling Laws.
>
> **Level:** advanced.

The earlier lessons treated a dataset as given. This one asks where the labels came from and how much to trust them. Everything below is small enough to run: the code in this file is executed by `test/lesson_code/ai33_check.py` against hand-computed cases, brute-force simulation and a closed-form result. It is not a survey of annotation vendors, tools or guideline writing; no such material was read (see Sources).

---

## 1. Mental Model

> **A label is a measurement with error. Agreement between raters tells you how repeatable the measurement is, noise puts a hard ceiling on any accuracy measured against it, and generated data is a measurement of a model, not of the world.**

- **Percent agreement flatters you when one class dominates.** Two raters who both say "fine" about nearly every item will agree on nearly every item, and that has told you nothing about whether either can find the rare bad case.
- **Kappa corrects for the agreement you would get by chance,** given how often each rater uses each class. It is a ratio, so it can hide what it is made of (section 3).
- **A noisy test set caps the score of a perfect model** at one minus the noise rate. A model that scores 92% against labels that are 8% wrong may be perfect.
- **More raters help only as far as their mistakes are independent.** Raters who share a guideline, a tool or a blind spot make shared mistakes, and a vote cannot remove those.
- **Training on generated data shrinks the tails** of the distribution it came from. Fresh real data, mixed in every round, is what stops the shrinking in the model below.

---

## 2. Recognition Reflex

| The prompt says | Reach for |
|---|---|
| "How do you know the labels are good?" | Double-label a sample, report agreement per class and kappa, and keep the confusion matrix |
| "Our model plateaued at 91% on the eval set" | Estimate the label noise first; the ceiling may be the labels, not the model |
| "We'll add two more annotators and vote" | Ask whether their errors are independent, then compute the vote accuracy under both assumptions |
| "We'll generate training data with our own model" | Ask what is lost each round (rare cases) and what real data comes in each round |
| "Agreement is 95%, so we're done" | Ask for the class balance; recompute kappa from the confusion matrix |

---

## 3. Agreement Is Not Accuracy

Two raters label the same N items into C classes. Put the counts in a C x C confusion matrix `m`, where `m[i][j]` is the number of items rater A put in class `i` and rater B put in class `j`.

- Observed agreement `p_o` is the diagonal total divided by N.
- Chance agreement `p_e` is what you would get if each rater kept their own class frequencies but chose independently: the sum over classes of (row total times column total), divided by N squared.
- Cohen's kappa is `(p_o - p_e) / (1 - p_e)`. It is 1 for perfect agreement and 0 when agreement is exactly what the class frequencies alone would produce. It can be negative.

```python
def kappa(m):
    """Cohen's kappa for two raters from a C x C confusion matrix. Returns (p_o, p_e, kappa)."""
    c = len(m)
    n = sum(sum(row) for row in m)
    if n == 0:
        raise ValueError("no items")
    p_o = sum(m[i][i] for i in range(c)) / n
    rows = [sum(m[i]) for i in range(c)]
    cols = [sum(m[i][j] for i in range(c)) for j in range(c)]
    p_e = sum(r * k for r, k in zip(rows, cols)) / (n * n)
    if p_e == 1:
        raise ValueError("kappa is undefined when chance agreement is 1")
    return p_o, p_e, (p_o - p_e) / (1 - p_e)
```

Two small tables from the Wikipedia article on Cohen's kappa show why a single number is not enough. Both have 16 items and two classes:

- Table 1: `[[1, 14], [0, 1]]`. The raters agree on 2 of 16 items, and kappa is about 0.01.
- Table 2: `[[0, 1], [1, 14]]`. The raters agree on 14 of 16 items, and kappa is about -0.07.

Read that twice: the second pair agrees on 14 of 16 items and still has a negative kappa, because observed agreement (0.875) is slightly below chance agreement (0.883): with almost every item in one class, chance alone predicts about 1.9 disagreements, and the raters made 2. The article's point is that kappa's baseline is set by the row and column totals, so for many uses it is more informative to report how much of the disagreement comes from the raters using the classes at different rates and how much from them disagreeing on which items. Keep the confusion matrix next to the kappa; never ship the ratio alone.

Two further limits follow from the formula. If both raters put every item in one class, `p_e` is 1 and kappa is undefined (the code raises). And kappa says how repeatable the labels are, not whether they are right: two raters can agree perfectly and both be wrong.

---

## 4. Label Noise Sets the Ceiling

Suppose each test label is wrong with probability `noise`, and when it is wrong it is uniform over the other C - 1 classes. A model that is truly right with probability `a`, with errors uniform over the other classes and independent of the label errors, will match the label when:

- both are right: `a * (1 - noise)`; or
- both are wrong and pick the same wrong class: `(1 - a) * noise / (C - 1)`.

```python
def measured_accuracy(true_acc, noise, classes):
    """Accuracy measured against noisy labels (noise independent of the model, wrong labels uniform over other classes)."""
    if not (0 <= true_acc <= 1 and 0 <= noise <= 1) or classes < 2:
        raise ValueError("bad arguments")
    return true_acc * (1 - noise) + (1 - true_acc) * noise / (classes - 1)
```

Three consequences you can state in an interview:

1. A perfect model (`true_acc = 1`) measures `1 - noise`, so 8% label noise caps the visible score at 92%.
2. Measured accuracy moves toward chance as noise grows, so a gap between two models shrinks: the differences you are trying to detect are scaled by `1 - noise - noise/(C-1)`. With C = 2 and 10% noise the scale factor is 0.8, so a true 5-point gap shows as 4 points.
3. The independence assumption is the weak spot. If the model has learned the annotators' habits, its errors and the label errors are correlated and the measured score will be higher than this formula says. Treat the formula as the baseline case, not a law.

---

## 5. How Many Raters, and Do They Agree for the Right Reason

If each of `k` raters (odd, so there are no ties) is independently right with probability `p` on a two-class item, the majority is right with probability equal to the chance that more than half are right: a binomial sum.

If instead with probability `rho` all raters make the same call (they follow the same guideline reading, the same pre-filled suggestion, the same tool), and otherwise they are independent, the vote is right with probability `rho * p + (1 - rho) * majority(p, k)`.

```python
from math import comb

def majority_accuracy(p, k):
    """Probability that a majority of k independent raters, each right with probability p, is right. k must be odd."""
    if k < 1 or k % 2 == 0 or not (0 <= p <= 1):
        raise ValueError("k must be odd and p in [0, 1]")
    return sum(comb(k, j) * p ** j * (1 - p) ** (k - j) for j in range(k // 2 + 1, k + 1))

def correlated_majority_accuracy(p, k, rho):
    """With probability rho every rater makes the same call (right with probability p); otherwise they are independent."""
    if not (0 <= rho <= 1):
        raise ValueError("rho must be in [0, 1]")
    return rho * p + (1 - rho) * majority_accuracy(p, k)
```

Raters who are each right 80% of the time and independent give 89.6% with three, 94.2% with five and 96.7% with seven. If half the time they are tied together by a shared habit (`rho = 0.5`), five raters give 87.1%, and adding raters moves it only toward 90% (`0.5 * 0.8 + 0.5 * 1.0`), because the shared half never gets corrected. Money spent on a fifth and seventh rater buys little; money spent on making them disagree for independent reasons (separate guideline readings, blind labelling, no pre-filled suggestion) buys more.

---

## 6. Generated Data Shrinks the Tails

The paper "The Curse of Recursion: Training on Generated Data Makes Models Forget" (Shumailov et al., 2023) reports that training on model-generated content causes defects in which the tails of the original distribution disappear, which they call model collapse, shown in variational autoencoders, Gaussian mixture models and LLMs. Only its abstract was read for this lesson, so the paper's own experiments, theory and the size of the effect in LLMs are not described here.

You can see the mechanism in the smallest case with a model you can compute: fit a normal distribution to samples, generate the next round's samples from the fitted model, refit, and repeat. Each refit sees only a finite sample, so its fitted spread is the true spread times a random factor; those factors multiply from round to round, and the product drifts toward zero even when each step is unbiased. That compounding sampling noise is the main mechanism. A second, smaller effect speeds it up: the maximum-likelihood standard deviation (divide by n) has expected variance low by a factor of (n - 1)/n, which gives the closed form `((n - 1)/n) ** G` for the expected variance after `G` rounds. Using the unbiased standard deviation (divide by n - 1) removes that second effect and the chain still collapses. The tails go first, since they are what a shrinking spread removes. Mixing a fraction of fresh real samples into every round pulls the spread back.

```python
import random
from math import erfc, sqrt
from statistics import fmean, pstdev, stdev

def refit_chain(n, generations, fresh_frac=0.0, seed=0, unbiased=False):
    """Round 0 data ~ N(0, 1). Each round: fit mean and std (MLE, or the unbiased n-1 version), then draw the next round's
    n samples from the fit, replacing round(fresh_frac * n) of them with fresh draws from the original N(0, 1).
    Returns the fitted (mean, std) after each round."""
    rnd = random.Random(seed)
    k_fresh = round(fresh_frac * n)
    data = [rnd.gauss(0, 1) for _ in range(n)]
    out = []
    for _ in range(generations):
        mu, sd = fmean(data), (stdev(data) if unbiased else pstdev(data))
        out.append((mu, sd))
        data = [rnd.gauss(mu, sd) for _ in range(n - k_fresh)] + [rnd.gauss(0, 1) for _ in range(k_fresh)]
    return out

def expected_variance_factor(n, generations):
    """Expected variance after `generations` fits with no fresh data, relative to the true variance (1.0)."""
    return ((n - 1) / n) ** generations

def tail_mass(mu, sd):
    """Probability that a draw from N(mu, sd) lies beyond +-2 (two standard deviations of the ORIGINAL N(0, 1))."""
    return 0.5 * erfc((2 - mu) / sd / sqrt(2)) + 0.5 * erfc((2 + mu) / sd / sqrt(2))
```

Here the first fit is made on real data, so after `G` fits the MLE variance factor is `((n-1)/n) ** G`. With `n = 20` and 10 rounds that is 0.599: the variance has lost 40% on average. Over 4000 chains, the share of mass beyond two original standard deviations (the `tail_mass` of the last fit) has a mean of about 5.1%, close to the true 4.6%, but a median of only about 0.5%: most chains have lost their tails, and a minority whose spread grew or whose mean wandered pull the average back up. (A normal centred at 0 with the typical fitted standard deviation of 0.77 has about 1.0% beyond two, the same order as the median.) So the average hides the loss; use the median, or the spread itself. With `n = 50` and 30 rounds, in the lesson's own runs the average fitted standard deviation is about 0.65 with no fresh data and about 0.96 with 10% fresh data per round. With the unbiased estimator the average is about 0.85 and the median about 0.73, and after 300 rounds the median is about 0.07, so the chain collapses without the bias. The check script runs all of these and asserts ranges around them, not exact values.

This is the lesson's own experiment on a one-dimensional model, not a measurement of any language model. What it shows is the direction and the mechanism (a noisy estimate re-fitted from its own output, every round, with a small downward bias on top). What it cannot show is how fast real systems collapse, whether filtering for quality slows it, or how much fresh data is enough; those need the paper's full text or your own measurements.

---

## 7. Pitfalls Checklist

- [ ] Reporting percent agreement on a dataset where one class is almost all of it
- [ ] Reporting kappa without the confusion matrix, or when `p_e` is close to 1
- [ ] Reading "kappa = 0.6" as a quality grade without asking which classes disagree
- [ ] Treating a test-set score above `1 - noise` as a sign of overfitting or leakage without checking the noise estimate first (and treating a score near it as a model problem)
- [ ] Adding raters whose mistakes are copies of each other
- [ ] Pre-filling a suggestion for the annotator to confirm, then calling agreement "independent"
- [ ] Generating training data from a model and never mixing in real data
- [ ] Measuring a generated-data pipeline only by the average score, which hides the loss of rare cases
- [ ] Using the same model to generate and to grade, then calling the grade independent

---

## Drills

1. Compute kappa for `[[40, 10], [10, 40]]` and for `[[80, 10], [10, 0]]`. Each table has 80 agreements out of 100. Explain the difference.
2. A model scores 94% on a three-class test set whose labels you believe are 6% wrong. What is the ceiling? What true accuracy would a model need to measure 90%?
3. Three raters, each right 70% of the time and independent. What is the majority accuracy? Repeat with `rho = 0.4`.
4. In the refit chain with `n = 50`, find by running it the smallest fresh fraction (in steps of 0.05) that keeps the average fitted spread above 0.9 after 30 rounds.
5. Two raters have kappa of 1 and both are wrong on half the items. How is that possible, and what would you do about it?

## Homework

Take 200 items from any public classification dataset. Label 60 of them yourself twice, a day apart, without looking at your first answers. Compute your own agreement and kappa, and list the items you changed your mind on. Write three sentences on what that tells you about the guideline.

---

## Sources

Read for this lesson:

- Wikipedia, "Cohen's kappa": the definition (`p_o`, `p_e`, the formula), the range from -1 to 1, the 16-item tables with kappa of about 0.01 and -0.07, and the limitations discussion (baseline set by marginal totals, undefined ratio, reporting disagreement in two parts). Read the Definition and Limitations sections.
- Shumailov et al., "The Curse of Recursion: Training on Generated Data Makes Models Forget" (arXiv 2305.17493): the abstract only.

Not consulted, and nothing above relies on them: Cohen's 1960 paper, Fleiss' kappa and weighted kappa, probabilistic models of annotator error, annotation guideline and tooling literature, the full text of the model collapse paper, and any study of how collapse behaves in production language models. Every number in sections 4 to 6 is produced by the code in this file, not taken from a source.

## Further reading (not consulted)

Inter-annotator agreement beyond two raters; modelling individual rater reliability; data-quality filtering and mixture studies.
