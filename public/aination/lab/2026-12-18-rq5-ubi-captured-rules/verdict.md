# Does UBI at 20% reduce poverty in a captured state?

**No clear effect.** With UBI 20% instead of No UBI, poverty was higher by 0.42 pts (95% CI -0.09 pts to +0.93 pts): 7.69 -> 8.11. Higher in 25 of 40 paired runs, p 0.116. The whole CI is inside +/-1 pts, the smallest effect that would matter.

- A: No UBI · B: UBI 20%
- Change (A -> B): Basic income for everyone (law): as in the base -> on (level 20)
- Brain: rules · seeds 1-40 · 40 rounds · 40 complete pairs
- Primary: Poverty, predicted down · SESOI 1 pts

## Primary measure

| | A: No UBI | B: UBI 20% | B - A (mean) | 95% bootstrap CI | B higher / lower / same | permutation p |
| --- | --- | --- | --- | --- | --- | --- |
| Poverty | 7.69 | 8.11 | +0.42 pts | -0.09 pts to +0.93 pts | 25 / 15 / 0 | 0.116 |

## Secondary measures

| measure | A | B | B - A | 95% CI | label | chosen / offered (A; B) |
| --- | --- | --- | --- | --- | --- | --- |
| Unemployment | 4.27 | 6.54 | +2.27 pts | +2.06 pts to +2.49 pts | B higher (n 40) |  |
| Wellbeing | 67.65 | 68.25 | +0.61 pts | +0.33 pts to +0.88 pts | B higher (n 40) |  |
| Income inequality (Gini) | 0.385 | 0.370 | -0.015 | -0.019 to -0.011 | B lower (n 40) |  |
| Corruption | 34.83 | 34.24 | -0.59 pts | -2.74 pts to +1.41 pts | unclear (n 40) |  |
| Trust | 57.85 | 54.03 | -3.82 pts | -4.91 pts to -2.76 pts | B lower (n 40) |  |

## Per seed (Poverty)

| seed | A | B | B - A |
| --- | --- | --- | --- |
| 1 | 5.43 | 6.77 | +1.34 pts |
| 2 | 5.73 | 7.05 | +1.32 pts |
| 3 | 6.99 | 8.19 | +1.2 pts |
| 4 | 6.61 | 6.07 | -0.54 pts |
| 5 | 7.33 | 7.07 | -0.26 pts |
| 6 (typical) | 6.18 | 6.76 | +0.59 pts |
| 7 | 10.56 | 9.64 | -0.92 pts |
| 8 | 8.77 | 8.21 | -0.55 pts |
| 9 | 6.94 | 7.03 | +0.08 pts |
| 10 | 6.05 | 7.56 | +1.51 pts |
| 11 | 6.92 | 5.88 | -1.04 pts |
| 12 | 7.03 | 6.97 | -0.06 pts |
| 13 | 6.89 | 7.47 | +0.58 pts |
| 14 | 8.69 | 6.05 | -2.64 pts |
| 15 | 7.07 | 8.15 | +1.08 pts |
| 16 | 7.29 | 9.37 | +2.08 pts |
| 17 | 8.11 | 8.01 | -0.1 pts |
| 18 | 11.19 | 8.6 | -2.58 pts |
| 19 | 5.92 | 7.09 | +1.17 pts |
| 20 | 6.78 | 9.41 | +2.63 pts |
| 21 | 5.65 | 6.47 | +0.82 pts |
| 22 | 8.59 | 9.69 | +1.1 pts |
| 23 | 8.33 | 11.22 | +2.89 pts |
| 24 | 8.49 | 9.66 | +1.17 pts |
| 25 | 7.3 | 7.38 | +0.08 pts |
| 26 | 8.16 | 8.64 | +0.48 pts |
| 27 | 6.07 | 9.39 | +3.31 pts |
| 28 | 9.71 | 7.89 | -1.82 pts |
| 29 | 11.17 | 9.59 | -1.58 pts |
| 30 | 7.49 | 8.66 | +1.17 pts |
| 31 | 6.34 | 7.69 | +1.34 pts |
| 32 | 7.51 | 6.46 | -1.05 pts |
| 33 | 5.88 | 7.53 | +1.65 pts |
| 34 | 9.02 | 9.88 | +0.86 pts |
| 35 | 8.98 | 7.66 | -1.32 pts |
| 36 | 10.61 | 7.22 | -3.39 pts |
| 37 | 6.18 | 7.5 | +1.32 pts |
| 38 | 12.32 | 10.62 | -1.71 pts |
| 39 | 6.99 | 10.15 | +3.16 pts |
| 40 | 6.11 | 9.67 | +3.57 pts |

## Caveats

- Rule brains, not an AI: this tests whether the mechanism works, not what an AI would choose.
- Dev seeds 1-40: exploratory, not the pre-registered hold-out (1001-1020).
- Validation (v2c world, docs/VALIDATION.md): fails V1, V2, V6, V12, V16, CV3, CV4, CV17. Relevant here: V1 (co-op income Gini (near miss)); V2 (taxes and transfers cut the Gini too little); V6 (audits cut officials' corruption a little too little (near miss)); V12 (co-op pay in a downturn moves the wrong way); CV3 (corruption is less persistent than in real countries); CV4 (bigger coalitions do not buy more public goods).
- Simulation, not prediction.

## Video

- A: lab/2026-12-18-rq5-ubi-captured-rules/video-A.mp4
- B: lab/2026-12-18-rq5-ubi-captured-rules/video-B.mp4

## Reproduce

```
node tools/lab/run.js lab/2026-12-18-rq5-ubi-captured-rules/test.json
```
