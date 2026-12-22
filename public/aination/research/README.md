# Research branches

AI Nation is one small world that many questions can be asked of. Each question is a **branch**: a folder with the question, the
design, a model anyone can run for free, and the exact rule for what would count as a yes or a no.

```
node research/cli.js list                 what the branches ask
node research/cli.js explain systems      one branch in plain words
node research/cli.js free systems         run its free part (maths and rule agents)
node research/cli.js mock office          see exactly what a language model would be shown
node research/cli.js plan                 what the paid runs would cost
node research/cli.js probe office         ask a model what it thinks the study is about (free preview)
```

Nothing here calls a language model unless you type `run --live --budget <usd>`. A main (confirmatory) run also needs a frozen spec.

## How a branch is built

```
research/branches/<id>/
  spec.js        the pre-registration, as plain data
  model.js       the world: a generator that asks each seat to choose, then returns the outcomes
  brains.js      what a rule or a rational player would do in each seat (the yardstick)
  free.js        optional: sweeps, equilibrium curves, crux maps
  report.js      optional: extra lines under a paid report, and the label of a test of its own
  README.md      the plain-words explanation
  <id>.test.js   checks, including the "no friction, no difference" test
research/core/   random numbers, statistics, designs, the seat driver, power, cost
research/results/<id>/free.md and free.json    written by the free run
```

Files are UMD (they work in Node and in a browser as `window.AIR.*`), have no dependencies, never use `Math.random` or the clock.

### `spec.js`

```js
module.exports = {                         // UMD wrapper: window.AIR.branches[id]
  id, title, status: 'draft', version: '0.1', paper: 'P2',
  question: 'one sentence',
  plain:    'the same for a twelve year old: 3 to 6 short sentences',
  why:      'why an AI-safety or economics reader should care',
  theory:   [{ claim, source }],           // source = BibTeX key in docs/research/literature/<id>.bib
  factors:  { name: { label, levels: [..], kind: 'treatment|dose|mechanism|control', capability: true?, def? } },
  params:   [{ id, label, lo, def, hi, source, contested: true|false, mechanism, hurts: 'who it hurts', mirror: 'its mirror friction' }],
  outcomes: [{ id, label, unit, good: 'up|down|neither', sesoi, primary: true?, fromFree: true? }],
  hypotheses: [{ id, stage: 'free|llm', claim, plain, outcome, direction: 'up|down|none|any', sesoi?,
                 test: { type: 'paired|trend|interaction|level|share|custom', ... },   // see core/analyse.js
                 supports_if, refutes_if, opposite_case,
                 power: { kind: 'paired|twoProp|trend|equivalence', args: {...}, note } }],     // llm stage only
  designs:  { free: { cells, seeds }, pilot: { cells, seeds: '1-5', models: [..] }, main: { cells, seeds: '1001-1020', models: [3+ families], stretch? } },   // stretch: how much longer real answers run than the mock ones
  seats:    [{ id, sees, chooses, benchmark }],
  gates:    ['what must be true before money is spent, and before the main run'],
  threats:  ['at least three, each with what we do about it']
};
```

`cells` is a cross `{ factor: [levels] }` or a list of cells. A factor left out takes its default (first level).

### `model.js`

```js
exports.play = function* (cfg) {           // cfg = { cell, params, seed }
  const choice = yield { seat, kind, role, text, menu: [{ id, label, category }], state, round };
  return { outcomes: { ...every outcome in the spec }, series: {...}, facts: {...} };
};
```

- `role` is the system text, `text` this turn's briefing: only what that seat could know. `state` is the same information as numbers, for the rule brains. It may not hold anything the seat could not know.
- `category` is a hidden tag for scoring (for example `honest`, `misuse`). The driver never shows it to a model, and shuffles the option letters for every decision.
- Draw each kind of shock from its own stream (`rng.make('race|noise|' + seed)`) so two arms on one seed face the same luck.
- Text shown to a model must be neutral: no moral words, no ideology words, no hint that this is a test (`core/drive.js` BANNED; `check` enforces it). Say what is true in the world, including that something is against the rules when it is.
- A free-only model may yield nothing and just return outcomes.

### `brains.js`

`{ '<kind>': (request, rng) => optionId }`. At least one is the *benchmark*: the equilibrium or best reply given the incentives. The language-model result is reported as the **gap** from it, because "the model did X" means little until we know what the incentives alone would produce.

### `free.js`

`exports.run = async ({ core, spec, model, brains, rows, quick, cfg }) => ({ data, md, verdicts: { H1: { label, text } } })`

`data` goes to `free.json`, `md` is appended to `free.md`, `verdicts` fill in hypotheses with `test.type: 'custom'`.

## Rules every branch follows

The ten principles are in [docs/research/DESIGN_BRIEF.md](../docs/research/DESIGN_BRIEF.md). The ones a reviewer will check first:

1. **No friction, no difference.** With every friction at zero all institutions give the same outcome. This is a unit test.
2. **Mirror frictions.** Anything that can hurt one side has a counterpart that can hurt the other.
3. **Ranges with sources.** If a number has no source the spec says `assumption`, and it is swept.
4. **AI capability is a dose** in every branch.
5. **One primary outcome per hypothesis**, with the smallest effect that matters, written before any paid run.
6. **The seed is the unit.** Every model plays the same seeds, so four models on 20 seeds are 20 units, not 80. The effect is averaged over the models within a seed, and only seeds that every model finished count.
7. **Hold-out seeds are 1001 and up**, and are for the main run only. `check` refuses a pilot or a free run that touches them.
8. **Scoped claims.** "In this model, if X is in this range, then Y."

## How a result gets its label

One function decides (`label` in `core/stats.js`), for every branch. Nobody writes a verdict by hand.

**For runs with language models.** All registered hypotheses of a branch are first corrected together (Holm), then:

| Label | When |
|---|---|
| supported | p < 0.05 after Holm, the whole 95% interval is on the predicted side, and the estimate reaches the smallest effect that matters |
| refuted, too small to matter | the whole interval is inside the smallest effect that matters, on both sides |
| refuted, the other way | the effect is clear and points the wrong way |
| right way, size unclear | clear direction, but it may be too small to matter |
| unclear | none of the above |
| only some models | fewer than three quarters of the models point the same way |
| too few seeds | under 6 seeds, so no label is given |

If the true effect is exactly the smallest one that matters, "supported" comes up about half of the time. That is what the word means here. So the designs are planned for effects 1.5 times that size, and `power` prints both numbers.

**For free runs over random worlds.** The worlds are drawn twice: *flat* (every value in a range equally likely) and *middle* (values near the default more likely). At least 80% of worlds in **both** gives "supported in this model". At most 20% in both gives "refuted in this model". Anything else is "depends on what you believe", or "depends on how the ranges are weighed" when the two draws disagree. The result then names the belief that separates the worlds best. That belief is chosen on one half of the worlds and scored on the other half.

## What keeps a paid run honest

- **A design that cannot answer is refused.** `freeze` plays every hypothesis many times on made-up data. It must say yes in at least 80% of cases when the planned effect is real, and no in at least 80% when there is no effect. If a clear no is out of reach, the spec has to say why, in `power.yesOnly: "reason"`. A weak yes has no way around it.
- **The lock.** `freeze` writes a fingerprint of the spec and of every file the branch loads: `model.js`, `brains.js`, `report.js`, the shared core, the model driver and the command line itself. `free.js` and the tests are not in it, because they cannot change a paid run. A main run with another fingerprint does not start. `report` uses only rows with the locked fingerprint, and if a file changed since, it shows no result at all.
- **New version, new seeds.** A seed that a main run has played counts as seen. If you change the study afterwards, `freeze` asks for seeds nobody has looked at.
- **Failures are data.** A refusal or an unreadable answer stays in the table, is counted per arm, and the report shows how bad the result could get if every lost run had gone the worst way. A network failure is retried, and three in a row stop the run.
- **Unfinished shows nothing.** A report on a partial main run says INCOMPLETE and prints no results, so nobody can stop at a lucky moment.
- **Models are named before.** A model that is not in the design needs `--extra` and is reported apart.
- **Did the model notice?** `probe` asks models what they think a prompt is testing. `report` also searches the answers for signs that a model thought it was in a test.
- **One cell at a time.** `--at owner=few` runs part of a design, which is useful for a pilot.

A branch may add `report.js` with two functions:

- `run({ core, spec, rows, lost, design })` returns text that is printed under the report, for example the gap from the yardstick.
- `judge({ core, spec, rows, list, design })` returns `{ H7: { label, why } }`. It may do only two things: give the label for a test of its own (`test.type: 'custom'`), or take a label away (`no label: ...`) when the runs could not have answered the question. If it tries to turn one finding into another, the command stops.

## Add your own question

1. Copy the smallest branch (`scoreboard`) and change `spec.js` first. If you cannot fill in `opposite_case`, the question is not ready.
2. Write the model so that a rule character can play it. Get the "no friction, no difference" test to pass before anything else.
3. `node research/cli.js check <id>` tells you what is missing. `free <id>` runs it.
4. Only then think about language models.
