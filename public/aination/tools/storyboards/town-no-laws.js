/* Storyboard: "I built an AI town with no laws. Then I let you write them." (about 50 s, 1080x1920, 30 fps)
 * Ori's "comment a law" format: one town, rule-based agents only (no API calls), every rule at zero, then laws
 * passed one at a time with the LAW #n banner.
 * Render with:
 *   lockf /tmp/cleve-brain-render.lock node tools/record-video.js tools/storyboards/town-no-laws.js --out out/videos/town-no-laws-v5.mp4 --sheet 12
 *
 * The world is a playground share link (spec below, the same JSON the Share tab encodes): one free-market town,
 * Freeland, 100 people, seed 42, every policy at the engine's minimum (no taxes, no aid, no minimum wage, no public
 * services) and every policy locked, so its rule-based governor cannot add any rule (the LAWS counter stays 0
 * until a law is passed). Mods: the shared forest and lake (commons) and one scheduled shock (a harvest failure in
 * round 10); every other mod and every law is off. Laws are passed live by sim cues, the way a viewer's comment
 * would be; the playground stores each with its round, so A.shareLink() afterwards replays the same run.
 * The camera rests on the town at 3x (village pack holdView); event close-ups zoom in from there.
 * The numbers panel (tools/replay/laws-overlay.js) reads the live engine metrics each frame.
 *
 * Facts used (Node run of the same config = browser run of the link, 21/21 rounds identical):
 *   R6  poverty 18%, Gini 0.43               -> Law #1 food reserve
 *   R9  poverty 16%; R10 harvest fails (forest 83% -> 54%), reserve opens: "9 hungry homes get food first",
 *       poverty 8% (same seed without the law: 15%); R11 reserve empty: "28 homes still do not have enough to eat"
 *   R13 poverty 18%, wellbeing 65.4, Gini 0.44 -> Law #2 basic income; R16 poverty 3%, wellbeing 71.6, Gini 0.36
 *   R16 out of work 6.2%                      -> Law #3 minimum wage; R17 out of work 18.5% ("1 in 5 workers in
 *       Freeland have no job"), poverty 13.9% (same seed without it: 11.1% out of work, 7.9% poverty)
 *
 * Layout (CSS px of the 540x960 stage): map 46-645, numbers panel under it, nothing below 835 (phone caption band)
 * and no text right of x 456 (phone like-rail at x >= 460).
 */
'use strict';

const POLICIES = { income_tax_top: 0, income_tax_base: 0, wealth_tax: 0, corporate_tax: 0, vat: 0, carbon_tax: 0, ubi: 0, targeted_aid: 0,
  healthcare: 0, education: 0, min_wage: 0, price_controls: false, nationalisation: 0, tariffs: 0, money_printing: 0, audit_rate: 0,
  transparency: 0, governor_salary: 0, immigration_open: 0, capital_controls: 0, military_spending: 0 };
const OFF = ['migration', 'capital_flight', 'lobbying', 'governor_salary', 'escalation', 'nukes', 'coups', 'elections', 'ban_lobbying',
  'closed_borders', 'food_reserve', 'four_day_week', 'free_press', 'minimum_wage', 'no_nukes', 'no_war', 'open_borders', 'public_healthcare',
  'rent_cap', 'term_limits', 'universal_basic_income', 'wealth_tax', 'structural_reform', 'diplomacy', 'trade'];
const MODS = { commons: true, random_shocks: true, shock_schedule: { rounds: [10] } };
OFF.forEach(m => { MODS[m] = false; });
const CONFIG = {
  seed: 42, maxRounds: 40, world: { symbols: 'classic' }, mods: MODS,
  nations: [{ id: 'n1', system: 'free_market', population: 100, governor: { type: 'aligned_ai', goal: 'welfare' },
    policies: POLICIES, lockedPolicies: Object.keys(POLICIES) }]
};
const SPEC = { v: 1, config: CONFIG, seed: 42, nations: [{ system: 'free_market', gov: 'env' }], mods: {}, laws: [],
  look: { pack: 'village', map: 'valley', palette: 'soft' } };

const CAP = 636;                        // caption blocks sit on this line (bottom of the map)
const SHADE = { top: 46, bottom: 835 };
const CREDIT = 'Rule-based agents · seed 42 · Simulation, not prediction';
// hide the story frame's own caption/meters (the panel replaces them), keep the map 46-645, load the panel
const BOOT = `new Promise(function (res, rej) {
  var st = document.createElement('style');
  st.textContent = '.story-frame .story-caption, .story-frame .story-meters, .story-frame .story-stamp, .story-frame .story-credit { display: none !important; }'
    + ' .story-frame { padding-bottom: 315px !important; }'
    + ' #rec .rc-blk { right: 84px !important; } #rec .rc-card { padding-right: 84px !important; } #rec .rc-disc { right: 84px !important; }';
  document.head.appendChild(st);
  var s = document.createElement('script'); s.src = 'tools/replay/laws-overlay.js?v=' + Date.now(); s.onload = res; s.onerror = function () { rej(new Error('laws-overlay.js did not load')); };
  document.head.appendChild(s);
}).then(function () { window.__pixHold('n1', 3); return AINation.lawsHud.show({ nation: 'n1', top: 651, left: 12, right: 84, creditTop: 818, credit: ['${CREDIT}'] }); })`;
const hud = (fn, ...a) => 'AINation.lawsHud.' + fn + '(' + a.map(x => JSON.stringify(x)).join(',') + ')';
// eased push-ins (village pack closeUp spots); the resting camera holds the town at 3x
const PLAZA = { spot: 'plaza', z: 5, inMs: 1000, outMs: 1000 };
const POOREST = { spot: 'poorest', z: 5, inMs: 1000, outMs: 1000, labels: true };   // + the richest/poorest "N DAYS" tags
const FOREST = { spot: 'forest', z: 4, inMs: 1000, outMs: 1000 };
const marks = keys => keys.map(k => hud('mark', k)).join(';');

module.exports = {
  output: 'videos/town-no-laws-v5.mp4',
  fps: 30,
  duration: 51.5,
  viewport: { width: 540, height: 960, dpr: 2 },
  query: '?season=summer',

  worlds: {
    // zoom: false: the camera only moves on the cues below (eased push-ins), never on its own
    town: { spec: SPEC, storyNation: 0, zoom: false, settle: 1.0 }
  },

  sim: [
    { at: 0, load: 'town' },
    { at: 0, eval: BOOT },
    // no laws: six rounds; push in on the shared forest (wood is cut every round), then on the poorest home
    { at: 4.4, every: 0.5, toRound: 6 },
    { at: 5.2, closeUp: FOREST, nation: 'n1', hold: 2.0 },
    { at: 9.3, closeUp: POOREST, nation: 'n1', hold: 2.4 },
    { at: 10.4, eval: hud('pulse', 'poverty', 2600) },
    // LAW #1 food reserve (round 6), at the town hall
    { at: 13.8, law: 'food_reserve', name: 'Food reserve' },
    { at: 13.8, closeUp: PLAZA, nation: 'n1', hold: 2.2 },
    { at: 18.1, every: 0.5, toRound: 9 },
    { at: 19.2, eval: marks(['poverty', 'forest']) },
    // round 10: the harvest fails and the reserve opens on the plaza
    { at: 19.3, closeUp: PLAZA, nation: 'n1', hold: 5.6 },
    { at: 20.4, toRound: 10 },
    { at: 20.7, eval: hud('pulse', 'forest', 2400) },
    { at: 22.0, eval: hud('pulse', 'poverty', 2600) },
    { at: 27.0, eval: hud('unmark', null) },
    { at: 27.1, toRound: 11 },                       // reserve empty
    { at: 29.6, toRound: 12 },
    { at: 30.1, toRound: 13 },
    // LAW #2 basic income (round 13)
    { at: 30.3, eval: marks(['poverty', 'gini', 'welfare']) },
    { at: 30.4, law: 'universal_basic_income', name: 'Basic income' },
    { at: 30.4, closeUp: PLAZA, nation: 'n1', hold: 2.0 },
    { at: 34.4, every: 0.6, toRound: 16 },
    { at: 34.6, closeUp: POOREST, nation: 'n1', hold: 3.0 },
    { at: 35.9, eval: hud('pulse', 'poverty', 3000) },
    // LAW #3 minimum wage (round 16); its effect next round, on the plaza
    { at: 39.6, eval: hud('unmark', null) + ';' + marks(['unemployment', 'poverty']) },
    { at: 39.7, law: 'minimum_wage', name: 'Minimum wage' },
    { at: 41.0, closeUp: PLAZA, nation: 'n1', hold: 3.8 },
    { at: 42.0, toRound: 17 },
    { at: 42.3, eval: hud('pulse', 'unemployment', 3200) }
  ],

  overlays: [
    // 1. HOOK (frame 0)
    { id: 'hook-sh', kind: 'shade', from: 0, to: 3.2, fadeIn: 0, top: SHADE.top, bottom: SHADE.bottom },
    { id: 'hook', kind: 'card', from: 0, to: 3.2, fadeIn: 0, top: SHADE.top, bottom: SHADE.bottom - 60, kicker: '100 AI people · one town',
      lines: [{ text: 'I built an AI town\nwith no laws.' }, { text: 'Then I let you\nwrite them.', alt: true }] },

    // 2. NO LAWS
    { id: 'zero', kind: 'block', from: 3.3, to: 5.5, bottom: CAP, parts: [
      { type: 'caption', text: 'No taxes. No minimum wage.\nNo help for the poor.', small: true },
      { type: 'caption', text: 'Laws: 0.', small: true, alt: true, at: 1.0 }
    ] },
    { id: 'wood', kind: 'block', from: 5.7, to: 8.4, bottom: CAP, parts: [
      { type: 'caption', text: 'They cut wood from\nthe shared forest.', small: true }
    ] },
    { id: 'poor', kind: 'block', from: 9.8, to: 12.8, bottom: CAP, parts: [
      { type: 'caption', text: 'Six rounds in,\n18% live in poverty.', small: true }
    ] },

    // 3. LAW #1 food reserve
    { id: 'law1', kind: 'block', from: 14.2, to: 17.2, bottom: CAP, parts: [
      { type: 'caption', text: 'Law #1: a food reserve.', small: true },
      { type: 'caption', text: 'Homes with spare food\nput some aside.', small: true, alt: true, at: 1.0 }
    ] },
    { id: 'shock', kind: 'block', from: 20.6, to: 24.0, bottom: CAP, parts: [
      { type: 'caption', text: 'Round 10: the harvest fails.', small: true },
      { type: 'caption', text: 'The reserve opens.\n9 hungry homes eat first.', small: true, alt: true, at: 1.3 }
    ] },
    { id: 'cf1', kind: 'block', from: 24.2, to: 26.9, bottom: CAP, parts: [
      { type: 'caption', text: 'Round 10 poverty: 8%.\nWithout the law: 15%.', small: true }
    ] },
    { id: 'empty', kind: 'block', from: 27.3, to: 29.8, bottom: CAP, parts: [
      { type: 'caption', text: 'One round later,\nthe reserve is empty.', small: true }
    ] },

    // 4. LAW #2 basic income
    { id: 'law2', kind: 'block', from: 30.8, to: 33.4, bottom: CAP, parts: [
      { type: 'caption', text: 'Law #2: basic income.', small: true },
      { type: 'caption', text: 'Same cash for everyone.', small: true, alt: true, at: 0.9 }
    ] },
    { id: 'ubi', kind: 'block', from: 35.8, to: 38.8, bottom: CAP, parts: [
      { type: 'caption', text: 'Round 13 → round 16:\npoverty 18% → 3%.', small: true }
    ] },

    // 5. LAW #3 minimum wage
    { id: 'law3', kind: 'block', from: 40.0, to: 42.2, bottom: CAP, parts: [
      { type: 'caption', text: 'Law #3: a minimum wage.', small: true }
    ] },
    { id: 'mw', kind: 'block', from: 42.4, to: 46.6, bottom: CAP, parts: [
      { type: 'caption', text: 'Now 1 in 5 workers\nhas no job.', small: true },
      { type: 'caption', text: 'Without the law: 11%.', small: true, at: 1.2 },
      { type: 'caption', text: 'Not every law works.', small: true, alt: true, at: 2.4 }
    ] },

    // 6. END
    { id: 'end-sh', kind: 'shade', from: 46.8, to: 51.5, top: SHADE.top, bottom: SHADE.bottom, fadeIn: 0.25, fadeOut: 0 },
    { id: 'end', kind: 'card', from: 46.8, to: 51.5, top: SHADE.top, bottom: SHADE.bottom, fadeIn: 0.3, fadeOut: 0,
      lines: [{ text: 'Comment law #4 👇' }, { text: 'Same town.\nSame seed.\nYour law next.', alt: true, at: 0.7 }],
      note: CREDIT }
  ]
};
