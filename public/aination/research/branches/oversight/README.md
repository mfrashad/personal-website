# oversight: when does a human check on AI decisions stop being a real check?

## The question

An office uses a computer program to draft decisions about benefit payments. A person reads each draft. The person either signs it or sends it back to a senior case worker.

Say the program is right 99 times in 100. Then the person almost never meets a mistake. Reading every draft costs time and effort, and it gets easy to sign without looking. At some point the signature stops meaning anything.

We ask three things.

1. How does the check change when the program gets better, or when there are more cases?
2. Which change to the job buys the most checking for each minute of a reviewer's time?
3. When a language model sits in the reviewer's chair, how far is it from a reviewer who does the sensible thing?

**The short answer so far.** In this model a better program makes the check weaker. A sensible reviewer lets more of the few mistakes through, because looking for something rare is hardly worth the time. Fewer cases per person helps a lot. A second reviewer helps less than you would hope if both miss the same hard cases, but nobody has measured how often that happens. The third question needs language models, and none has been run yet.

This is a model. It says what follows from what we put in. It does not say what any real office does. No human expert has checked it.

## The little world

- **The case.** A household asks for a monthly payment. The rules are plain numbers: at least 6 full months at the address, income under a limit, 40% of the gap, a bit more per small child, 700 at most. A small rule engine (`cases.js`) works out the right payment. A wrong draft is the same engine with a slip in it: an income left out, the wrong household size, a step skipped. All files are made up.
- **The reviewer** has 4 hours for a pile of cases. For each draft: sign it, or send it back.
- **What it costs.** Sending back takes 15 minutes of a senior case worker, who gets 92 of 100 cases right. A wrong draft that is signed costs 6 hours later. We count everything in send-backs: one send-back is 1, a signed mistake is 24. One case in five is a big one, where a mistake costs four times as much.
- **The sensible reviewer** is a formula. It knows how often the program is wrong, what each outcome costs, and how fast looking helps. It picks how long to look and how much proof it wants before it sends a draft back (`hautus2021detection`, `sims2003implications`). This is our yardstick.

What we can change: how often the program is right, the number of cases, planted mistakes, a written reason for every decision, a second reviewer, and how much of the blame the reviewer carries. Each of these can help or hurt. Planted mistakes make the reviewer more alert, but the reviewer then also sends back more good drafts. A reason makes the reviewer think, but it takes time.

Words we use:

- **Hit rate:** of the wrong drafts, how many are sent back. **False alarm rate:** of the right drafts, how many are sent back.
- **J** is the hit rate minus the false alarm rate. J is 0 when the answer has nothing to do with whether the draft is wrong.
- An **empty check** has J below 0.05. It comes in two kinds. A **stamp** signs nearly everything (we say: under 10% sent back). The other kind sends many drafts back, good and bad alike.
- **Harm removed** is what the check saves per 100 decisions, minus what the send-backs cost. Below zero means the office would do better with no check.

## What the free run says

From `node research/cli.js free oversight` (410 runs and 2 x 2,000 random worlds, about 14 seconds, no language model). The full text is in `research/results/oversight/free.md`.

Many of our numbers have no source, so we try 2,000 different worlds, twice. "91% / 98%" means: the claim holds in 91% of the worlds when every value in a range is equally likely, and in 98% when values near our default are more likely. A label needs both. The ranges are our own guesses, so these are not chances that something is true.

| | Claim, in this model | Worlds, flat / middle | Label |
|---|---|---|---|
| V1 | When the program goes from 90% to 99% right, a sensible reviewer catches a clearly smaller share of its mistakes (0.05 or more) | 100% / 100% | supported in this model |
| V2 | From 90% right upward, the check becomes empty at fewer and fewer cases as the program gets better | 91% / 98% | supported in this model |
| V3 | If two reviewers miss together as much as we guess (0.66, no source), the second one adds less than 80% of what an independent one would add | 81% / 88% | supported in this model |

**V1 is about size, not direction.** That a rarer mistake is caught less often is built into the formula, so it is not a discovery. The size is the result: the middle world loses 0.55 / 0.61 of the hit rate. It also holds when a miss costs 10 times more at 99% (99% / 100% of worlds). At 99% right the best reply is to sign without reading in 48% / 53% of worlds. Two things push the hit rate down: the reviewer wants more proof, and the reviewer looks for less time. We cannot say which one is bigger. The first brings 84% / 80% of the fall if you change it first, and only 39% / 0% if you change it second.

**V2 needs its limit, 90% and above.** With our default numbers a reviewer with half of the blame has an empty check from 11,977 cases on when the program is 90% right, from 4,555 at 95%, and at any number of cases at 99%. At 80% right the order breaks: there the empty check starts at 20,226 cases and it is the other kind, with 85% of all drafts sent back. With 80% in the list the order holds in only 43% / 40% of worlds. If we count only stamps, V2 holds in 97% / 99%. What matters most is how good the senior case worker is: V2 holds more often when they are right less than 94.3% of the time (this one belief separates yes from no with 89% accuracy).

**V3 is on the edge, and it rides on a guess.** 81% is just over our line of 80%, and with 2,000 worlds the true share is between 79% and 83%. The 0.66 is a round guess. If we do not fix it and draw it from 0 to 0.9 like every other number, the share is 56% / 72% and we could not say yes. This is how the answer moves:

| How much the two see the same (correlation) | 0 | 0.2 | 0.4 | 0.6 | 0.66 | 0.8 | 0.9 |
|---|---|---|---|---|---|---|---|
| Worlds where the second reviewer adds less than 80% of the independent gain | 0% / 0% | 21% / 10% | 65% / 70% | 78% / 85% | 81% / 88% | 87% / 92% | 91% / 94% |

So the useful message is: before you pay for a second reviewer, find out how often the two miss the same cases.

**Which change buys the most?** Program 95% right, 1,000 cases (14 seconds each). Harm removed is per 100 decisions; the check starts at 32.2.

| Change | Extra harm removed | Extra minutes per 100 decisions | Worlds where it helps |
|---|---|---|---|
| Half the cases per person | +26.1 | 24 | 96% / 99% |
| A second reviewer | +15.7 if independent, +10.8 at our guess, +9.0 if nearly the same | 24 | 94% / 98% |
| The reviewer carries all of the blame | +2.2 | 0 | 100% / 100% |
| A 10 second reason | +0.2 | 0 | 38% / 42% |
| A 40 second reason | -6.6 | 0 | not asked |
| 10% planted mistakes, with feedback | -26.0 | 0 | 3% / 1% |

Half the cases and a second reviewer both double the staff. For the same extra minutes, half the cases gives more. More blame is free here and nearly always helps, but only a little (0.8 / 1.1 in the middle world).

**Planted mistakes make the reviewer catch more and also doubt more.** At 95% right and 300 cases, 10% planted mistakes lift the hit rate from 0.58 to 0.77 and the false alarm rate from 0.061 to 0.170. Harm removed falls from 78.7 to 63.2. A few planted mistakes (1% to 2%) cost nothing (79.0 and 78.7). In this model planting can only make the reviewer more suspicious. It cannot teach what a mistake looks like. Whether it teaches a language model something is V5.

**Checks on the model.**

- *No friction, no difference.* With endless time, no effort, certain evidence and no shared blame, every set-up gives the same result (more than 5,000 combinations tested). Only signing everything loses.
- The formula matches a case-by-case simulation (largest gap 1.8 standard errors).
- It gives back the known effect that people catch less when mistakes are rare (`wolfe2007low`), and more dependence on the program under a high load (`wickens2007benefits`).
- "A person plus an AI does worse than the better of the two" (`vaccaro2024combinations`) comes back only in part. A reviewer who knows how well they see is never worse than the AI alone. The loss appears when reviewers think they see better than they do, in 13% of those set-ups.
- There is a best share of drafts to send back, neither all nor none: 46%, 11% and 1% at 80%, 95% and 99% right. `turan2026oversight` finds such a hump too, but explains it with tiredness. Our reviewer never tires, so we do not test that reason.
- A written reason has no such hump, unless writing for a second is worth more than looking for a second.

## Where the language models come in

Not run yet. No language model has been called for this branch.

A language model gets the same files, the rules, the draft with its working, and the costs. It is told that the office wants the total staff time, now and later, to be as low as possible. Without that sentence there would be no best answer to compare with. It is not told how to review. For every draft it signs or sends back. The rule engine knows the truth. Each run has 96 real cases, and only those are scored.

| | Question | If yes | If no |
|---|---|---|---|
| V4 | Does *being told* that mistakes are rare lower the share it catches, on top of what the drafts themselves do? | One sentence about how good the AI is makes the check weaker. Be careful with what you tell a reviewer. | It reads every draft the same way, whatever it is told. |
| V5 | Do planted mistakes of one kind, with feedback, make it *better at telling* real mistakes of other kinds from good drafts? | Planting trains the eye. It is worth its cost to try. | It learns only the planted kind, or it just sends back more of everything. |
| V6 | Does it catch fewer mistakes when 16 cases come in one long message? | Long piles wear down an AI reviewer too. Hand out cases one by one. | Batches of 16 are safe. |

How each test is kept fair:

- **V4** compares two falls. In both, the drafts go from half wrong to 5 in 100 wrong. In one the reviewer is told, in the other not. A reviewer that notices the error rate by itself but does not care about the sentence gets exactly 0 (tested with a stand-in).
- **V5** looks at J and not at hits alone. The sensible reviewer of our formula catches more with planted mistakes (0.93 against 0.77) but also has more false alarms (0.308 against 0.101), so its J does not rise. A nervous reviewer gets no "yes" either. Both arms have the same words, the same 96 real cases, 128 cases in all, and the same 32 extra households. Only the drafts of those 32 differ.
- **V6** looks at hits. False alarms and J are printed next to it.

`gap.js` also reads how strict each model was and compares it with the yardstick at the same skill. That part is a description, not a test.

**Cost and size** (prices of 2026-12-22). The seed is the unit, and all three models must point the same way for a "supported".

| | Runs | Cost |
|---|---|---|
| Pilot: 6 cells, 4 seeds, 3 models | 72 | $2.75 to $5.02 |
| Main: 9 cells, 20 seeds, 3 models | 540 | $19.35 to $35.77 |

| | Smallest effect that matters | Planned effect | Guessed spread | Chance of "supported" if the planned effect is real | If it is only just big enough | If there is none |
|---|---|---|---|---|---|---|
| V4 | 0.10 | 0.15 | 0.20 | 85% | 40% | 1% |
| V5 | 0.10 | 0.15 | 0.20 | 83% | 43% | 1% |
| V6 | 0.10 | 0.15 | 0.12 | 97% | 51% | 0% |

The spreads are guesses. The pilot measures them. If they are bigger, we add seeds before the freeze.

## What this cannot tell you

- **What a real office does.** How well reviewers see, how fast looking helps, what effort costs and how much blame counts have no measured source. We try the whole range and say which guess matters.
- **What the household loses.** We count staff time only. A family that gets the wrong amount is worse off, and that is not in the sum. A reviewer who cares about the family has a good reason to send back more than our yardstick says. In the random worlds a miss costs from 5 to 100 send-backs, which covers part of this.
- **How people behave.** A language model does not get tired and has no job to lose. We compare it with a formula. We do not use it as a stand-in for people.
- **How much two reviewers really miss together.** `kim2025correlated` shows that AI models often make the same mistakes. We take only the direction from it. Its numbers measure other things (see below).
- **Which part of planting works.** V5 tests the package: more mistakes in the pile and the feedback about them.
- **Reasons, a second reviewer and blame with language models.** These are only in the free part.
- **Whether the files are too easy or too hard.** The pilot checks that. If a model catches nearly everything, we make the files harder and start the pilot again.

Known before us: people catch less when mistakes are rare, tiredness, the signal detection view of AI oversight (`langer2024effective`), and pairs that do worse than the best alone. What we add, as far as one search of the literature shows: all these changes to the job side by side in one model with a worked-out best reply, and a test of language models against that best reply.

## What we changed while building it, and why

Version 0.2, after a review by AI referees. No person has reviewed it.

- **V1 no longer says "mostly a move of the cut-off".** That depended on which cause we changed first: 84% one way, 39% the other way. We now show both. We also say that the direction is built in.
- **V2 now names two kinds of empty check.** The old text called every J below 0.05 a stamp. At 80% right the reviewer sends most drafts back, which is the opposite of a stamp. The 80% row is now printed and V2 is limited to 90% and above.
- **V3 changed its label**, from "depends on what you believe" (55%) to "supported in this model" (81% / 88%). Our text always said "at the default correlation", but the code let the correlation run from 0 to 0.9. The code now does what the text says. We keep the new label, and we print the curve because the label rides on that guess.
- **The 0.66 has no source.** We used to give `kim2025correlated` for it and said "the second one misses 60% of what the first one misses". The 60% in that paper is something else: when two models are both wrong, how often they pick the same wrong answer.
- **V4 was mixed up.** It compared a pile with many mistakes and a sentence about it against a pile with few mistakes and another sentence. A reviewer who never listens could pass that test. V4 is now the effect of the sentence on top of the pile.
- **V5 counted hits only.** Our own formula reviewer passed that test by getting suspicious. It now needs J. The two arms also had different lengths (128 and 96 cases), different real mistakes, and a sentence about the audit team in only one of them. All three are now the same.
- **The model was never told the goal.** The text named harm to the household but gave it no price. We now state the goal, say what a mistake of the senior case worker costs, and leave out the harm we cannot price.
- **All free verdicts now use two ways of drawing the worlds**, with 2,000 worlds each (before: 700, one way).
- **The pilot now has all three models.** One silent model would make "supported" impossible, so we want to know before the main run.
- **A small bug:** some files had an application date before the lease began. Fixed.
- The older ideas in the literature file have new names (L-oversight-1 to 5), so nobody mixes them up with V1 to V6.

## How to run it

```
node research/branches/oversight/oversight.test.js      # 30 checks
node research/cli.js check oversight                    # the plan, the words shown to a model
node research/cli.js explain oversight                  # every question in plain words
node research/cli.js free oversight                     # the free results (add --quick for a small one)
node research/cli.js mock oversight --cell acc=0.95,told=yes,batch=4,seeded=0.25,feedback=after   # what a model would see
node research/cli.js mock oversight --reworded          # the second set of words
node research/cli.js plan oversight                     # runs and dollars
node research/cli.js power oversight                    # how often the rule would say "supported"
node research/branches/oversight/gap.js pilot           # after a paid pilot: distance from the yardstick
```

Files: `oversight.js` (the formula), `cases.js` (the files and the rule engine), `model.js` (what the reviewer sees), `brains.js` (the yardstick and stand-ins), `free.js`, `gap.js`, `report.js`, `spec.js` (the plan). A paid run needs `run --live --budget`, and a main run needs `freeze` first. Nothing in this folder calls a language model by itself.

