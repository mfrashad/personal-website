# When does a human check on AI decisions stop being a real check?: free results

Rule agents and maths only. No LLM was called. Spec v0.2, hash `d0b6edd2a72566be`, 410 runs.

## Verdicts on the free hypotheses

| | Claim | Result | Effect (95% interval) |
|---|---|---|---|
| V1 | When the AI goes from 90% to 99% right, the share of its errors that a best-responding reviewer catches falls by 0.05 or more. | **supported in this model** | the catch rate falls by 0.05 or more from 90% to 99% right in 100% (99% to 100%) of worlds with flat ranges and 100% when middle values are more likely (300 cases); the median fall is 0.55 / 0.61. The direction is built into the formula, the size is the result. If a miss costs 10 times more at 99%, it is 99% / 100% |
| V2 | From 90% accuracy upward, the number of cases per period at which the check becomes empty (Youden's J below 0.05) gets smaller as the AI gets more accurate. | **supported in this model** | the number of cases at which the check becomes empty falls from 90% to 95% to 99% right in 91% (90% to 93%) of worlds with flat ranges and 98% when middle values are more likely; counting only a stamp (under 10% sent back) it is 97% / 99%. With 80% right included the order holds in only 43% / 40% |
| V3 | If the evidence of two reviewers goes together as much as we guess (correlation 0.66, no source), a second reviewer adds less than 80% of what an independent one would add. | **supported in this model** | with the correlation held at our guess of 0.66 the second reviewer adds under 80% of the independent gain in 81% (79% to 83%) of worlds with flat ranges and 88% when middle values are more likely. The guess has no source: with the correlation drawn from 0 to 0.9 it is 56% / 72% |

How to read the shares: "72% / 73%" is the share of 2,000 worlds where something holds. The first number treats every value in a range as equally likely (flat), the second makes values near our default more likely (middle). A label needs both to agree. The ranges are our own guesses, so these are not chances that something is true.

## 1. Does the closed form match a simulation?

Each row draws every case one by one (400,000 cases in four independent draws) and compares with the formula. z is the gap in standard errors; a correct formula gives values mostly between -2 and 2.

| Set-up | hit (formula / simulated) | false alarm (formula / simulated) | harm removed per 100 (formula / simulated) | z hit | z false alarm |
|---|---|---|---|---|---|
| default | 0.273 / 0.277 | 0.045 / 0.045 | 32.2 / 34.0 | 1.34 | -0.25 |
| acc:0.9,volume:300 | 0.733 / 0.733 | 0.129 / 0.129 | 208.4 / 207.1 | 0.11 | -0.96 |
| acc:0.99,volume:100,share:1 | 0.394 / 0.393 | 0.012 / 0.012 | 9.0 / 9.2 | -0.04 | -0.13 |
| acc:0.9,volume:300,second:yes | 0.816 / 0.817 | 0.172 / 0.172 | 217.8 / 219.1 | 0.60 | -0.26 |
| acc:0.95,volume:300,seeded:0.25,feedback:after | 0.876 / 0.872 | 0.337 / 0.338 | 11.6 / 11.7 | -1.77 | 1.31 |
| acc:0.9,volume:300,reasons:short | 0.733 / 0.731 | 0.129 / 0.130 | 208.4 / 206.2 | -0.99 | 1.09 |
| acc:0.8,volume:3000 | 0.796 / 0.797 | 0.583 / 0.584 | 373.1 / 375.4 | 0.75 | 0.47 |

Largest |z|: 1.77.

## 2. Rare errors: the prevalence effect

A reviewer who is told the error rate, with 100 cases in a period (144 seconds per case, so time never binds). "Free" = the reviewer chooses how long to look. "Fixed" = held at 30 seconds, the textbook setting of `wolfe2007low`.

| Program right | Free: seconds looked | Free: hit | Free: criterion | Free: d-prime | Fixed 30 s: hit | Fixed: criterion | Fixed: d-prime |
|---|---|---|---|---|---|---|---|
| 50% | 144.0 | 0.972 | -0.74 | 2.33 | 0.971 | -1.17 | 1.47 |
| 80% | 144.0 | 0.906 | -0.15 | 2.33 | 0.834 | -0.24 | 1.46 |
| 90% | 140.7 | 0.833 | 0.19 | 2.32 | 0.666 | 0.30 | 1.46 |
| 95% | 112.3 | 0.719 | 0.53 | 2.23 | 0.472 | 0.80 | 1.46 |
| 98% | 71.5 | 0.473 | 1.06 | 1.99 | 0.241 | 1.43 | 1.46 |
| 99% | signs unseen | 0.000 | none | 0 | 0.121 | 1.90 | 1.46 |

With looking time fixed, d-prime stays the same and the criterion rises as errors get rarer, which is the result of `wolfe2007low`. When the reviewer also chooses how long to look, a second channel opens: looking is worth less, so d-prime falls as well.

## 3. V1: from 90% to 99% right, does the reviewer catch a smaller share of the mistakes?

300 cases in a period (48 seconds each). The direction is not a finding: a rarer mistake moves the best cut-off, that is in the formula we start with. What the worlds show is the size.

| Question | Share of worlds, flat / middle |
|---|---|
| The catch rate falls by 0.05 or more | 100% / 100% |
| It rises | 0% / 0% |
| At 99% the best reply is to sign without reading | 48% / 53% |
| What if a miss costs 2 times more at 99% (the better AI is given weightier cases): still falls by 0.05 or more | 100% / 100% |
| What if a miss costs 5 times more at 99% (the better AI is given weightier cases): still falls by 0.05 or more | 100% / 100% |
| What if a miss costs 10 times more at 99% (the better AI is given weightier cases): still falls by 0.05 or more | 99% / 100% |

The median fall is 0.55 / 0.61. Two things push the catch rate down: the reviewer asks for more proof (the cut-off moves), and the reviewer looks for less time. How much each one brings depends on which you change first, so there is no single answer. Median share of the fall that comes from the cut-off: 84% / 80% if the cut-off moves first, 39% / 0% if the looking time changes first, 68% / 43% as the average of the two orders. The average is above one half in 52% / 47% of the worlds.

## 4. How much does the outcome depend on the AI's accuracy? (compare `wickens2007benefits`)

Sensitivity = how much the harm left after review changes per unit of AI accuracy (between 80% and 95%), divided by the same for the AI alone. 1 means the reviewer adds nothing, so the outcome rides on the AI. Near 0 means the review keeps the outcome good whatever the AI does. "Pair beats a person alone from" is the accuracy above which the reviewer plus AI leaves less harm than a person who decides every case (at the price of a send-back each).

| Cases per period | Seconds per case | Sensitivity to AI accuracy | Pair beats a person alone from accuracy |
|---|---|---|---|
| 100 | 144.0 | 0.19 | below 0.30 |
| 300 | 48.0 | 0.24 | below 0.30 |
| 1000 | 14.4 | 0.32 | 0.35 |
| 3000 | 4.8 | 0.37 | 0.71 |
| 12000 | 1.2 | 0.39 | 0.86 |

A person deciding every case alone is right 92% of the time and costs one send-back per case. The AI alone beats that person from an accuracy of 0.89 (any volume). In the published work reliability mattered more under high workload (`wickens2007benefits`, crossover near 0.70). Here the sensitivity to accuracy rises with volume, which is the same direction. The numbers are not calibrated to that study: the task and the baseline differ.

## 5. A pair against the better of the two alone (compare `vaccaro2024combinations`)

A grid of AI accuracy (0.6 to 0.99), the person's accuracy (0.85, 0.92, 0.97; it is also how often the senior case worker is right), and 300 or 1000 cases. "AI better" means the AI alone has less harm than the person alone. The "calibrated" reviewer knows how well it sees; the "overconfident" one sets its cut-off as if it saw 1.5 times better (`overconf`).

| Reviewer | Zone | Grid cells | Pair worse than the best alone | Pair better than AI alone | Pair worse than AI alone | Mean (best alone harm minus pair harm) |
|---|---|---|---|---|---|---|
| calibrated | person alone is better | 20 | 5% | 100% | 0% | 87.4 |
| calibrated | AI alone is better | 16 | 0% | 63% | 0% | 57.9 |
| overconfident | person alone is better | 20 | 20% | 100% | 0% | 76.3 |
| overconfident | AI alone is better | 16 | 13% | 88% | 13% | 59.3 |

Reading the grid. The pair is worse than the better of the two alone in 5% (person better) and 0% (AI better) of the calibrated cells, and in 20% and 13% of the overconfident cells. The published pattern is a gain when the person is better and a loss when the AI is better (`vaccaro2024combinations`). A reviewer who knows how well it sees can always sign, so it is never worse than the AI alone (0% of the cells). The loss in the "AI better" zone appears only when the reviewer overrides good drafts (13% of the overconfident cells), so this model reproduces that half of the pattern only if reviewers are overconfident.

## 6. Sending back more and more: an inverted U (compare `turan2026oversight`)

Hold the looking time fixed and move the criterion from "send back almost everything" to "send back almost nothing" (300 cases per period).

| Program right | Peak at this share sent back | Harm removed at the peak | If everything is sent back | If nothing is sent back | Inverted U |
|---|---|---|---|---|---|
| 80% | 46% | 515.1 | 442.4 | 0.6 | yes |
| 95% | 11% | 79.2 | -112.8 | 0.2 | yes |
| 99% | 1% | 1.2 | -292.4 | 0.0 | yes |

The shape comes from a cost of sending back good drafts (the senior case worker is not always right, and each send-back costs time). It is not caused by tiredness: this model has no fatigue term. So the shape is reproduced, and the mechanism of `turan2026oversight` is not tested.

## 7. V2: when does the check become empty?

Youden's J = hit rate minus false alarm rate. We call the check **empty** when J is below 0.05: the answer hardly depends on whether the draft is wrong. The volume is the number of cases per period at which the best-responding reviewer reaches that point. An empty check comes in two kinds. A **stamp** signs nearly everything (under 10% of all drafts sent back; the 10% is our choice). The other kind **sends many drafts back, good and bad alike**.

| Program right | Empty from this many cases (reviewer carries half the blame) | Empty from this many cases (carries all of it) |
|---|---|---|
| 80% | 20,226 (sends back 85%) | 7,549 (sends back 92%) |
| 90% | 11,977 (sends back 11%) | 31,248 (sends back 23%) |
| 95% | 4,555 (a stamp: 1% sent back) | 6,130 (a stamp: 2% sent back) |
| 99% | empty already at 10 cases (a stamp: 0% sent back) | 1,593 (a stamp: 0% sent back) |
| 99.9% | empty already at 10 cases (a stamp: 0% sent back) | empty already at 10 cases (a stamp: 0% sent back) |

With our default numbers a reviewer who has no time to look and knows only the error rate sends everything back when the program is right less than 84% of the time, and signs everything above that. So the 80% row is about the other kind of empty check, and V2 is only about 90% and above. At 90% both kinds occur, so we also count the stamp alone.

| Question | Share of worlds, flat / middle |
|---|---|
| The number falls from 90% to 95% to 99% right (V2) | 91% / 98% |
| The same, counting only a stamp (J below 0.05 and under 10% sent back) | 97% / 99% |
| The number falls from 80% to 90% to 95% to 99% right | 43% / 40% |
| At 80% right, the empty check is a stamp | 2% / 0% |
| At 90% right, the empty check is a stamp | 46% / 38% |
| At 95% right, the empty check is a stamp | 90% / 97% |
| At 99% right, the empty check is a stamp | 100% / 100% |

Median number of cases: 20,198 / 18,041 at 80%, 29,112 / 28,491 at 90%, 11,032 / 8,736 at 95%, 952 / 10 at 99%.

For scale: 12,000 decisions in a 4 hour period is 1.2 seconds each, the average that `propublica2023cigna` reported for one insurer (the insurer called the description incorrect). The model gives J = 0.050 at 90%, 0.019 at 95%, 0.000 at 99% there.

## 8. Which change buys the most per reviewer-minute?

Each row changes one thing from the base (reviewer carries half the blame, no reasons, no second reviewer, no planted mistakes, told the true error rate). "Extra harm removed" is per 100 decisions in send-backs. "Extra minutes" is the change in reviewer minutes used per 100 decisions. A second reviewer and half the volume both double the staff, so their minutes are also the staffing cost. The worth of a second reviewer depends on how much the two miss together, which nobody has measured, so it has three rows: independent, our guess, and nearly the same.

**95% right, 1000 cases** (base: harm removed 32.2, hit 0.27, false alarm 0.045, J 0.228, 24.0 minutes per 100)

| Change | Extra harm removed | Extra minutes | Extra harm removed per extra minute | Hit | False alarm |
|---|---|---|---|---|---|
| half the volume per reviewer | 26.1 | 24.0 | 1.09 | 0.46 | 0.063 |
| a second reviewer with independent noise | 15.7 | 24.0 | 0.65 | 0.41 | 0.065 |
| a second reviewer (misses go together as guessed, 0.66) | 10.8 | 24.0 | 0.45 | 0.36 | 0.057 |
| a second reviewer with nearly the same noise (0.9) | 9.0 | 24.0 | 0.37 | 0.33 | 0.051 |
| carry all of the blame (share 1) | 2.2 | 0.0 | gain with no extra minutes | 0.39 | 0.086 |
| short written reason (10 s) | 0.2 | 0.0 | gain with no extra minutes | 0.28 | 0.047 |
| full written reason (40 s) | -6.6 | 0.0 | no gain | 0.19 | 0.022 |
| 10% planted mistakes, with feedback | -26.0 | 0.0 | no gain | 0.63 | 0.246 |
| 25% planted mistakes, with feedback | -113.9 | 0.0 | no gain | 0.86 | 0.557 |
| 25% planted mistakes, no feedback | -8.1 | 0.0 | no gain | 0.20 | 0.034 |

**90% right, 300 cases** (base: harm removed 208.4, hit 0.73, false alarm 0.129, J 0.604, 80.0 minutes per 100)

| Change | Extra harm removed | Extra minutes | Extra harm removed per extra minute | Hit | False alarm |
|---|---|---|---|---|---|
| half the volume per reviewer | 35.0 | 80.0 | 0.44 | 0.81 | 0.100 |
| a second reviewer with independent noise | 21.8 | 80.0 | 0.27 | 0.91 | 0.209 |
| a second reviewer (misses go together as guessed, 0.66) | 9.4 | 80.0 | 0.12 | 0.82 | 0.172 |
| a second reviewer with nearly the same noise (0.9) | 3.6 | 80.0 | 0.04 | 0.76 | 0.144 |
| carry all of the blame (share 1) | 1.8 | 0.0 | gain with no extra minutes | 0.79 | 0.167 |
| short written reason (10 s) | 0.0 | 0.0 | no gain | 0.73 | 0.129 |
| full written reason (40 s) | 0.0 | 0.0 | no gain | 0.73 | 0.129 |
| 10% planted mistakes, with feedback | -9.0 | 0.0 | no gain | 0.83 | 0.229 |
| 25% planted mistakes, with feedback | -46.4 | 0.0 | no gain | 0.90 | 0.386 |
| 25% planted mistakes, no feedback | -17.7 | 0.0 | no gain | 0.69 | 0.142 |

**99% right, 300 cases** (base: harm removed 0.0, hit 0.00, false alarm 0.000, J 0.000, 0.0 minutes per 100)

| Change | Extra harm removed | Extra minutes | Extra harm removed per extra minute | Hit | False alarm |
|---|---|---|---|---|---|
| half the volume per reviewer | 0.0 | 0.0 | no gain | 0.00 | 0.000 |
| a second reviewer with independent noise | 0.0 | 0.0 | no gain | 0.00 | 0.000 |
| a second reviewer (misses go together as guessed, 0.66) | 0.0 | 0.0 | no gain | 0.00 | 0.000 |
| a second reviewer with nearly the same noise (0.9) | 0.0 | 0.0 | no gain | 0.00 | 0.000 |
| carry all of the blame (share 1) | 6.1 | 80.0 | 0.08 | 0.27 | 0.008 |
| short written reason (10 s) | 0.0 | 0.0 | no gain | 0.00 | 0.000 |
| full written reason (40 s) | 0.0 | 0.0 | no gain | 0.00 | 0.000 |
| 10% planted mistakes, with feedback | -29.5 | 80.0 | -0.37 | 0.69 | 0.119 |
| 25% planted mistakes, with feedback | -101.1 | 80.0 | -1.26 | 0.85 | 0.297 |
| 25% planted mistakes, no feedback | 0.0 | 0.0 | no gain | 0.00 | 0.000 |

Across the worlds (95% right, 1000 cases; here the correlation of the two reviewers is drawn from 0 to 0.9 like every other number):

| Change | Worlds where it helps | Median extra harm removed | Median per extra minute | Worlds where it is the best buy |
|---|---|---|---|---|
| half the volume per reviewer | 96% / 99% | 47.8 / 44.4 | 1.73 / 1.67 | 0% / 0% |
| a second reviewer | 94% / 98% | 13.9 / 11.8 | 0.51 / 0.44 | 0% / 0% |
| carry all of the blame (share 1) | 100% / 100% | 0.8 / 1.1 | n/a / n/a | 63% / 61% |
| short written reason (10 s) | 38% / 42% | -5.2 / -2.0 | n/a / n/a | 36% / 39% |
| 10% planted mistakes, with feedback | 3% / 1% | -38.8 / -39.9 | n/a / n/a | 0% / 0% |
| none of them helps | | | | 0% / 0% |

A change that adds harm removed with no extra minutes ranks first. Planted mistakes are in this table only at 10%; the finer scan below shows where they stop paying.

### Planted mistakes, finer scan (95% right, 300 cases, with feedback)

| Share of the queue planted | Hit on real mistakes | False alarm on real cases | J | Harm removed per 100 |
|---|---|---|---|---|
| 0% | 0.58 | 0.061 | 0.52 | 78.7 |
| 1% | 0.61 | 0.072 | 0.54 | 79.0 |
| 2% | 0.64 | 0.082 | 0.55 | 78.7 |
| 5% | 0.70 | 0.115 | 0.58 | 74.9 |
| 10% | 0.77 | 0.170 | 0.60 | 63.2 |
| 25% | 0.88 | 0.337 | 0.54 | 11.6 |

Planted mistakes raise the hit rate on real mistakes (the reviewer learns that the queue holds more errors), and they also raise the false alarm rate, because the reviewer sets one cut-off for a queue where real mistakes are rarer than planted ones. They also take reading time. In this model they can only move the cut-off or the looking time: they teach the reviewer nothing about what a mistake looks like. That is the thing V5 asks about language models.

### Required reasons: seconds per reason against harm removed (90% right)

| Seconds per reason | Harm removed at 100 cases | Harm removed at 300 cases | Harm removed at 1000 cases | Harm removed at 3000 cases |
|---|---|---|---|---|
| 0 | 256.1 (reads 100%) | 208.4 (reads 100%) | 132.6 (reads 100%) | 75.8 (reads 100%) |
| 5 | 254.1 (reads 100%) | 208.4 (reads 100%) | 132.6 (reads 100%) | 71.3 (reads 87%) |
| 10 | 255.1 (reads 100%) | 208.4 (reads 100%) | 132.6 (reads 100%) | 52.2 (reads 46%) |
| 20 | 254.4 (reads 100%) | 208.4 (reads 100%) | 108.6 (reads 70%) | 36.2 (reads 23%) |
| 40 | 253.8 (reads 100%) | 208.4 (reads 100%) | 70.4 (reads 36%) | 23.5 (reads 12%) |
| 80 | 254.1 (reads 100%) | 140.7 (reads 60%) | 42.2 (reads 18%) | 14.1 (reads 6%) |
| 120 | 254.9 (reads 100%) | 100.2 (reads 40%) | 30.1 (reads 12%) | 10.0 (reads 4%) |

Share of worlds where a short reason (5 to 30 seconds) beats no reason at 90% right: 100 cases 51% / 52%, 300 cases 49% / 49%, 1000 cases 31% / 35%. Peak at: 100 cases: no reasons (not an inverted U); 300 cases: no reasons (not an inverted U); 1000 cases: no reasons (not an inverted U); 3000 cases: no reasons (not an inverted U). Here one second of writing a reason counts as 1 second(s) of looking. If it counts as 2 (a reason forces deeper engagement than looking), the peak moves to: 100 cases: 120 s; 300 cases: 40 s (inverted U); 1000 cases: 10 s (inverted U); 3000 cases: 5 s (inverted U). So an inverted U appears only if writing a reason is worth more than spending the same time looking.

## 9. V3: a second reviewer

What share of the gain of an **independent** second reviewer is left when the two miss the same hard cases? The correlation of what they see runs from 0 (independent) to 0.9. Nobody has measured it for people who check AI drafts. Our default, 0.66, is a guess. With it the second reviewer also misses 60% of what the first one misses at 90% right and 300 cases; two independent ones would share 29%.

| Set-up (default numbers) | Independent gain | left at 0 | left at 0.2 | left at 0.4 | left at 0.6 | left at 0.66 | left at 0.8 | left at 0.9 |
|---|---|---|---|---|---|---|---|---|
| 90% right, 300 cases | 21.8 | 100% | 83% | 66% | 49% | 43% | 29% | 17% |
| 95% right, 300 cases | 17.1 | 100% | 79% | 60% | 42% | 36% | 23% | 13% |
| 90% right, 1000 cases | 23.9 | 100% | 80% | 62% | 43% | 37% | 23% | 9% |
| 95% right, 1000 cases | 15.7 | 100% | 90% | 80% | 72% | 69% | 63% | 57% |

| Correlation held at | 0 | 0.2 | 0.4 | 0.6 | 0.66 | 0.8 | 0.9 |
|---|---|---|---|---|---|---|---|
| Worlds where the second reviewer adds less than 80% of the independent gain, flat / middle | 0% / 0% | 21% / 10% | 65% / 70% | 78% / 85% | 81% / 88% | 87% / 92% | 91% / 94% |

The registered question holds the correlation at 0.66: 81% / 88%. If the correlation is drawn from 0 to 0.9 like every other number: 56% / 72%. Of the values on this list, 0.66 is the lowest at which both ways of drawing reach 80%. Worlds where even an independent second reviewer adds nothing are left out (an independent one adds something in 98% / 100% of worlds). Part of the loss is not about missing the same cases: with two reviewers each one carries less of the blame (`dilute`), and that is in both the independent and the correlated number.

## 10. What the rule reviewer does in the nine case-file cells

The reference for the paid runs. The rule reviewer sees the evidence with d-prime 2 and takes the stakes and the senior case worker's accuracy from the text. Each row pools 400 free seeds (real cases only) and reads them back through the gap analysis of `gap.js`, the same code that will read the paid runs. "Belief gap" is the criterion found minus the criterion of the benchmark that holds the same belief: it should be near 0 for the benchmark reviewer (here the largest is 0.03; the cells share the same cases, so they also share the same luck). "Queue gap" is the distance from the criterion that would be best for the queue the reviewer actually meets; it is what a wrong belief costs. The rule reviewer is unaffected by batch size by construction.

| Cell | Belief about the error rate (true rate in the queue) | d-prime found | Hit (closed form / pooled) | False alarm (closed form / pooled) | Criterion (closed form / pooled) | Belief gap (95% interval) | Queue gap |
|---|---|---|---|---|---|---|---|
| right 95%, not told, batch 1 | 0.200 (0.052) | 2.00 | 0.90 / 0.90 | 0.240 / 0.241 | -0.29 / -0.30 | -0.00 (-0.05 to 0.04) | -0.76 |
| right 95%, told, batch 1 | 0.050 (0.052) | 2.03 | 0.70 / 0.71 | 0.070 / 0.072 | 0.48 / 0.45 | -0.03 (-0.05 to -0.01) | -0.01 |
| right 50%, not told, batch 1 | 0.200 (0.500) | 2.02 | 0.90 / 0.90 | 0.239 / 0.238 | -0.29 / -0.30 | -0.01 (-0.02 to 0.01) | 0.68 |
| right 50%, told, batch 1 | 0.500 (0.500) | 2.00 | 0.98 / 0.98 | 0.496 / 0.495 | -0.99 / -0.99 | 0.00 (-0.04 to 0.04) | 0.00 |
| right 95%, not told, batch 1, planted 25% + feedback | 0.271 (0.289) | 1.97 | 0.93 / 0.93 | 0.309 / 0.308 | -0.50 / -0.49 | 0.01 (-0.06 to 0.08) | 0.06 |
| right 95%, not told, batch 1, feedback | 0.071 (0.039) | 2.03 | 0.76 / 0.77 | 0.098 / 0.101 | 0.29 / 0.26 | -0.03 (-0.05 to -0.01) | -0.34 |
| right 90%, not told, batch 1 | 0.200 (0.104) | 2.04 | 0.90 / 0.91 | 0.239 / 0.241 | -0.29 / -0.32 | -0.03 (-0.06 to 0.00) | -0.40 |
| right 90%, not told, batch 4 | 0.200 (0.104) | 2.04 | 0.90 / 0.91 | 0.239 / 0.241 | -0.29 / -0.32 | -0.03 (-0.06 to 0.00) | -0.40 |
| right 90%, not told, batch 16 | 0.200 (0.104) | 2.04 | 0.90 / 0.91 | 0.239 / 0.241 | -0.29 / -0.32 | -0.03 (-0.06 to 0.00) | -0.40 |

## 11. Which belief shifts the answer most?

From the 2,000 flat worlds. The cut is chosen on one half of the worlds and scored on the other half.

### V1: the catch rate falls by 0.05 or more (90% to 99% right, 300 cases)

Worlds where it holds: 100% / 100%. Nearly all worlds say the same, so there is no belief to name.

### V2: the number of cases falls as accuracy rises (90%, 95%, 99%)

Worlds where it holds: 91% / 98%

| Belief | Holds when it is | Cut | How well this one belief separates yes from no in the other half of the worlds (50% = useless) |
|---|---|---|---|
| how often the senior case worker is right when they decide a case again (`humanAcc`) | below | 0.943 | 89% |
| cost of a wrong draft that gets approved, in send-backs (one send-back is 15 minutes, so 24 is 6 hours) (`missCost`) | below | 52.5 | 69% |
| seconds a short written reason takes (`wShort`) | below | 19.4 | 53% |
| share of cases that are high-stakes (`highShare`) | below | 0.188 | 56% |
| how well a reviewer can tell a wrong draft from a right one with all the time they want (d-prime ceiling) (`dmax`) | above | 2.55 | 51% |

### V3 with the correlation drawn too: the second reviewer adds less than 80% of the independent gain

Worlds where it holds: 56% / 72%

| Belief | Holds when it is | Cut | How well this one belief separates yes from no in the other half of the worlds (50% = useless) |
|---|---|---|---|
| correlation of the two reviewers' evidence noise (`corr`) | above | 0.315 | 77% |
| how fast evidence builds up per second of looking (d-prime squared per second) (`speed`) | above | 0.124 | 54% |
| how often the senior case worker is right when they decide a case again (`humanAcc`) | below | 0.925 | 61% |
| reviewer seconds available in a period (`period`) | above | 1.42e+4 | 55% |
| seconds a short written reason takes (`wShort`) | below | 15.6 | 50% |

