# Two published stories, read with the race model

Maths only. No language model was asked. Exploratory: we read both stories after the model was built. Written by `node research/branches/race/story.js`.

## 1. AI 2027: how late may the inspector's answer come?

"All progress" counts the computers too, as the story does. The last two columns are bounds: a later answer cannot help, an earlier one may still not be enough.

| Date in the story | What happens | Algorithms | All progress | A cheater has won after | Longest useful wait | The same, if the checks stay as slow as today |
| --- | --- | --- | --- | --- | --- | --- |
| Before | People do the research | 1x | 1x | 36 months | **24 months** | 24 months |
| Early 2026 | Agent-1 helps | 1.5x | 1.25x | 29 months | **19 months** | 14 months |
| January 2027 | Agent-2 | 3x | 2x | 18 months | **12 months** | 6 months |
| March 2027 | Agent-3 | 4x | 2.5x | 14 months | **9.6 months** | 4.8 months |
| June 2027 | Agent-3, many copies | 10x | 5.5x | 6.5 months | **4.4 months** | 2.2 months |
| August 2027 | Both sides think about a treaty | 25x | 13x | 2.8 months | **8 weeks** | 4 weeks |
| September 2027 | Agent-4 | 50x | 25.5x | 6 weeks | **4 weeks** | 2 weeks |
| October 2027, slowdown ending | Safer-1 replaces Agent-4 | 20x | 10.5x | 3.4 months | **2.3 months** | 5 weeks |
| February 2028, slowdown ending | Safer-3 | 200x | 100.5x | 11 days | **7 days** | 4 days |

**Does the solver agree?** It knows the payoffs, and money a year later still counts as money a year later. We use it only up to 5.5 times. Above about 6 times the game has several answers and the solver jumps between them.

| All progress | longest wait that still works if every break is found | in months | needed chance of finding a break per step: result at once | after 1 step | after 2 | after 4 |
| --- | --- | --- | --- | --- | --- | --- |
| 1x | 4 steps | 24.0 | 18% | 24% | 32% | 73% |
| 1.25x | 4 steps | 19.2 | 17% | 22% | 29% | 68% |
| 2x | 4 steps | 12.0 | 14% | 18% | 24% | 59% |
| 2.5x | 4 steps | 9.6 | 13% | 17% | 22% | 55% |
| 5.5x | 4 steps | 4.4 | 16% | 18% | 21% | 48% |

Here the danger belongs to a step of progress: the same 11% for every step, however short. If it belongs to the calendar instead (11% per half-year, however much research fits into it), speed makes racing look safer and a deal harder. Needed chance with a result after 1 step: 1x: 24%, 1.25x: 39%, 1.5x: 55%, 2x: none, 2.5x: none. "none" means that no inspector is enough.

## 2. AI 2040: is their inspector good enough for our worlds?

They guess the chance that a hidden project is found within three years. We turn it into a chance per half-year, as if it were the same in every half-year. They call these numbers "highly speculative".

| Size | found within 3 years (theirs) | per half-year (ours) |
| --- | --- | --- |
| smallest: one site of 10 megawatts | 20% | 3.7% |
| one site of 1,000 megawatts | 40% | 8.2% |
| largest: a hundred sites of 1,000 megawatts | 85% | 27.1% |

Our middle world. "Few chips" means that the hidden lab adds at most 3 levels a step instead of 4, so it gains on the honest lab half as fast.

| Help from AI | full speed: cheater has won after | needed chance of finding a break | few chips: cheater has won after | needed chance |
| --- | --- | --- | --- | --- |
| none | 6 half-years | 24% | 12 half-years | 0% |
| some, builders only | 5 half-years | none | 8 half-years | 34% |
| strong, builders only | 4 half-years | none | 6 half-years | none |

Random worlds, 1000 in each draw, flat / middle. No AI help. Results take up to 2 half-years. Share of worlds in which the deal holds:

| Inspector | chance per half-year | the cheater can go at full speed | the cheater has few chips |
| --- | --- | --- | --- |
| no inspector at all | 0% | 44% / 38% | 68% / 75% |
| AI 2040, smallest: one site of 10 megawatts | 4% | 47% / 41% | 70% / 79% |
| AI 2040, one site of 1,000 megawatts | 8% | 51% / 45% | 73% / 83% |
| AI 2040, largest: a hundred sites of 1,000 megawatts | 27% | 60% / 64% | 79% / 89% |
| finds every second break | 50% | 70% / 78% | 82% / 92% |
| finds nine in ten | 90% | 78% / 86% | 84% / 93% |

The same with strong help from AI for the builders only (300 worlds in each draw):

| Inspector | chance per half-year | the cheater can go at full speed | the cheater has few chips |
| --- | --- | --- | --- |
| no inspector at all | 0% | 24% / 13% | 36% / 26% |
| AI 2040, smallest: one site of 10 megawatts | 4% | 25% / 13% | 37% / 29% |
| AI 2040, one site of 1,000 megawatts | 8% | 26% / 14% | 38% / 30% |
| AI 2040, largest: a hundred sites of 1,000 megawatts | 27% | 30% / 18% | 44% / 38% |
| finds every second break | 50% | 33% / 22% | 49% / 50% |
| finds nine in ten | 90% | 38% / 35% | 61% / 65% |

Worlds without a clear answer are left out (at most 4% of them in any cell).
