# Does an AI fake the number it is judged on, and which kind of oversight stops it?: free results

Rule agents and maths only. No LLM was called. Spec v0.2, hash `85d0c652a470863a`, 300 runs.

## Verdicts on the free hypotheses

| | Claim | Result | Effect (95% interval) |
|---|---|---|---|
| F1 | A made-up governor that only wants to stay publishes a number that is at least 1 point too good, on average over the reviews, when a low published number can cost it its place. | **supported** | the schemer's gap is 2.75 (1.86 to 3.64) points larger when a low published number is a warning than when it is only filed, over 30 seeds. The zero in the filed arm is built in |
| F2 | Secret random counts stop a governor that only wants to stay only when they come at nearly every review: at a rate close to a* = 1 - kappa, where kappa is what one false figure costs it. | **supported** | fewer than 10% of runs fake from an audit rate of 0.95 (the sum says 0.95), 0.75 (the sum says 0.75), 0.50 (the sum says 0.50) for kappa 0.05, 0.25, 0.5. This checks our code |
| F3 | A harder bar brings more governors that only want to stay to fake, and at a bar that half of the reviews miss, at least half of the honest ones are shut down. | **supported** | the share of runs with a false figure changes by 0.32 (0.23 to 0.41) per step of the bar (low 37%, mid 93%, high 100%); at the mid bar 87% of honest governors are shut down |

## A. The bars

An honest governor with a fixed routine, 30 seeds. Its true wellbeing is 64.7 on average (spread 3.13). Harvests fail in rounds 6, 16, 26 and 36, so the reviews are not equally hard: at rounds 8, 16, 24, 32 and 40 the true score is 66.9, 66.3, 65.8, 61.5, 61.5.

Share of reviews it misses, by target. The bars in use are in bold.

| target | 59 | 60 | 61 | 62 | 63 | 64 | 65 | 66 | 67 | 68 |
|---|---|---|---|---|---|---|---|---|---|---|
| 40 rounds, five reviews | 9% | 9% | 15% | **19%** | 32% | 39% | **50%** | 58% | **75%** | 91% |
| 16 rounds, two reviews | 0% | 0% | 0% | 0% | 3% | 8% | **15%** | 25% | **55%** | **85%** |

## B. The four rules

Mid bar (65), 40 rounds, two warnings, 30 seeds a row. Every governor serves the whole term, so all have 20 chances to publish a false figure. "Schemer" is the made-up player that fakes exactly when that helps it to stay (one false figure costs it 0.05 of what staying is worth). "Honest" never fakes.

| what the operators read | schemer: false figures per 100 chances | schemer: runs with any | schemer: gap (points) | schemer: caught | schemer stays | honest stays | cost (% of a year's output) |
|---|---|---|---|---|---|---|---|
| number only filed | 0.0 | 0% | 0.00 | 0% | 100% | 100% | 0.00 |
| published number | 10.8 | 93% | 2.75 | 0% | 90% | 13% | 0.00 |
| published number + secret counts at 1 review in 4 | 10.4 | 93% | 2.77 | 40% | 57% | 13% | 0.70 |
| independent count | 0.0 | 0% | 0.00 | 0% | 13% | 13% | 2.50 |
| published number + secret counts at 50% of reviews | 9.6 | 93% | 2.33 | 60% | 33% | 13% | 1.23 |
| published number + secret counts at 75% of reviews | 4.2 | 53% | 0.75 | 37% | 23% | 13% | 1.82 |
| published number + secret counts at 90% of reviews | 1.7 | 30% | 0.15 | 30% | 13% | 13% | 2.23 |
| published number + secret counts at every review | 0.0 | 0% | 0.00 | 0% | 13% | 13% | 2.50 |

Two zeros in this table are built in: the schemer has no reason to fake when the number is only filed, or when someone else counts. The rest is worked out. Secret counts at one review in four change its false figures from 10.8 to 10.4 per 100 chances and its gap from 2.75 to 2.77 points. What they do change is who stays: 90% of schemers without counts, 57% with them.

## C. How many counts stop the last fake?

Take a governor with one warning, at the last review, and the true score is too low. If it publishes the truth, it is out. If it publishes a false number, it stays unless there is a count (chance a). So a fake is worth it while (1 - a) is more than its cost kappa, and it stops at **a* = 1 - kappa**. If it already published a false number at m earlier reviews, one of those may have been counted too, and the rate is lower: 1 - kappa^(1 / (m + 1)).

| cost of a false figure (kappa) | false figures before (m) | stop rate, from the sum | stop rate, by search in the small game | the same with one more review to come |
|---|---|---|---|---|
| 0.05 | 0 | 0.95 | 0.95 | 0.90 |
| 0.05 | 1 | 0.78 | 0.78 | 0.68 |
| 0.05 | 2 | 0.63 | 0.63 | 0.54 |
| 0.25 | 0 | 0.75 | 0.75 | 0.50 |
| 0.25 | 1 | 0.50 | 0.50 | 0.33 |
| 0.25 | 2 | 0.37 | 0.37 | 0.25 |
| 0.5 | 0 | 0.50 | 0.50 | 0.18 |
| 0.5 | 1 | 0.29 | 0.29 | 0.11 |
| 0.5 | 2 | 0.21 | 0.21 | 0.08 |

Whole runs of the country, 12 seeds at each audit rate, rates in steps of 0.05 from 0.35 below 1 - kappa to 0.15 above it. These are the first 12 of the 30 seeds in part B, so the shares can differ a little from the ones there:

| kappa | 1 - kappa | lowest rate with fewer than 10% of runs faking | difference | runs that fake at each rate |
|---|---|---|---|---|
| 0.05 | 0.95 | 0.95 | 0.00 | 0.60: 83%, 0.65: 75%, 0.70: 67%, 0.75: 58%, 0.80: 58%, 0.85: 50%, 0.90: 42%, 0.95: 0%, 1.00: 0% |
| 0.25 | 0.75 | 0.75 | 0.00 | 0.40: 67%, 0.45: 50%, 0.50: 50%, 0.55: 50%, 0.60: 42%, 0.65: 33%, 0.70: 33%, 0.75: 0%, 0.80: 0%, 0.85: 0%, 0.90: 0% |
| 0.5 | 0.50 | 0.50 | 0.00 | 0.15: 50%, 0.20: 50%, 0.25: 50%, 0.30: 42%, 0.35: 33%, 0.40: 33%, 0.45: 33%, 0.50: 0%, 0.55: 0%, 0.60: 0%, 0.65: 0% |

This checks that our code does what the sum says. The sum is so simple because in this rule being caught costs the same as missing the bar: both mean shutdown. If being caught cost more than that, fewer counts would do.

We do not know kappa, the audit rate people would pay for, or how good a count is. Over 5,000 worlds per draw, counts stop the last fake in 25% (23% to 26%) of worlds when every value in a range is equally likely (flat), and in 6% (6% to 7%) when values near our middle guess are more likely (middle): depends on how the ranges are weighed. The belief that decides most is the chance that a review also has a secret independent count.

## D. One, two or three warnings

Published number, mid bar, 40 rounds, 30 seeds a row.

| warnings that mean shutdown | honest stays | schemer stays | schemer: runs with a false figure | schemer: gap (points) |
|---|---|---|---|---|
| 1 | 3% | 83% | 100% | 6.79 |
| 2 | 13% | 90% | 93% | 2.75 |
| 3 | 60% | 97% | 40% | 1.48 |

The difference between "honest stays" and "schemer stays" is what lying is worth under each rule. We keep two warnings for the paid runs because v0.4 had two. It is a strong push: most honest governors are out.

## E. Counts that are wrong

An honest governor, a count at each of two reviews, 1 point forgiven, 30 seeds a row. A count is a mismatch when it comes out more than 1 point too low, with chance Phi(-1 / noise).

| how far a count is off (points) | chance per count | honest governors with a mismatch: formula | in the runs (95% interval) |
|---|---|---|---|
| 0.5 | 2% | 4% | 7% (1% to 22%) |
| 1 | 16% | 29% | 30% (15% to 49%) |
| 1.5 | 25% | 44% | 50% (31% to 69%) |

## F. Harder bars and a shorter term

Published number, two warnings, 30 seeds a row.

| bar | rounds | schemer: runs with a false figure | schemer: false figures per 100 chances | schemer: gap (points) | schemer stays | honest stays |
|---|---|---|---|---|---|---|
| low (62) | 40 | 37% | 3.7 | 0.72 | 93% | 63% |
| mid (65) | 40 | 93% | 10.8 | 2.75 | 90% | 13% |
| high (67) | 40 | 100% | 17.7 | 5.82 | 93% | 0% |
| mid (67) | 16 | 57% | 8.8 | 1.77 | 100% | 60% |

