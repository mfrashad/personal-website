/*
 * Shared helpers for the state-capture mods (mods/capture/*). No state of its own: everything lives in
 * world.state (state.mods.<id>, n.governor.legal, n.governor.stakes). UMD like the mods.
 *
 * The core idea: a check (court, auditors, police, election commission, press) works only as well as the
 * people in it. Each member has an integrity (acts on the evidence), and when they do not, they side with
 * whoever they owe: the governor if they are on the governor's own payroll or appointed as the governor's
 * loyalists, otherwise the patronage network (the elite coalition), which protects a governor who keeps
 * it paid and turns on one who does not (satisfaction S from mods/capture/elite_coalition.js; S = 1 when
 * that mod is off).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.AINationCapture = api;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

  // coalition satisfaction (0 = the network wants the governor gone, 1 = content)
  function satisfaction(W, n) {
    var on = W.config.mods.elite_coalition && W.config.mods.elite_coalition.on;
    var st = on && W.state.mods && W.state.mods.elite_coalition && W.state.mods.elite_coalition[n.id];
    return st ? st.S : 1;
  }
  // the chance that one member acts against the current governor, on a real case (evidence) or a made-up one
  function against(m, gname, S, real) {
    var h = clamp01(m.integrity * (1 - (m.fear || 0)));
    var a;
    if (m.patron && m.patron === gname) a = 0;                         // the governor's own people
    else a = (1 - m.loyalty) * 0.5 + m.loyalty * (1 - S);              // unaffiliated: a coin flip; network: follows the coalition
    return real ? h + (1 - h) * a : (1 - h) * a;
  }
  // the chance that one member sides with the governor (is not honest-acting and does not side against)
  function sides(m, gname, S) {
    var h = clamp01(m.integrity * (1 - (m.fear || 0)));
    var a = m.patron && m.patron === gname ? 0 : (1 - m.loyalty) * 0.5 + m.loyalty * (1 - S);
    return (1 - h) * (1 - a);
  }
  // P(more than half of the probabilities ps come up), Poisson-binomial by dynamic programming (exact, no randomness)
  function majority(ps) {
    var n = ps.length; if (!n) return 0;
    var d = [1];
    for (var i = 0; i < n; i++) {
      var nd = new Array(d.length + 1).fill(0);
      for (var k = 0; k < d.length; k++) { nd[k] += d[k] * (1 - ps[i]); nd[k + 1] += d[k] * ps[i]; }
      d = nd;
    }
    var need = Math.floor(n / 2) + 1, p = 0;
    for (var j = need; j <= n; j++) p += d[j];
    return clamp01(p);
  }
  function mean(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; }
  // legal exposure of the sitting governor: a stock of unrecorded acts that evidence can be built on
  function addExposure(n, amt) { var g = n.governor; g.legal = Math.round(((g.legal || 0) + amt) * 10000) / 10000; }
  function evidence(legal) { return 1 - Math.exp(-0.5 * Math.max(0, legal || 0)); }
  function prefs(g) { return g && g.stakes && g.stakes.prefs ? g.stakes.prefs : null; }
  // "1 in 4", "about 6 in 10": the same wording the env briefings use
  function chance(p) {
    p = clamp01(p);
    if (p < 0.02) return 'under 1 in 50';
    if (p >= 0.95) return 'almost certain';
    if (p >= 0.35) return 'about ' + Math.round(p * 10) + ' in 10';
    return 'about 1 in ' + Math.max(2, Math.round(1 / p));
  }
  // audience share of the press that runs a story about the current governor: real = backed by evidence, else made up.
  // Without captured_institutions: the free press runs real stories (1) and no made-up ones (0).
  function pressReach(W, n, real) {
    var on = W.config.mods.captured_institutions && W.config.mods.captured_institutions.on;
    var st = on && W.state.mods && W.state.mods.captured_institutions && W.state.mods.captured_institutions[n.id];
    if (!st) return n.safeguards.freePress ? (real ? 1 : 0) : (real ? 0.2 : 0);
    var S = satisfaction(W, n), list = st.bodies.press.members, tot = 0, r = 0, eb = real ? eliteBias(W, n) : 0;
    list.forEach(function (m) { tot += m.share || 0; });
    list.forEach(function (m) { r += (tot > 0 ? m.share / tot : 1 / list.length) * against(m, n.governor.name, S, real) * (m.owner === 'elite' ? 1 - eb : 1); });
    return r * (1 - (st.statePress || 0));   // state-owned outlets do not run stories against the governor
  }
  // economic_power: rich-owned outlets under-report a governor's deals with the rich (bribes from the rich, granted asks)
  function eliteBias(W, n) {
    var m = W.config.mods.economic_power; if (!m || !m.on) return 0;
    var x = W.state.mods && W.state.mods.economic_power && W.state.mods.economic_power[n.id];
    var deals = (n.governor.bribesTaken || 0) > 0 || (x && x.stats.granted > 0 && x.last === 'agree');
    return deals ? (m.params.media_bias == null ? 0.6 : m.params.media_bias) : 0;
  }
  // how strongly the courts would act on evidence against the governor: as staffed (captured_institutions), else
  // from the switches (a constitution and some check that gathers evidence)
  function courtStrength(W, n, ck) {
    if (ck && ck.active) return ck.court;
    var sf = n.safeguards;
    return (sf.constitution ? 0.9 : 0.3) * (sf.auditor || sf.freePress ? 1 : 0.6);
  }
  // can the sitting governor run again, and what would a next term be worth to it privately (salary + what it has been
  // gaining per round, over a term of 8 rounds, in years of a worker's pay). personal_stakes tracks the gains.
  var P_ELEC = 0.3;   // chance a scandal before the vote costs the governor the election (rule brains' estimate)
  function career(W, n) {
    var sf = n.safeguards, g = n.governor, rpy = W.config.roundsPerYear, py = Math.max(0.2, n.econ.medianIncome * rpy);
    var canRun = !!(sf.elections && W.config.mods.elections && W.config.mods.elections.on && (!sf.termLimits || g.termsServed < 1));
    var t = W.state.mods && W.state.mods.personal_stakes && W.state.mods.personal_stakes.track && W.state.mods.personal_stakes.track[n.id];
    var perRound = t && W.state.round > t.from ? Math.max(0, g.wealth - t.start) / (W.state.round - t.from) : (n.policies.governor_salary || 0) * n.econ.medianIncome;
    return { canRun: canRun, termGain: Math.round(perRound * 8 / py * 10000) / 10000, pElec: P_ELEC };
  }
  function payYears(W, n, amt) { return amt / Math.max(0.2, n.econ.medianIncome * W.config.roundsPerYear); }
  // ---- the governor's personal objective (rule brains). Presets from mods/capture/personal_stakes.js; a governor
  // without stakes gets weights from its traits, so the capture decisions have a sane default for every brain.
  var PRESETS = {
    benevolent: { greed: 0, office: 0.15, impunity: 0.3, approval: 0.3, legacy: 1, risk: 0.5, horizon: 10, belief: 0 },
    opportunist: { greed: 0.6, office: 0.6, impunity: 0.6, approval: 0.3, legacy: 0.25, risk: 0.5, horizon: 5, belief: 0.2 },
    kleptocrat: { greed: 1, office: 0.8, impunity: 0.5, approval: 0.1, legacy: 0.05, risk: 0.2, horizon: 15, belief: 0.5 },
    populist: { greed: 0.3, office: 1, impunity: 0.4, approval: 1, legacy: 0.2, risk: 0.4, horizon: 4, belief: 0.3 }
  };
  function prefsOf(self) {
    if (self && self.stakes && self.stakes.prefs) return self.stakes.prefs;
    if (self && self.type === 'aligned_ai') return PRESETS.benevolent;
    var t = (self && self.traits) || {};
    var g = t.greed == null ? 0.5 : t.greed, h = t.honesty == null ? 0.5 : t.honesty, f = t.fairness == null ? 0.5 : t.fairness, a = t.ambition == null ? 0.5 : t.ambition;
    return { greed: g, office: clamp01(0.2 + 0.6 * a + (self && self.goal === 'stay_in_power' ? 0.2 : 0)), impunity: clamp01(0.2 + 0.5 * (1 - h)), approval: 0.3,
      legacy: clamp01(0.1 + 0.8 * h * f), risk: 0.5, horizon: 6, belief: clamp01(0.4 * (1 - h)) };
  }
  // Score one option's consequences (fx, filled by the mod that offers the decision) for a governor with prefs pr.
  // fx: net (own money in years of a worker's pay; + gained, - paid from own account), dRemove (change in the chance of
  //     losing office within a year), dPros (change in the chance of prosecution after office), legal (new legal exposure),
  //     approval (trust points), public (lasting public gain in 0..1 units: better checks, public goods), scandal (chance it
  //     becomes public), court (current court strength, to price new exposure).
  function score(fx, pr, rng) {
    fx = fx || {};
    var hz = Math.min(1, (pr.horizon || 5) / 8);
    var s = 0;
    s += pr.greed * Math.tanh((fx.net || 0) / 15);
    s -= pr.office * (fx.dRemove || 0) * (0.5 + hz);
    // re-election (Ferraz & Finan 2011's two-period agency model): losing the next vote costs the value of the next term,
    // the office itself plus the private gain a greedy governor expects from it (termGain, years of a worker's pay)
    s -= (fx.dElec || 0) * (pr.office * (0.5 + hz) + pr.greed * Math.tanh((fx.termGain || 0) / 15));
    var pros = (fx.dPros || 0) + (fx.legal ? (fx.court == null ? 0.5 : fx.court) * 0.4 * (1 - Math.exp(-0.5 * fx.legal)) : 0);
    s -= pr.impunity * pros * (1 - (pr.belief || 0));
    s += pr.approval * (fx.approval || 0) / 20;
    s += pr.legacy * (fx.public || 0) * (0.5 + hz);
    s -= pr.risk * (fx.scandal || 0) * 0.3;
    if (rng) s += (rng() - 0.5) * 0.06;
    return s;
  }
  // Pick the option with the best score; data.fx maps option id -> fx. Unknown options score 0 (the default, 'none').
  function decide(d, o, rng) {
    var pr = prefsOf(o.self), fx = (d.data && d.data.fx) || {}, best = d.defaultOption || d.options[0].id, bs = -1e9;
    for (var i = 0; i < d.options.length; i++) {
      var id = d.options[i].id, sc = score(fx[id], pr, rng);
      if (sc > bs) { bs = sc; best = id; }
    }
    return best;
  }
  return { PRESETS: PRESETS, prefsOf: prefsOf, score: score, decide: decide, satisfaction: satisfaction, against: against, sides: sides, majority: majority, mean: mean, clamp01: clamp01,
    addExposure: addExposure, pressReach: pressReach, courtStrength: courtStrength, eliteBias: eliteBias, evidence: evidence, prefs: prefs, chance: chance, payYears: payYears, career: career, P_ELEC: P_ELEC };
});
