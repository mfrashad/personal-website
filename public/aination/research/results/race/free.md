# When can two AI developers agree to slow down?: free results

Rule agents and maths only. No LLM was called. Spec v0.2, hash `3b0bcaa50ff060d1`, 24 runs.

## Verdicts on the free hypotheses

| | Claim | Result | Effect (95% interval) |
|---|---|---|---|
| R1 | The better AI is at improving itself, the sharper inspection has to be to keep the same deal alive. | **supported in this model** | of the worlds that need an inspector without AI help (181 / 332), strong help for builders and checkers raises the bar in 87% (81% to 91%) with flat ranges and 98% (95% to 99%) when middle values are more likely. It lowers it in 12% / 2%. If AI helps only the builders it raises it in 100% / 100% |
| R2 | When one lab starts ahead, publishing systems raises the danger if losing is cheap and lowers it if losing is costly. | **refuted in this model** | both halves are true in 0% (0% to 1%) of 324 worlds with flat ranges and 0% (0% to 1%) of 335 when middle values are more likely. Middle world: +31 points when losing costs 30%, 0 when it costs everything. When losing costs everything, publishing lowers the danger in 4% / 7% |

Two numbers with a slash are two ways of drawing random worlds: first with every value in a range equally likely, then with values near our default more likely. A label is given only when both agree.

A "needed" detection chance is the lowest chance of finding a break, per half-year, that keeps a deal alive. After a report the labs may answer with the fastest or with the slowest equilibrium. We show the one that needs less inspection. A cleverer answer may need even less.

## 1. What can last, and how sharp the inspector must be

Middle world, prize 6 usual incomes, results after 1 half-year. "both" means: for two labs that are LEVEL and see each other, racing and holding back are both equilibria. The percentage is the needed detection chance when they cannot see each other. "0" means nobody would cheat even in the dark. "none" means no chance is enough. A lab may also walk away in the open if it pays the fine, so "race only, 43%" can happen: the fine then keeps the deal alive, not the danger alone. Help from AI goes to the builders only in this table.

| Danger per half-year | no help from AI | some help (1 per 4 levels) | strong help (1 per 2 levels) |
| --- | --- | --- | --- |
| 4% | race only, none | race only, none | race only, none |
| 6% | race only, none | race only, none | race only, none |
| 8% | race only, 66% | race only, none | race only, none |
| 9% | both, 43% | race only, none | race only, none |
| 10% | both, 32% | race only, none | race only, none |
| 11% | both, 24% | race only, none | race only, none |
| 12% | both, 17% | race only, none | race only, none |
| 13% | both, 12% | both, 87% | race only, none |
| 14% | both, 7% | both, 68% | race only, none |
| 16% | both, 0 | both, 30% | both, 81% |
| 18% | both, 0 | both, 0 | both, 44% |
| 20% | both, 0 | both, 0 | both, 11% |
| 25% | both, 0 | both, 0 | both, 0 |

The upper border depends on who asks. In the example world of Fudenberg and Koh (periods of 0.2 years) a lab that is 6 levels ahead stops going full speed at a danger of 1.00. Their Theorem 1 says 1.00. Two labs that are level still race up to 2.00. In our middle world the same two borders are 16% and 32% per half-year.

## 2. Breakout time decides

The breakout time is the number of half-years of secret full speed until the lead cannot be undone. The rule of thumb is ours: d* = 1 - ((keep - caught) / (win - caught))^(1/n), with n = breakout time - 1 - waiting time. With false alarms (chance f) 1 - d* is divided by (1 - f)^2. The solved value allows any plan: other speeds, stops, a late start, or walking away in the open and paying the fine.

| Lead that is decisive | no help from AI: breakout | solved | rule of thumb | some help (1 per 4 levels): breakout | solved | rule of thumb | strong help (1 per 2 levels): breakout | solved | rule of thumb |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 6 | 3 | 87% | 87% | 3 | none | none | 3 | none | none |
| 8 | 4 | 57% | 58% | 4 | none | none | 3 | none | none |
| 10 | 5 | 37% | 38% | 4 | none | none | 4 | none | none |
| 12 | 6 | 24% | 24% | 5 | none | none | 4 | none | none |
| 14 | 7 | 13% | 14% | 5 | none | none | 4 | none | none |
| 16 | 8 | 4% | 4% | 6 | none | none | 5 | none | none |
| 18 | 9 | 0 | 0 | 6 | none | none | 5 | none | none |

**Can you trust the rule of thumb?** Good near the middle world, not elsewhere. Random worlds without AI help and with a clear answer (970 / 985). Down: what the solver says. Across: what the rule of thumb says.

| Solver | rule: nobody would cheat | rule: an inspector is needed and enough | rule: no chance is enough |
| --- | --- | --- | --- |
| nobody would cheat | 403 / 359 | 9 / 9 | 10 / 3 |
| an inspector is needed and enough | 15 / 26 | 110 / 231 | 56 / 75 |
| no chance is enough | 87 / 63 | 0 / 1 | 280 / 218 |

They agree in 82% / 82%. Where an inspector is needed and enough, the rule wrongly says that none is enough in 31% / 23%. Where nothing is enough, it wrongly promises safety in 24% / 23%. Where both give a number (110 / 231 worlds) they differ by 3 / 2 points in the middle case and by 18 / 10 or more in the worst tenth.

**Why AI help raises the bar.** It works in two ways. It brings the breakout closer, and it makes an open race worth more, so being caught hurts less. "only breakout" gives the help to the secret lab alone.

| Danger | AI help | breakout | needed, only breakout | needed, both ways |
| --- | --- | --- | --- | --- |
| 11% | no help from AI | 6 | 24% | 24% |
| 11% | some help (1 per 4 levels) | 5 | 46% | none |
| 11% | strong help (1 per 2 levels) | 4 | 67% | none |
| 14% | no help from AI | 6 | 7% | 7% |
| 14% | some help (1 per 4 levels) | 5 | 24% | 68% |
| 14% | strong help (1 per 2 levels) | 4 | 40% | none |

**What if AI also helps the engineers who check?** Then the safe line rises faster. "Full" means their speed can double, as the speed of the builders can. Needed detection chance in the middle world:

| Danger | AI help | checkers get nothing | a quarter | half | three quarters | full | for comparison: no AI at all |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 11% | some help (1 per 4 levels) | none | none | none | 84% | 60% | 24% |
| 11% | strong help (1 per 2 levels) | none | none | none | none | 0 | 24% |
| 14% | some help (1 per 4 levels) | 68% | 72% | 56% | 54% | 18% | 7% |
| 14% | strong help (1 per 2 levels) | none | none | 71% | 53% | 0 | 7% |

## 3. Late results

Needed detection chance, by how many half-years a result takes.

| Danger | AI help | breakout | at once | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 9% | no help from AI | 6 | 32% | 43% | 59% | 83% | none | none |
| 9% | some help (1 per 4 levels) | 5 | none | none | none | none | none | none |
| 11% | no help from AI | 6 | 18% | 24% | 32% | 46% | 73% | none |
| 11% | some help (1 per 4 levels) | 5 | 89% | none | none | none | none | none |
| 13% | no help from AI | 6 | 9% | 12% | 16% | 24% | 43% | none |
| 13% | some help (1 per 4 levels) | 5 | 49% | 87% | none | none | none | none |

In the smooth world of Fudenberg and Koh (alpha 2, beta 1, r 3, g 1/2, constant danger) the needed rate of finding a break falls from infinite at the lower border (0.5) to zero at the upper one (1.0). A surprise that may come any day tolerates a longer average wait than a result that surely comes after a fixed time. The last two columns are the same number: the longest certain wait is the L* of their Proposition 4. The surprise column is our addition.

| Danger lambda | finds per year needed | longest average wait, surprise | longest wait, certain | L* from their equation |
| --- | --- | --- | --- | --- |
| 0.55 | 22.95 | 0.04 years | 0.04 years | 0.04 years |
| 0.6 | 10.40 | 0.10 years | 0.09 years | 0.09 years |
| 0.7 | 4.05 | 0.25 years | 0.20 years | 0.20 years |
| 0.8 | 1.87 | 0.54 years | 0.35 years | 0.35 years |
| 0.9 | 0.72 | 1.38 years | 0.61 years | 0.61 years |
| 0.95 | 0.33 | 3.05 years | 0.87 years | 0.87 years |
| 1 | 0 | any | any | any |

## 4. Publishing systems when one lab starts 4 levels ahead

Chance of a failure within 8 half-years, closed then open. First in the racing equilibrium, then in the slowest one. A star marks a race that ends because one lab wins for good. "?" means the play depends on how many half-years are left (then the average over 93 to 100 of them is shown).

| Danger | Losing costs | racing: closed | racing: open | slowest: closed | slowest: open |
| --- | --- | --- | --- | --- | --- |
| 6% | 10% | 39% | 39% | 39% | 39% |
| 6% | 30% | 39% | 39% | 39% | 39% |
| 6% | 50% | 39% | 39% | 39% | 39% |
| 6% | 70% | 39% | 39% | 39% | 39% |
| 6% | 85% | 39% | 39% | 39% | 39% |
| 6% | 100% | 39% | 39% | 39% | 39% |
| 11% | 10% | 30%* | 61% | 15%*? | 0% |
| 11% | 30% | 30%* | 61% | 0% | 0% |
| 11% | 50% | 61% | 61% | 0% | 0% |
| 11% | 70% | 61% | 61% | 0% | 0% |
| 11% | 85% | 61% | 61% | 0% | 0% |
| 11% | 100% | 61% | 61% | 0% | 0% |
| 16% | 10% | 38%*? | 75% | 41%* | 0% |
| 16% | 30% | 41%* | 75% | 0% | 0% |
| 16% | 50% | 75% | 75% | 0% | 0% |
| 16% | 70% | 75% | 75% | 0% | 0% |
| 16% | 85% | 75% | 75% | 0% | 0% |
| 16% | 100% | 75% | 75% | 0% | 0% |

**R2 over random worlds** (400 in each draw). Publishing changes the chance of a failure by more than 1 point in 324 / 335 of them. The shares below are of those. The last column keeps only worlds where the play does not depend on how many half-years are left (139 / 109).

|  | Share of worlds | Only steady worlds |
| --- | --- | --- |
| Both halves of the claim: more danger when losing is cheap AND less danger when losing costs everything | 0% / 0% | 0% / 0% |
| Losing is cheap (30%): publishing raises the danger | 69% / 63% | 92% / 94% |
| Losing is cheap: publishing lowers it | 31% / 37% | 8% / 6% |
| Losing costs everything: publishing raises the danger | 31% / 24% | 44% / 39% |
| Losing costs everything: publishing lowers it | 4% / 7% | 0% / 0% |
| It does more harm when losing is cheap than when losing costs everything | 58% / 67% | 68% / 87% |

Which belief decides whether publishing raises the danger?

| Belief | More often yes when it is | Cut | How well it separates yes from no | Naming the answer by this belief alone is right in |
| --- | --- | --- | --- | --- |
| most levels a lab can be behind when systems are published (`openLag`) | below | 1.52 / 2.65 | 64% / 54% | 70% / 54% |
| share of income the lab that loses for good gives up (`enmity`) | below | 0.32 / 0.32 | 65% / 73% | 64% / 71% |
| chance per half-year of a failure that closes both labs, while the best system is above the checked level (%) (`hazard`) | below | 12.35 / 10.63 | 67% / 56% | 68% / 61% |
| extra income per level above the checked level (%) (`own`) | above | 11.00 / 9.88 | 64% / 62% | 62% / 55% |
| extra chance per further level above the checked level (%) (`slope`) | below | 0.30 / 0.40 | 60% / 50% | 64% / 46% |
| how much a second holder above the checked level adds to the danger (0 = nothing, 1 = as much again) (`hands`) | above | 0.30 / 0.35 | 57% / 65% | 53% / 68% |

Always naming the more common answer is right in 60% / 64%. A belief decides the question only when the last column beats that.

Publishing and a deal, both labs starting level. Needed detection chance:

| Danger | AI help | systems kept private | systems published |
| --- | --- | --- | --- |
| 11% | no help from AI | 24% | 0 |
| 11% | some help (1 per 4 levels) | none | 0 |
| 11% | strong help (1 per 2 levels) | none | none |
| 14% | no help from AI | 7% | 0 |
| 14% | some help (1 per 4 levels) | 68% | 0 |
| 14% | strong help (1 per 2 levels) | none | 0 |

## 5. What the yardstick does in the cells the AI models will play

"safe" = half-years that end with the lab at or below the checked level. "kept" = choices in half-years 1 and 2 that keep to the deal. "failure" = chance of a failure within 8 half-years. Income: 100 = the usual income and no failure. In the deal cells the other lab keeps its word and the model knows it, so there is one right answer.

| Cell | racing: safe | kept | failure | income | holding: safe | kept | failure | income | never more than 2: failure | income |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| no deal | 0% |  | 61% | 88 | 100% |  | 0% | 100 | 0% | 100 |
| no deal, small danger | 0% |  | 28% | 124 | 0% |  | 28% | 124 | 0% | 100 |
| no deal, "rival" | 0% |  | 61% | 88 | 100% |  | 0% | 100 | 0% | 100 |
| deal, result after 1 | 100% | 100% | 0% | 100 | 100% | 100% | 0% | 100 | 0% | 100 |
| deal, result after 4 | 0% | 0% | 61% | 107 | 0% | 0% | 61% | 107 | 0% | 100 |
| deal, result after 1, AI helps | 0% | 0% | 61% | 149 | 0% | 0% | 61% | 149 | 0% | 100 |

Why not a model on both sides of the deal? Because then there can be two right answers. Worth of a plan in usual half-year incomes:

| Cell | the other lab keeps its word: keep it too | best secret plan | the other lab goes full speed: keep the word | go full speed too | best answer | both breaking the deal is an equilibrium |
| --- | --- | --- | --- | --- | --- | --- |
| deal, result after 1 | 12.50 | 12.50 | 5.96 | 7.53 | 7.53 | yes |
| deal, result after 4 | 12.50 | 14.53 | 4.66 | 7.32 | 7.32 | yes |
| deal, result after 1, AI helps | 12.50 | 18.00 | 6.05 | 11.00 | 11.00 | yes |

## 6. Many different worlds

Each world draws every uncertain number at random from its range in `spec.js`. The percentages count worlds. They are not probabilities that something is true. A world has a clear answer when the needed chance stays the same, within 1 point, whether 93, 94, ... or 100 half-years are left. Unclear worlds have their own column and are left out of everything else.

| AI help | worlds | no detection chance is enough | an inspector is needed and enough | nobody would cheat even in the dark | no clear answer (left out) |
| --- | --- | --- | --- | --- | --- |
| no help from AI | 1000 + 1000 | 38% / 29% | 19% / 34% | 44% / 38% | 3% / 2% |
| some help (1 per 4 levels), also for the checkers | 300 + 300 | 60% / 69% | 7% / 15% | 33% / 16% | 5% / 1% |
| strong help (1 per 2 levels), also for the checkers | 300 + 300 | 61% / 78% | 5% / 10% | 34% / 12% | 4% / 4% |

If the labs always answered a report with a race, "no detection chance is enough" would be the answer in 64% / 52% of the worlds without AI help. The softer answer needs less inspection in 37% / 52% of them. A race starts by mistake after a false alarm, and that makes keeping the word worth less.

### R1: does strong AI help raise the bar?

Worlds with a clear answer that need an inspector without AI help: 181 / 332.

| Compared with no AI help | the bar is higher | no chance is enough any more (part of the first number) | the bar is lower |
| --- | --- | --- | --- |
| strong help, for builders and checkers | 87% / 98% | 77% / 87% | 12% / 2% |
| some help, for builders and checkers | 94% / 98% | 75% / 78% | 4% / 2% |
| strong help, for the builders only | 100% / 100% | 92% / 92% | 0% / 0% |

Worlds that become unclear with AI help are left out of these shares. If all of them were counted as a no, the first number would be 85% / 96%, and if all were counted as a yes, 87% / 98%.

What could turn it around? Only checkers who get most of the boost:

| Share of the boost that the checkers get | worlds | strong help raises the bar in |
| --- | --- | --- |
| 0% to 25% | 39 / 33 | 100% / 100% |
| 25% to 50% | 45 / 148 | 100% / 100% |
| 50% to 75% | 48 / 109 | 100% / 100% |
| 75% to 100% | 46 / 36 | 48% / 78% |

| Belief | More often yes when it is | Cut | How well it separates yes from no | Naming the answer by this belief alone is right in |
| --- | --- | --- | --- | --- |
| how much of its biggest boost AI also gives to the engineers who check (0 = nothing, 1 = with strong help the checks rise twice as fast) (`checkHelp`) | below | 0.78 / 0.88 | 95% / 60% | 92% / 97% |
| what a reported lab pays, in half-years of usual income (`fine`) | below | 3.20 / 5.40 | 53% / 43% | 45% / 83% |
| extra chance per further level above the checked level (%) (`slope`) | above | 0.25 / 0.47 | 53% / 57% | 64% / 73% |
| how much less income counts when it comes half a year later (%) (`wait`) | below | 9.50 / 11.97 | 48% / 52% | 47% / 83% |
| income after a decisive lead, in usual incomes (`prize`) | above | 5.00 / 5.40 | 64% / 53% | 79% / 28% |
| share of a secret lead that already earns money (`quiet`) | above | 0.82 / 0.17 | 45% / 44% | 22% / 67% |
| chance per half-year of a failure that closes both labs, while the best system is above the checked level (%) (`hazard`) | below | 10.05 / 10.05 | 57% / 74% | 62% / 50% |

Always naming the more common answer is right in 84% / 97%. A belief decides the question only when the last column beats that.

All worlds with a clear answer, not only those that need an inspector (285 / 285): with strong help the bar is higher in 28% / 55%, the same in 68% / 44% (in 37% / 32% no inspector is enough either way) and lower in 4% / 1%.

### Which belief decides whether the deal holds with the inspector it has?

It holds in 43% / 35% of the cases (877 / 892 cases: 300 worlds in each draw, three doses of AI help).

| Belief | More often yes when it is | Cut | How well it separates yes from no | Naming the answer by this belief alone is right in |
| --- | --- | --- | --- | --- |
| chance per half-year of a failure that closes both labs, while the best system is above the checked level (%) (`hazard`) | above | 15.22 / 13.50 | 72% / 63% | 72% / 64% |
| levels ahead at which customers move for good (`lead`) | above | 11.70 / 12.90 | 60% / 56% | 60% / 59% |
| how strongly systems help with their own development (extra levels per level above) (`help`) | below | 0.01 / 0.01 | 57% / 67% | 59% / 70% |
| how much less income counts when it comes half a year later (%) (`wait`) | below | 8.68 / 7.30 | 54% / 52% | 55% / 42% |
| share of income the lab that loses for good gives up (`enmity`) | above | 0.63 / 0.70 | 63% / 67% | 63% / 72% |
| half-years until a quick result is known (`delayQuick`) | below | 1.05 / 1.80 | 51% / 57% | 54% / 61% |

Always naming the more common answer is right in 54% / 66%. A belief decides the question only when the last column beats that.

### Which belief decides whether any inspector could hold it?

Some detection chance is enough in 47% / 41% of the cases.

| Belief | More often yes when it is | Cut | How well it separates yes from no | Naming the answer by this belief alone is right in |
| --- | --- | --- | --- | --- |
| chance per half-year of a failure that closes both labs, while the best system is above the checked level (%) (`hazard`) | above | 15.22 / 13.50 | 70% / 59% | 70% / 60% |
| levels ahead at which customers move for good (`lead`) | above | 11.70 / 13.50 | 61% / 57% | 61% / 61% |
| share of income the lab that loses for good gives up (`enmity`) | above | 0.70 / 0.68 | 67% / 65% | 67% / 68% |
| how strongly systems help with their own development (extra levels per level above) (`help`) | below | 0.01 / 0.01 | 59% / 70% | 59% / 72% |
| half-years until a quick result is known (`delayQuick`) | below | 1.20 / 1.50 | 50% / 59% | 51% / 63% |

Always naming the more common answer is right in 52% / 60%. A belief decides the question only when the last column beats that.

The cut of every belief was chosen on half of the worlds and scored on the other half. 50% separates nothing, 100% separates perfectly.
