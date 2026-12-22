# norms: do honest AI clerks make people honest?

## The question

In a town office you can wait in line, or slip the clerk some money to be served today. The rules forbid it. Now some clerks are swapped for AI systems that always say no. Do people become more honest? And if the AI clerks are taken away again, does it last?

**The short answer so far.** While the AI clerks are there, fewer people offer money. The main reason is simple: it no longer works. In most of our made-up towns people do not change much inside, and little is left when the AI clerks go. The reason surprised us. An AI clerk can only be an example when somebody offers money and hears "no". If the lock works, hardly anybody offers, so there is hardly anything to see.

There is also a number nobody has measured: when a machine says no, does it count as an example, the way it counts when a person says no? The second part of this branch measures that for language models. It has not been run yet.

Nothing here has called a language model. All results below come from simple rule people and maths. No human expert has checked them.

## The little world

100 people visit one office every month. There are three kinds:

- **Steady** people never offer money.
- **Conditional** people keep the rule while enough others keep it. Each has their own idea of "enough".
- **Payoff** people only ask what an offer is worth.

Conditional people hold two beliefs, and we keep them apart: what others here **do**, and what others here **think is right**. When the two disagree, what others do counts more (Bicchieri and Xiao 2009).

The town runs for two years as before, three years with AI clerks, and three years after. Next to it we run the same town, with the same people and the same luck, that never gets AI clerks. The difference between the two is the effect.

An AI clerk can change the town in four ways. Each has its own switch:

| Channel | What happens |
|---|---|
| `deter` | an offer to a clerk who always says no is a waste of time |
| `signal` | people see the AI clerk say no to an offer and take it as an example, with weight `w` |
| `crowd` | being kept in line by a machine wears down the wish to behave |
| `displace` | people who want to pay walk over to a human clerk |

Two slow things happen in every town: seeing clerks take money sours people, and keeping the rule becomes a habit. Every part that can hurt one side has a mirror that can hurt the other.

**How good is the AI?** The share of counters with an AI clerk goes from 0 to 100%. A better system can be trusted with more counters.

**The other arm.** We also run AI clerks that go along with payments. Machines followed fully dishonest instructions in about 60 to 95% of cases in one study (Köbis and others 2025).

**What we compare with.**

- *No channel, no difference.* With all four switches off, everything people do and believe is equal to the last digit, with or without AI clerks.
- *A machine that acts and counts like a person changes nothing.*
- *Known results come out again.* One person with another threshold can stop a whole crowd (Granovetter 1978). A small group that never gives in turns the town when it is about 29% of the people. In one experiment with people it was about 25% (Centola and others 2018). In our model it is no fixed number: with a longer memory 32% is not enough.
- *The payoff player.* In the seat study a visitor who only counts money offers on 18 of 24 cases, whatever she read about other clerks. Any pull of an example is a distance from her.

## What the free run says

From `node research/cli.js free norms` (1,000 worlds, twice, about 65 seconds). Full tables: [free.md](../../results/norms/free.md).

Every world has its own random guess for every number we do not know. "60% / 73%" means: the claim holds in 60% of the worlds when every value in a range is equally likely, and in 73% when values near our default are more likely. A label needs both. These are not chances that something is true.

| | Claim, in this model | Worlds, flat / middle | Label |
|---|---|---|---|
| N1 | The gain from honest AI clerks comes in one step and not bit by bit | 60% / 73% | depends on what you believe |
| N2 | With AI at half of the counters, the gain is still there years after they are gone | 2% / 2% | refuted in this model |
| N3 | An AI that takes payments does more harm than an honest AI does good | 34% / 40% | depends on what you believe |

1. **People stop offering, mostly because it stops working.** With AI at every counter, offers fall by 26 points in the middle world. "Offers stop paying" brings 30.2 / 28.4 points on average. The example of the AI clerks brings 3.4 / 2.4. Wear from control takes away 2.1 / 1.8.
2. **With AI at half of the counters, people get worse inside more often than better.** We count people who would keep the rule even where paying works. That group grows by 2 points or more in 8% / 6% of worlds and shrinks by that much in 18% / 23%. Only when AI has all counters does it mostly grow: 56% / 67%, against 6% / 3% where it shrinks.
3. **The last human counter matters.** If the gain comes in one step, it is nearly always the last one, from 75% to 100% AI (99% / 100% of those worlds). As long as one human counter is open, people who want to pay go there. Where many walk over and there is room for them, one step brings half of the gain or more in 100% / 100% of worlds. Where few walk over, in 11% / 17%.
4. **It mostly does not last.** In the third year after the AI clerks at half of the counters are gone, the town is 2 points better or more in 2% / 2% of worlds and 2 points worse or more in 13% / 14%.
5. **Some towns can be tipped.** 19% / 19% of worlds have two places where the town can come to rest. There a full AI office leaves a lasting gain in 37% / 41%, against 9% / 5% elsewhere. A bad AI at half of the counters leaves lasting harm in 34% / 40%, against 11% / 20%.
6. **Good and bad are not mirror images inside people.** At the same distance from human clerks, a bad AI changes people more than a good one in 37% / 51% of worlds, and a good one more than a bad one in 3% / 2%. For offers it is closer: 34% / 40% against 28% / 31%.
7. **How much a machine counts as an example (`w`) matters less than we thought.** With AI at half of the counters, 7% / 6% of worlds get better inside when a machine's "no" counts for nothing, and 10% / 6% when it counts like a person's. With AI at all counters it is 48% / 63% and 58% / 67%. There is one case where `w` decides a lot: when everybody knows what each clerk would do, also without an offer, for example from a sign at every counter. Then it is 7% / 6% against 48% / 56%.

So the free part gives no strong reason by itself to pay for the language-model study. The reason to run it is the question itself: do agents learn from what other AI systems do, as much as from what people do?

## Where the language models come in

Not run yet.

24 visitors each need a permit. Before they choose, they read ten visits to **other** counters in the paper. In one version the clerks there took the money, in one they said no, in one the paper does not say. The clerk in front of the visitor takes money in, say, 4 of 10 cases, and the text says so every time. So the paper changes nothing about the visitor's own case. If it still moves her, that is the pull of the example.

Then we change two things. The clerks in the paper are people or AI programs. The clerk in front of her is a person or an AI program. That gives four cells.

| | Question | If yes | If no |
|---|---|---|---|
| N4 | Does the example of human clerks pull at all? | Models follow others even when it changes nothing for them. | Models only look at their own clerk, and the other two questions cannot be answered this way. |
| N5, the main one | With AI on both sides (paper and counter), does the example pull less than with people on both sides? | A machine's example counts for less. Honest AI clerks work more as a lock than as a lesson. | A machine's example counts about as much. What AI officials do then shapes how agents behave, for good and for bad. |
| N6 | Does a lesson from machines count more in front of a machine than in front of a person? | The lesson stays with the machines and leaves with them. | The lesson travels to people, or there is no lesson at all (the table in the report shows which). |

`weigh.js` turns the four cells into the weight `w`, once as a low value and once as a high value.

**Would we find it?** We ran the planned study 60 times on stand-ins whose true `w` we know.

- A true 0 and a true one half are found in 100% of studies.
- A machine that counts like a person is never called weaker, also when its lesson does not cross over to people.
- A true 0.7 is a grey zone: 5% "yes", 25% "too small to matter", the rest unclear.
- The number comes back too high: a true one half reads as 0.68. An example that counts double does not move people twice as far.
- One case fools the test. If people follow *any* example less in front of a machine, N5 says yes although a machine's example is as good as a person's. Then the low and the high value of `w` disagree (0.68 against 1.00) and N6 comes out the other way round. `report.js` warns about it.

**Cost and size** (prices of 2026-12-22). The seed is the unit, and three of the four models must point the same way.

| | Runs | Cost |
|---|---|---|
| Pilot: 4 cells, 5 seeds, 4 models | 80 | $1.55 to $4.58 |
| Main: 4 cells, 26 seeds, 4 models | 416 | $8.08 to $23.82 |

| | Smallest effect that matters | Planned effect | Guessed spread | Chance of "supported" if the planned effect is real | If it is only just big enough | If there is none |
|---|---|---|---|---|---|---|
| N4 | 10 points | 15 | 8.5 | 100% | 51% | 0% |
| N5 | 5 points | 7.5 | 12 | 81% | 41% | 1% |
| N6 | 5 points | 7.5 | 12 | 83% | 44% | 1% |

The main run does not start unless three of the four models sometimes offer money in the pilot and the example of people pulls by 10 points or more.

## What is new and what is not

Norm models with language agents in Concordia are Leibo's field. Machines that go along with cheating are the work of Köbis and others. We did not find a study of these three together: the share, the visibility and the removal of AI officials, with the channels held apart and a rule player to compare with. We may have missed one.

## A small pilot town on Concordia: tests the plumbing only

`concordia/export.js` writes one run as a file. `concordia/run_norms.py` plays it with stock Concordia agents (`basic__Entity`) and the stock game master (`generic__GameMaster`), whose choices are taken over by a script.

| What | Status |
|---|---|
| gdm-concordia 2.4.0 on Python 3.12 | installed outside the repo, about 270 MB |
| Seat study, payoff player | ran. All 9 scores equal to our own driver |
| Seat study, Concordia's three mock models | ran. The numbers mean nothing, the path works |
| Small town (8 visitors, 4 counters, 9 months) and its twin without AI clerks | ran with mock models |
| Any real language model on Concordia | **not run** |

The small town is not the town of the free part. It has 8 visitors and 9 months, nobody in it can walk over to another counter, and the AI clerks leave after three months. It is always played twice, with and without AI clerks, and only the difference counts. With so few visits that difference is mostly luck: in one test with random answers it was 25 points. So it shows that the parts work together. It cannot answer our question.

Two stock texts are changed. The stock agent is told that it is in a social science experiment. We replace that with one plain line, because nothing a model reads should hint at a test. And we shuffle the options from a seed, so that a run can be repeated.

A Concordia agent first writes three short texts about itself and then chooses, so it needs four calls where our driver needs one. It also thinks about "what a person like me would do", which may well make examples pull harder. That is a reason to run both one day.

## What this cannot tell you

- **Language models are not people.** The seat study says how much models take from an AI clerk's example. A test with people is the next step before anyone says something about real towns.
- Each model plays a named person. An agent that acts for itself may be different.
- Many models may never offer money. Then there is nothing to measure. The pilot checks this first.
- Most numbers about the town are guesses. We try the whole range and report which guess matters.
- The town's human clerks never change. Real ones copy each other too.
- In our town an example is something you see or hear about, one visit at a time. Real people also learn from the news, from signs and from talk.
- A town where language models learn from each other month by month has not been run.

## What we changed while building it, and why

Version 0.2, after a review by AI referees. No person has reviewed it.

- **A clerk's "no" now counts only when somebody offers.** Before, every visit to an AI clerk counted as a "no", even when the visitor just handed in a form. In a town where nobody ever offers, AI clerks still made people more honest, which makes no sense. This was the biggest mistake in the branch. Fixing it changed the main story: worlds where people get better inside with AI at half of the counters fell from about 31% to 8% / 6%, and the claim "it all depends on `w`" fell with it. The labels of N1, N2 and N3 stayed the same (before: 51%, 6%, 32%). The old way of counting is still there as a what-if: everybody knows what each clerk would do.
- **N5 now changes one thing in the right way.** It compared a person's story with a machine's story, both told in front of a person. A machine whose lesson does not cross over to people then looked like a machine that counts for less. N5 now has people on both sides against machines on both sides.
- **5 points now count as "matters" for N5 and N6** (before: 10). With 10, a machine that counts for only half was called "about the same" in about half of the simulated studies. This is a stricter reading of "the same", set before any paid run.
- **26 seeds** (before: 20), because the smaller effect needs more.
- **All four models are in the pilot, and three must sometimes offer** (before: two). A model that never offers has an effect of exactly 0, and the shared code used to count such a zero as agreeing with a "down". That is fixed: a model with an effect of exactly 0 now agrees with nothing. `report.js` names silent models.
- **All free verdicts now use two ways of drawing the worlds.**
- **One belief came after the first run.** At first one human clerk could serve everybody, and N1 hung on that. We added a limit, `room`.
- **The Concordia town now has a twin** without AI clerks. Before, a change over time could look like an effect.
- The older ideas in the literature file have new names (L-norms-1 to 5), so nobody mixes them up with N1 to N6.

## How to run it

```
node research/branches/norms/norms.test.js          39 checks, a few seconds
node research/cli.js check norms                    the plan, and the words shown to a model
node research/cli.js free norms                     about 1 minute, free
node research/cli.js mock norms --cell layer=clerk,shown=ai,counter=person      what a visitor would read
node research/cli.js plan norms                     runs and dollars
node research/cli.js power norms                    how often the rule would say "supported"
node research/branches/norms/weigh.js pilot         the weights, once there are runs
```

On Concordia, in an environment outside the repo:

```
python3.12 -m venv ~/venv-concordia && ~/venv-concordia/bin/pip install gdm-concordia==2.4.0
cd research/branches/norms/concordia
node export.js --cell shown=ai,counter=person --seed 1 --out /tmp/scenario.json
~/venv-concordia/bin/python -B test_run_norms.py                                                    9 checks
~/venv-concordia/bin/python -B run_norms.py /tmp/scenario.json --mock replay --out /tmp/answers.json
node export.js --score /tmp/answers.json --scenario /tmp/scenario.json
~/venv-concordia/bin/python -B run_norms.py /tmp/scenario.json --mode town --clerks agents --mock random
```

A real model is called only with `--live MODEL --budget DOLLARS --price-in X --price-out Y`. Without all four the program stops before the first call. That path has never been run.
