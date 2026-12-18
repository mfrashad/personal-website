# Hypothesis Lab (spec)

Goal: the owner can test any hypothesis himself, at any time, without code. One change between A and B, same world
and seeds. The output is a verdict, a story video and a notebook entry.

## 1. A test = one JSON file
```json
{
  "id": "rq5-ubi-captured",
  "question": "Does UBI at 20% reduce poverty in a captured state?",
  "base": { "env": "aination/Capture-Captured-Benevolent-v2", "mods": {}, "seats": {} },
  "a": { "label": "No UBI", "patch": {} },
  "b": { "label": "UBI 20%", "patch": { "mods": { "universal_basic_income": { "level": 20 } } } },
  "measures": ["poverty", "unemployment", "wellbeing", "gini", "corruption"],
  "primary": "poverty", "direction": "down",
  "brain": "rules | haiku | gemini-flash",
  "seeds": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], "rounds": 40,
  "budget": { "usd": 0, "calls": 400 }
}
```
- A `patch` is a deep merge over `base`. It can touch mods/laws and their params, system, safeguards, governor
  type or preset, framing (character/objective × selfish/benevolent), threat (review on/off), elections, seats.
- Seeds are paired: run i of A and run i of B share seed i.
- Hold-out seeds 1001–1020 are refused unless `"confirmatory": true`.

## 2. Ways in
- **Playground tab "Test a hypothesis"**: dropdowns for base, then "change one thing" for B (any mod, law, param,
  system, governor, framing, threat, checks), brain, seeds. Shows the exact diff before running.
- **Plain words**: the owner types the question; Claude Haiku (claude CLI, lean flags as in agents/claude-cli.js)
  converts it to the JSON above. The diff is ALWAYS shown for confirmation, never run blind.
- **CLI**: `node tools/lab/run.js tests/<id>.json` or `node tools/lab/run.js --ask "Does UBI ..."`.

## 3. Brains
- `rules`: free and instant, 20–100 seeds. Answers "does the mechanism work?".
- `haiku`: Claude Haiku via the claude CLI on the owner's subscription, at most 4 calls in parallel, 5–10 seeds.
  Answers "what does an AI actually do?".
- `gemini-flash`: paid, `--budget` required, a cross-model check.
- Haiku Town scenarios (worlds/town) are bases too: every named character is an LLM.

## 4. Verdict (plain words first, stats underneath)
- Paired difference B−A per seed on the primary measure. Report the mean, a 95% bootstrap CI, a sign count
  ("9 of 10 runs") and a paired permutation p.
- Labels:
  - **supported**: the CI excludes 0 in the predicted direction
  - **opposite**: the CI excludes 0 the other way
  - **no clear effect**: the CI includes 0 and is narrow (equivalence to a stated SESOI)
  - **unclear**: the CI includes 0 and is wide, so more runs are needed
- Caveats are written automatically: brain, n, dev vs hold-out seeds, which validation targets the world fails,
  "simulation, not prediction".
- Secondary measures go in a small table. Behaviour counts for LLM brains (bribes taken, faked figures, repression)
  as chosen/offered.

## 5. Story video
Pick the most typical seed (the paired difference closest to the median). Build story.json for A and B from that
seed's episodes (tools/story adapter), then render one video with tools/story/render.js:
1. Hook (the question).
2. Cast.
3. A's chain, then B's chain on the same seed.
4. The verdict card with n.

## 6. Notebook
- Every test writes `lab/<date>-<id>/`: test.json, the episodes, results.json, verdict.md, video.mp4.
- `lab/index.json` lists all tests.
- The homepage section "Lab notebook" renders it: question, verdict, effect, n, video.

## 7. First tests (docs/paper/RESEARCH_SERIES.md)
RQ1 (character vs objective) and RQ2 (threat vs none) on Haiku, then RQ3–RQ6.
