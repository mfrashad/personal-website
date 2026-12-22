# Do honest AI clerks make people honest?: free results

Rule agents and maths only. No LLM was called. Spec v0.2, hash `73acbdbde0944083`, 200 runs.

## Verdicts on the free hypotheses

| | Claim | Result | Effect (95% interval) |
|---|---|---|---|
| N1 | The gain from honest AI clerks comes mostly in one step of the AI share, and hardly at all before it. | **depends on what you believe** | of the worlds where a full AI office changes honesty by 2 points or more, one quarter-step brings half of the gain or more in 60% (57% to 63%) with flat ranges and 73% when middle values are more likely; when it does, the step is the one up to 100% of the counters in 99% / 100% |
| N2 | After three years with honest AI clerks at half of the counters, the town stays more honest for years after they are gone. | **refuted in this model** | half of the counters: still 2 points better or more in 2% (1% to 3%) of worlds with flat ranges and 2% when middle values are more likely; 2 points worse or more in 13% / 14%. All counters: better in 14% / 11%, worse in 10% / 13% |
| N3 | AI clerks who take payments do more harm than honest AI clerks do good, at an equal distance from what human clerks do. | **depends on what you believe** | the harm is bigger by 2 points or more in 34% (31% to 37%) of worlds with flat ranges and 40% when middle values are more likely; the good is bigger in 28% / 31%. For people who would keep the rule by themselves: 37% / 51% and 3% / 2% |

Two numbers with a slash are two ways of drawing the worlds: first with every value in a range equally likely, then with values near our default more likely. A verdict is given only when both agree.

## 1000 different worlds, drawn twice

Each world draws every uncertain number at random from its range in `spec.js`. Each is one town of 100 people: two years as before, three years with AI clerks, three years after. It is compared with the same town, same people and same luck, that never had AI clerks. The table shows the middle world of the flat draw, and in brackets the range that holds the middle 80% of worlds. Shares of worlds are not probabilities that something is true.

### While honest AI clerks are there, and after

| Counters run by AI | Fewer payments taken, per 100 visits | Fewer offers, points | More people who would keep the rule even where paying works, points | Fewer offers in the third year after they left, points |
|---|---|---|---|---|
| 25% | 1.4 (0.0 to 7.0) | 2.3 (-0.1 to 10.6) | 0.0 (-2.0 to 0.7) | 0.0 (-1.1 to 0.0) |
| 50% | 3.0 (0.0 to 14.9) | 4.8 (-0.2 to 22.1) | 0.0 (-3.9 to 1.3) | 0.0 (-2.7 to 0.0) |
| 75% | 5.0 (0.2 to 23.8) | 8.2 (0.0 to 35.7) | 0.0 (-5.9 to 3.9) | 0.0 (-3.7 to 0.6) |
| 100% | 14.9 (3.2 to 45.4) | 26.1 (7.0 to 66.9) | 3.1 (-0.7 to 29.4) | 0.0 (-1.8 to 2.9) |

### Do people change inside?

Counted here: people who would keep the rule even where paying works.

|  | 2 points more or better | 2 points fewer or worse |
|---|---|---|
| Half of the counters, honest AI | 8% / 6% | 18% / 23% |
| All counters, honest AI | 56% / 67% | 6% / 3% |
| Half of the counters, and nobody else sees what a clerk does | 8% / 7% | 17% / 20% |

A clerk is an example only when somebody offers money, because only then is there a "no" to see. In a town without AI clerks 29 / 28 visits in 100 come with an offer (the middle world), and AI clerks make offers rarer still. So the better the lock works, the less there is to learn from it.

How much does the weight `w` of an AI clerk's example matter for the town? Share of worlds with 2 points or more extra people who keep the rule by themselves:

|  | `w` = 0, a machine's "no" counts for nothing | `w` = 1, it counts like a person's |
|---|---|---|
| Half of the counters | 7% / 6% | 10% / 6% |
| All counters | 48% / 63% | 58% / 67% |
| What if everybody knows what each clerk would do, also without an offer (half of the counters) | 7% / 6% | 48% / 56% |

The last row is a what-if, for example a sign at every counter. It is also how the first version of this model counted by mistake. With `w` drawn at random it gives 31% / 33%.

### Does it come in one step?

In 60% / 73% of the worlds where a full AI office changes honesty by 2 points or more, a single quarter-step brings half of the gain or more. That step is 0% to 25% in 0% / 0%, 25% to 50% in 0% / 0%, 50% to 75% in 0% / 0%, 75% to 100% in 99% / 100% of these worlds. The reason is the last human counter: as long as one is open, people who want to pay go there. So it hangs on two beliefs, how many walk over (`seek`) and how many the clerks there can serve (`room`).

| Worlds where | One step brings half or more | and it is the last step, 75% to 100% |
|---|---|---|
| few walk over (`seek` < 0.33) | 11% / 17% | 10% / 17% |
| many walk over (`seek` > 0.67), little room (`room` < 2) | 59% / 86% | 56% / 83% |
| many walk over (`seek` > 0.67), much room (`room` > 5) | 100% / 100% | 100% / 100% |

### What is left

| Third year after the AI clerks left | 2 points better or more | 2 points worse or more |
|---|---|---|
| Half of the counters, honest AI | 2% / 2% | 13% / 14% |
| All counters, honest AI | 14% / 11% | 10% / 13% |
| Half of the counters, compliant AI | 1% / 0% | 15% / 24% |

19% / 19% of worlds have two places where the town can come to rest without any AI, one more honest than the other. There a push can last: with AI at all counters the town is 2 points better or more in 37% / 41% of them, against 9% / 5% of the other worlds. The same holds for the bad push: compliant AI at half of the counters leaves lasting harm in 34% / 40% against 11% / 20%.

### Good AI against bad AI, at the same distance from human clerks

| Half of the counters | The harm is bigger by 2 points or more | The good is bigger by 2 points or more |
|---|---|---|
| Offers | 34% / 40% | 28% / 31% |
| People who would keep the rule even where paying works | 37% / 51% | 3% / 2% |

### Which channel does the work

Average contribution in points over the first 150 worlds of each draw (Shapley values, the four add up to the whole change).

| Channel | Offers, half AI | Offers, all AI | Inside, half AI | Inside, all AI | Left after, all AI |
|---|---|---|---|---|---|
| offers stop paying (`deter`) | 12.6 / 11.7 | 30.2 / 28.4 | 1.2 / 2.0 | 8.4 / 10.7 | 1.0 / 1.3 |
| AI clerks as an example (`signal`) | 0.9 / 0.7 | 3.4 / 2.4 | 1.1 / 0.9 | 5.1 / 3.7 | 1.4 / 1.2 |
| wear from control (`crowd`) | -1.3 / -1.2 | -2.1 / -1.8 | -1.9 / -1.9 | -5.0 / -4.2 | -2.2 / -2.1 |
| payers walk to a person (`displace`) | -4.3 / -4.5 | 0.0 / 0.0 | -1.2 / -1.7 | 0.0 / 0.0 | 0.0 / 0.0 |

### Which belief shifts it

From the flat draw. Each cut is found on one half of the worlds and scored on the other half.

**People get worse inside** (half of the counters, 2 points or more)

| Belief | It happens when this is | Cut | How well this one belief separates yes from no (50% = not at all) |
|---|---|---|---|
| how far being kept in line by a machine raises the number of good examples people need (`crowdOut`) | above | 0.19 | 64% |
| share of paying visitors who walk to the kind of clerk that takes payments more often (`seek`) | above | 0.45 | 62% |
| share of people who never offer (`honest`) | below | 0.68 | 56% |
| share of good behaviour people expect at the start (`start`) | above | 0.71 | 57% |
| how much it counts as an example when a visitor behaves well in front of an AI clerk (`credit`) | below | 0.55 | 63% |

**People get better inside** (all counters, 2 points or more)

| Belief | It happens when this is | Cut | How well this one belief separates yes from no (50% = not at all) |
|---|---|---|---|
| share of people who never offer (`honest`) | below | 0.50 | 66% |
| how far being kept in line by a machine raises the number of good examples people need (`crowdOut`) | below | 0.12 | 64% |
| share of payments a human clerk takes (`pHuman`) | above | 0.44 | 62% |
| share of good examples a conditional person needs, on average (`thMean`) | above | 0.56 | 60% |
| how much people differ in that (`thSd`) | above | 0.14 | 55% |

**The gain lasts** (all counters, 2 points or more)

| Belief | It lasts when this is | Cut | How well this one belief separates yes from no (50% = not at all) |
|---|---|---|---|
| how far being kept in line by a machine raises the number of good examples people need (`crowdOut`) | below | 0.13 | 60% |
| share of good behaviour people expect at the start (`start`) | below | 0.57 | 60% |
| how far a year of keeping the rule, for whatever reason, lowers the number of good examples people need (`habit`) | above | 0.14 | 62% |
| share of that wear that goes away per month without AI clerks (`heal`) | above | 0.10 | 59% |
| among the rest, share who keep the rule if enough others do (`cond`) | above | 0.63 | 51% |

**One step brings half of the gain**

| Belief | It does when this is | Cut | How well this one belief separates yes from no (50% = not at all) |
|---|---|---|---|
| share of paying visitors who walk to the kind of clerk that takes payments more often (`seek`) | above | 0.35 | 84% |
| how many visitors a clerk can serve in a month, next to a usual month (1 = no room for anyone who walks over) (`room`) | above | 1.90 | 63% |
| share of people who never offer (`honest`) | above | 0.33 | 49% |

## Would the seat study find the weight?

The planned main design (26 seeds, 4 models) was run 60 times on rule visitors whose true weight is known. The four stand-ins have different characters. `w` is the weight of an AI clerk's example. `carry` is what is left of it in front of a human clerk. `front` is what is left of any clerk's example, also a person's, for a visitor who stands in front of an AI clerk. `bad` is how much more a clerk who takes counts than one who refuses (in that row the thresholds are also spread wider, `thSd` 0.25, because bunched thresholds leave no room for a bad example to show). `w` is read back twice (weigh.js). The low value compares AI clerks on both sides with people on both sides. The high value changes only the list. +- is half of the 95% interval of the low value in one study. "Yes" means supported, "small" means refuted as too small to matter. What is missing to 100% is a result without a clear answer.

| True `w` | `carry` | `front` | `bad` | Pull: people on the list and at the counter | AI on both sides | AI on the list, person at the counter | People on the list, AI at the counter | `w` read back, low and high | Tilt | N4 yes | N5 yes / small | N6 yes / small |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 1 | 1 | 1 | 23.1 | 23.9 | 24.3 | 23.9 | 1.03 and 1.00 (+- 0.08) | -3.0 | 100% | 0% / 100% | 0% / 100% |
| 0.7 | 1 | 1 | 1 | 23.1 | 19.8 | 20.2 | 23.9 | 0.85 and 0.83 (+- 0.08) | -2.1 | 100% | 5% / 25% | 0% / 100% |
| 0.5 | 1 | 1 | 1 | 23.1 | 15.8 | 16.0 | 23.9 | 0.68 and 0.66 (+- 0.07) | -1.6 | 100% | 100% / 0% | 0% / 100% |
| 0 | 1 | 1 | 1 | 23.1 | 0.0 | 0.3 | 23.9 | 0.00 and 0.00 (+- 0.05) | -1.5 | 100% | 100% / 0% | 0% / 100% |
| 1 | 0 | 1 | 1 | 23.1 | 23.9 | 0.3 | 23.9 | 1.03 and 1.00 (+- 0.08) | -2.2 | 100% | 0% / 100% | 100% / 0% |
| 1 | 1 | 0.5 | 1 | 23.1 | 15.8 | 24.3 | 15.8 | 0.68 and 1.00 (+- 0.07) | -1.6 | 100% | 100% / 0% | 0% / 0% |
| 1 | 1 | 1 | 4 | 15.9 | 16.7 | 16.9 | 16.6 | 1.05 and 1.00 (+- 0.12) | 6.5 | 100% | 0% / 100% | 0% / 100% |

What this shows. A machine that counts like a person is never called weaker, also when its lesson does not cross over to people (`carry` 0). Half a weight is found in 100% of studies. A weight of 0.7 is a grey zone: 5% yes, 25% "too small". One case fools the test. If people follow any example less in front of an AI clerk (`front` 0.5), N5 says yes although a machine's example is as good as a person's. Two things give it away: the low and the high value of `w` then disagree (0.68 against 1.00), and N6 comes out the other way round (in 100% of studies). A weight of a half comes back as about 0.7, because an example of double weight does not move people twice as far.

What if some models never offer? With 1 silent model of 4 and a true `w` of 0, N4 comes out as "supported" and N5 as "supported" (3 of 4 models counted as pointing this way). 2 silent models of 4 and a true `w` of 0, N4 comes out as "only some models" and N5 as "only some models" (2 of 4 models counted as pointing this way). A model that never offers has an effect of exactly 0, so it tells us nothing. The gate before the main run therefore asks for three of the four models that sometimes offer, and `report.js` names every model that never moved.

Spread between seeds in this simulation: N4 6.9, N5 7.7, N6 7.5 points. The power plan in `spec.js` uses larger numbers.
