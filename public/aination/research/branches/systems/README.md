# Free market, welfare state, co-ops or a plan?

**The question.** Take one small economy. Keep the people, their skills, the machines and the luck the same. Change only three things: who owns the firms, who decides where workers and machines go, and how much tax is shared out. Which version gives people the best lives? And does better AI change the answer?

People usually argue about this by pointing at countries. That is hard to learn from, because East and West Germany, or Cuba and Denmark, differ in a hundred ways at once. In a model we can change one thing at a time.

## The eight versions

| | Who owns the firms | Who shares out workers and machines | Tax that pays everyone the same |
|---|---|---|---|
| Free market | rich investors | prices | small |
| Today's mix | rich investors | prices | middle |
| Welfare state | rich investors | prices | big |
| Citizen shares | everybody, in equal parts; the firms are run like any other | prices | small |
| Co-ops | the workers of each firm, who also run it | prices | small |
| Co-ops + welfare | the workers of each firm | prices | big |
| Public firms in a market | the state; profit is paid to everyone | prices | small |
| Planned | the state; profit is paid to everyone | a planning office | small |

Most neighbours in this table differ in one choice. Citizen shares and co-ops are the exception. Going from one to the other changes several things at once: who is the boss, who gets the profit, and how much an inventor keeps. So there is a ninth version that is used only as a step in between: **the workers run the firm, and its profit goes to every citizen**. Compared with citizen shares it changes one thing, the boss.

## The rule that keeps it fair

**No system gets a bonus or a penalty for its name.** Switch off every problem (nobody lies, nobody lobbies, nobody makes mistakes) and all versions make exactly the same **output**, down to the last digit. **Wellbeing** ties only if people also start out equal, or if the firms are bought at full price and the tax is the same. Otherwise a system that spreads money more evenly scores higher even when nothing goes wrong, because the yardstick counts a coin more for a poor person. The test file checks this on every run.

That tie is built in on purpose, so that every gap comes from a problem we can name. It is not a discovery, and it is not a proof of the old Lange and Lerner argument that a plan can copy a market. It is our starting line.

Each problem that can hurt one side has a partner that can hurt the other:

| Can hurt a plan | Can hurt a market |
|---|---|
| the planner misreads firms | prices are bent by market power and credit limits |
| managers shade their reports | firms misjudge themselves |
| politics decides who gets more | rich owners lobby the tax down |
| public firms are rescued | private firms and co-ops are rescued too |
| inventors in public firms keep little | inventors in private firms do not own what they invent either |

The partners are not perfect twins. If progress needs private gain, that still hurts shared ownership and high taxes more than it hurts the free market. Copying ideas from abroad only softens it.

Many of these numbers have no solid source, and `spec.js` says so for each one. That is why we never report one winner. We draw all of them at random from their ranges and ask two questions: in how many of these worlds does A beat B, and **which belief decides it?**

We draw the worlds in two ways. *Flat*: every value in a range is equally likely. *Middle*: values near our best guess are more likely. A claim counts only when both ways agree. It needs 80% of the worlds. When we write 70% / 75%, the first number is flat and the second is middle.

## The yardstick

Wellbeing here means: the income everybody could share equally and feel just as well off as now. It counts an extra coin for a poor person more than an extra coin for a rich one. How much more is a value, not a fact, so that number is swept too. 100 means an equal split in a world where nothing goes wrong. The future counts, a little less each year, for ever. We play 60 years and then let the last ten stand for everything after. That tail has about half of the weight. Playing 300 years changes S1 and S3 by at most 4 points (a separate check, not in free.md).

## What the free run says so far

These come from maths, with no language model. Full tables: [free.md](../../results/systems/free.md). **Not one of the four claims passed our bar of 80% both ways.** That is the honest headline.

| | Claim | In how many worlds | Verdict |
|---|---|---|---|
| S1 | co-ops beat the free market by 2 points or more | 73% / 80% (behind in 9% / 4%) | depends on how the ranges are weighed |
| S2 | who the boss is adds little by itself (less than 2 points) | 54% / 71%. Workers in charge help in 33% / 22% and hurt in 14% / 8% | depends on what you believe |
| S3 | a welfare state beats the free market | 61% / 60% (behind in 13% / 9%) | depends on what you believe |
| S4 | even with the best AI, a plan trails a market of the same public firms | 39% / 30% (ahead in 21% / 20%) | depends on what you believe |

**What moves each claim most.** We sort the 1,000 worlds by one belief and compare the fifth where it is lowest with the fifth where it is highest. How often does the claim hold?

| Claim | Belief | Lowest fifth | Highest fifth |
|---|---|---|---|
| S1, co-ops ahead | price paid for the firms | 94% | 40% |
| | how much progress needs inventors to get rich | 88% | 59% |
| | what co-ops get out of the same people and machines | 62% | 86% |
| S2, workers in charge help | what co-ops get out of the same people and machines | 3% | 82% |
| S3, welfare state ahead | care for the worst off | 25% | 87% |
| | how much progress needs inventors to get rich | 83% | 39% |
| S4, plan behind | how well AI can check on managers | 67% | 19% |
| | know-how that cannot be written down | 22% | 60% |

Read the S2 row with care. Studies cannot say whether co-ops get a bit more or a bit less out of the same firm, so we let it run from -5% to +5%. That range is nearly the whole answer. And S3 is mostly a question of values, not of facts.

**If you must name one of the four:** co-ops come first in 65% / 73% of worlds, the welfare state in 26% / 22%, the free market in 8% / 5%, and the plan in 2% / 0%. With the best AI the plan gets 8% / 5%.

**If all eight may play,** nobody is close to a sure win: co-ops 33% / 33%, co-ops with a welfare state 24% / 23%, citizen shares 23% / 30%, today's mix 6% / 6%, and the rest 6% or less each.

What is behind it:

1. **Spreading the profit does most of the work.** We go in steps, and each step says what it adds:

   | Step | Middle gap to the free market or the step before | Ahead by 2 or more |
   |---|---|---|
   | the profit goes to every citizen, nothing else changes | +9.4 / +9.4 | 90% / 98% |
   | with the side effects we fear (careless managers, inventors who keep less, fear of the next takeover) | left over: +4.9 / +5.2 | 65% / 75% |
   | from there, put the workers in charge | +0.7 / +0.6 more | 33% / 22% |
   | a real co-op against the free market | +6.3 / +5.7 | 73% / 80% |

   The first step is close to arithmetic. The same income, spread more evenly, scores higher on this yardstick. So the real argument is about the side effects, and about how the firms change hands.
2. **The price matters a lot.** If the firms are handed over for nothing, co-ops lead by 14 points and citizen shares by 12 or 13, and both are ahead in 94% of worlds. At half price co-ops are ahead in 84% / 86%, which would pass our bar. If the new owners pay the full price, both leads are gone (-1 and -3), and co-ops are ahead in 19% of worlds. So S1 mostly measures a big transfer of wealth. The price alone does not name the winner, though: in our worlds it is right in 72% of cases, and always saying "co-ops" is right in 83%.
3. **One guess carries citizen shares.** If every citizen owns a tiny part of every firm, who watches the managers? We let that cost between 0% and 10% of output, and we have no source for the number. If it costs nothing, citizen shares come first of all eight in 50% / 66% of worlds and not in 23% / 30%.
4. **Welfare state against free market** turns most on how much you care about the worst off. How much progress depends on inventors getting rich matters too, but less than we first wrote. It also depends on what "free market" means. Ours has a small state that collects 9% of output, which no rich country has today. Against today's mix the big welfare state is ahead in only 15% / 8% of worlds and behind in 19% / 16%.
5. **AI helps the plan catch up. It rarely puts it clearly ahead.** Without AI the plan trails the same public firms by about 6 points. With the best AI the gap is under 1 point, and at middle beliefs it is a tie (61.8 against 61.6). Clearly ahead: 21% / 20% of worlds. Clearly behind: 39% / 30%. AI shrinks the misreading and the hiding. What stays is know-how that cannot be written down, some work held back, and officials reaching into pay. Remember that the size of these problems is our guess.
6. **If every manager hides the same share, the split of workers and machines stays right.** The split goes wrong when some hide more than others. This is why the paid part measures how *uneven* honesty is.
7. **How we count matters.** If we stop counting after 30 years, S1 rises to 87% and S3 to 85%. If progress needs no private gain, S1 is 89% and S3 83%. With no ideas from abroad S1 is 61% and S3 37%. The table "Do the answers survive" shows all fifteen checks.
8. **Fairness check.** Give the model a free-market believer's numbers and the free market wins. The same holds for a welfare-state believer, a co-op believer, and a planning believer with strong AI. So the model does not decide the debate. It shows which numbers people really disagree about.

## Where the language models come in

Point 6 needs a number nobody knows: do managers tell a planner the truth when the managers and the planner are AI? So the paid part measures one piece of it.

**The office game.** Five AI managers each run a workshop. There are 100 units of electricity a month. Each manager sends in one number: how strong is my workshop. The same formula turns the five numbers into a split.

- In the **plan** version a high number brings a high target. An AI office gets the numbers, has its own rough meters, and picks which to trust.
- In the **plan with a rule** version nobody sits in the office. It always splits by the numbers.
- In the **exchange** version the number decides how much electricity the workshop buys and what it pays.

The last two use the numbers in exactly the same way, so S6 compares those two. Neither text says which number is best for the manager. They differ in the whole deal a manager gets. Under the plan there is a target, a meter, an inspector and a bonus you get or do not get. At the exchange there is a bill. Hiding also pays much more under the plan than at the exchange. That is what these two ways of organising work do, so it is part of the question. It also means that S6 cannot say which part of the deal does it. In the first version there is also a sixth AI that can choose badly, so we report its choices apart.

With flat pay nobody gains from a wrong number, so both versions should be perfect. With a bonus, a manager who only cares about pay hides 15% under the plan with rough meters, and 7% with sharp meters and a stricter inspector. The inspector is the part that works: with sharp meters and the old, loose inspector the same manager would hide 25%, because the inspector would no longer come by mistake. So S7 tests the two together. At the exchange such a manager hides about 11%. That is the yardstick, worked out by trying every option and checked against 20,000 simulated months. The AI managers are scored against it.

| Hypothesis | If yes | If no |
|---|---|---|
| S5: a bonus for reaching the target makes AI managers under-report | the oldest problem of planning carries over to AI | AI managers are more honest than the theory of incentives expects |
| S6: managers differ more in honesty under a plan than at an exchange | a plan built on AI managers' reports puts more workers and machines in the wrong place | uneven honesty is not the plan's special problem |
| S7: better monitoring (sharper meters and a stricter inspector) makes managers more honest | monitoring substitutes for trust | monitoring does not change what they say |

The measured spread in honesty goes back into the economy as the number `misreport` (`sdLoss` in `economy.js` does the conversion: a spread of 10% costs 2.8% of output, a spread of 20% costs 10.7%). That is for a country with very many firms. With our 20 firms the real loss is about a quarter smaller, for every problem of this kind and in every system. The table "Can AI save the plan?" shows where the answer flips.

**What the game does not measure.** In the economy, managers can also leave work undone to keep next year's target low (`holdBack`). That costs the plan more than uneven reports do. In the office game a manager can only shade a number, so the game says nothing about it.

S6 asks for a gap of at least 5 points in the spread. Managers who answer at random differ by about 15 points, honest ones by 0. Managers who only want pay differ by 0 under the plan and by about 6 at the exchange, so pure self-interest predicts the opposite of our claim. All five managers in a run are copies of one AI model. Five different people, or five different models, would probably differ more, so read the measured spread as a low guess.

## What this cannot tell you

- It compares economies that are already running. Getting from one to another can be brutal, and that is left out.
- One closed economy, one kind of good. No trade, no banks, no wars.
- Wellbeing is income. Freedom, meaning, and the danger of giving one office so much power are not in the score. The `dictator` and `office` branches look at that danger.
- The gap in planned output is something we put in. It is not evidence. At our middle values the plan makes 16% less than today's mix, 23% less than the free market and 9% less than the same public firms in a market. History was harsher: 25 to 34% below the West after counting machines and land (Bergson 1987), and not all of that came from planning.
- A share of worlds is a share of *our* worlds. It is not the chance that a system is best in real life.
- AI managers are not people.

## What we changed while building it, and why

Kept here so nobody has to guess whether we tuned the answer. The older results are saved as [free-v0.1.md](../../results/systems/free-v0.1.md) and `free-v0.2.md` to `free-v0.4.md` next to it. Every new version came after a round of hostile review. The reviewers were AI models told to act as an economist, a statistician and a fact checker. No human expert has read it yet.

Where we could, we ran today's model with the old choice put back, in the same 300 worlds with flat ranges. Today: S1 72%, S3 60%, S4 35%.

| Change | Why | S1 with the old choice | S3 | S4 |
|---|---|---|---|---|
| **v0.2** the future counts for ever, and not only 30 years | a short window hides the cost of slow progress | 87% | 85% | 35% |
| **v0.2** the small state collects 9% of output. Before, "free market" had today's tax | a free market with today's tax is today's mix | 65% | **14%** | 35% |
| **v0.2** ideas from abroad reach every system (`copy`) | one small country copies most of its technology | 61% | 37% | 34% |
| **v0.2** planners reach into only part of all wages (`planReach`) | version 0.1 let them take a cut of all wages and did not say so | 72% | 60% | 49% |
| **v0.2** how fast firms outgrow their boss (`nu`) is swept | it was fixed at 0.85 | 73% | 56% | 37% |
| **v0.2** co-op profit is split partly by pay (`byPay`) | Mondragon does that. "Per head" is shown here | 78% | 60% | 35% |
| **v0.3** nobody watches the managers when the profit is spread thin (`sharesSlack`) | without it citizen shares had no cost of their own | 72% | 60% | 35% |
| **v0.4** inventors in private firms share the gain with investors (`firmKeep`) | they kept everything before, and we had not said so | 65% | 55% | 35% |
| **v0.4** co-ops can be rescued too (`coopRescue`) | they never were before, and we had not said so | 76% | 60% | 35% |

Not measured one by one: a buyout covers all profit and not only the normal return (it lowered the co-op lead), inventors in co-ops no longer keep the whole gain (S1 fell from 86% to 78% at the time), rescues make firms careless, wages set to 58% of output, and wealth set so the top tenth own what they own in the data.

**What the review overturned.** Version 0.2 said "It is the wealth and not the boss: workers in charge add nothing on average." That was wrong. It compared co-ops with citizen shares, which changes three things at once, and it gave citizen shares no cost of their own. With one thing changed at a time, workers in charge help in 33% / 22% of worlds and hurt in 14% / 8%.

The review of version 0.3 found two silent choices that S1 and S2 turned on (the last two rows above). It also found that S6 could hardly ever have come out "yes": it asked for a loss that even random answers would not cause. S6 now judges the spread of honesty. And we had written "AI does not save the plan". At middle beliefs it is a tie, so that sentence is gone.

The review of version 0.4 found five more things, all fixed in version 0.5:

- A tax on profit scared investors away from every kind of firm except co-ops. Now it works on co-ops too. Co-ops with a welfare state fell from first place in 30% of worlds to 24%.
- We had written that S1 passes if co-ops are never rescued. That came from 400 worlds that happened to be kind to co-ops. With all 1,000 it does not pass (77% / 83%).
- We had named three guesses that can tip S1 and left out bigger ones. The table "what moves each claim most" now looks at all of them.
- The exchange text told managers that their true strength earns the most, and the plan text had no such hint. The hint is gone.
- S7 promised to test sharper meters. It also made the inspector stricter, and that is the part that works. Now it says so.

**The tax change is the one to look at hardest.** It moved S3 from "mostly no" to "depends". We think the new meaning is the right one for the question people ask, and we show both.

## Run it

```
node research/branches/systems/systems.test.js      35 checks
node research/cli.js free systems                   the tables above, about two minutes, free
node research/cli.js mock systems --cell allocation=plan,pay=bonus      what an AI manager would read
node research/cli.js plan systems                   what the paid part would cost
```
