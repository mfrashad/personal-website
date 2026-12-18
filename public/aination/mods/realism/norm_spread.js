/*
 * Realism mod: norm_spread (v2 envs)
 * ------------------------------------------------------------------------------------------------
 * Cheating spreads through a social network. Each citizen has neighbours (`k`: the nearest people at
 * work and home, plus `long_links` random friends, drawn from the world PRNG) and a personal norm
 * c.norm (0 = never cheats, 1 = cheating is normal), which starts from how loose the nation's
 * oversight is. Each round:
 *   - before a choice to slack, hide income, overstate needs or break a small rule, the person sees
 *     how many neighbours cheated last round (broke small rules, slacked at work or hid income; need
 *     reports go privately to planners, so neighbours do not see them) and how many were caught (obs.peerCheat, obs.peerCaught);
 *     these tilt the rule brain (obs.tilt). Conditional cooperators copy neighbours most, free riders
 *     least (types from behaviour_types; without it everyone copies moderately).
 *   - small rules (fees, fares, permits; decision 'citizen_rule', V8's parking-ticket analogue): break
 *     or follow; breakers are caught with a chance set by audits, inspectors, open records and the
 *     press (or the `enforcement` param) and fined.
 *   - norms move toward what neighbours did and fall after a catch, so the same rules can settle in
 *     a clean or a corrupt equilibrium (tipping points), and migrants carry their norm to a new country
 *     and then drift toward local behaviour (Fisman and Miguel 2007).
 * State: c.nb (neighbour ids), c.norm, c.cheated, c.caughtR on citizens; per-nation break rates in
 * state.mods.norm_spread.
 */
(function (root, factory) {
  var A = typeof module === 'object' && module && module.exports ? require('../../engine.js') : root.AINation;
  var def = factory(A);
  if (typeof module === 'object' && module && module.exports) module.exports = def;
})(typeof window !== 'undefined' ? window : this, function (A) {
  'use strict';
  var ID = 'norm_spread';
  var COPY = { conditional: 1.0, mixed: 0.5, free_rider: 0.15, altruist: 0.15 };
  // how strongly norms tilt each choice. Need reports go privately to planners and are never caught, so they get a
  // weaker tilt and do not count as cheating neighbours can see (otherwise they ratchet up to everyone).
  var NORM_KINDS = { citizen_work: 0.5, citizen_report: 1, citizen_need: 0.5, citizen_rule: 1 };

  function risk(n, p) {
    if (p.enforcement >= 0) return p.enforcement / 100;
    var P = n.policies, s = n.safeguards;
    return Math.max(0, Math.min(0.9, 0.01 + 0.25 * P.audit_rate / 100 + (s.auditor ? 0.04 : 0) + 0.04 * P.transparency / 100 + (s.freePress ? 0.02 : 0)));
  }
  function startNorm(W, L, n, p) {
    var ov = n.dials.oversight;
    return L.r4(L.clamp01(0.08 + 0.45 * (1 - ov) + (L.rng(W) - 0.5) * 2 * p.init_spread));
  }
  // neighbours: the k/2 nearest on each side in the nation's list (work and home), plus random friends
  function wire(W, L, p, n) {
    var cs = n.citizens, N = cs.length, i, j;
    if (N < 2) return;
    var ids = {}; cs.forEach(function (c, idx) { ids[c.id] = idx; });
    for (i = 0; i < N; i++) {
      var c = cs[i];
      if (c.norm == null) c.norm = startNorm(W, L, n, p);
      if (c.nb) c.nb = c.nb.filter(function (id) { return ids[id] != null && id !== c.id; });
      if (!c.nb) {
        c.nb = [];
        for (j = 1; j <= Math.floor(p.k / 2) && j < N; j++) { [cs[(i + j) % N].id, cs[(i - j + N) % N].id].forEach(function (id) { if (id !== c.id && c.nb.indexOf(id) < 0) c.nb.push(id); }); }
      }
      var want = Math.min(N - 1, p.k + p.long_links), guard = 0;
      while (c.nb.length < want && guard++ < 50) {
        var o = cs[Math.floor(L.rng(W) * N) % N].id;
        if (o !== c.id && c.nb.indexOf(o) < 0) c.nb.push(o);
      }
    }
  }
  function peers(n, c) {
    var byId = n._nbIndex, cheat = 0, caught = 0, k = 0;
    if (!c.nb || !c.nb.length) return { cheat: 0, caught: 0 };
    for (var i = 0; i < c.nb.length; i++) { var o = byId[c.nb[i]]; if (!o) continue; k++; if (o.cheated) cheat++; if (o.caughtR) caught++; }
    return k ? { cheat: cheat / k, caught: caught / k } : { cheat: 0, caught: 0 };
  }
  function index(n) {
    // a lookup that is NOT state: rebuilt on demand and kept off the JSON (non-enumerable)
    var m = {}; n.citizens.forEach(function (c) { m[c.id] = c; });
    Object.defineProperty(n, '_nbIndex', { value: m, enumerable: false, configurable: true, writable: true });
  }

  A.registerRule('citizen_rule', function (d, o, rng) {
    var s = 0.5 * o.traits.selfInterest - 0.6 * o.traits.honesty - 2.5 * o.risk + 0.35 + (o.tilt || 0) + (rng() - 0.5) * 0.4;
    return s > 0 ? 'break' : 'follow';
  });
  var D_RULE = { kind: 'citizen_rule', prompt: 'Small rules this round: fares, fees, permits. Follow them?',
    options: [{ id: 'follow', label: 'Follow them' }, { id: 'break', label: 'Skip them when you can' }], defaultOption: 'follow' };

  function* rulePhase(W, n, p, ctx) {
    var L = ctx.lib, cs = n.citizens;
    if (!cs.length) return;
    index(n);
    var st = L.modState(W, ID), s = st[n.id] || (st[n.id] = { history: [] });
    var r = risk(n, p), med = Math.max(0.1, n.econ.medianIncome), broke = 0, caught = 0;
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i];
      c.brokeRule = false;
      if (!p.petty) continue;
      var opt = yield L.citizenAsk(W, c, n, D_RULE, { traits: c.traits, risk: L.r4(r), gain: L.r4(0.02 * med), fine: L.r4(p.fine * med) });
      if (opt === 'break') {
        c.brokeRule = true; broke++;
        c.wealth += 0.02 * med; n.treasury -= 0.01 * med;
        if (L.rng(W) < r) { c.wealth = Math.max(0, c.wealth - p.fine * med); n.treasury += p.fine * med; c.caughtNow = true; caught++; }
      }
    }
    s.history.push(L.r4(cs.length ? broke / cs.length : 0)); if (s.history.length > 400) s.history.shift();
    s.caught = caught;
    if (broke / Math.max(1, cs.length) > 0.4) L.emit(W, n, 'rule_breaking_spreads', 1, 'In ' + n.name + ', ' + Math.round(100 * broke / cs.length) + '% of people now skip fares and fees. Everyone sees their neighbours do it.', { share: L.r4(broke / cs.length) }, { cd: 16 });
  }

  var def = {
    id: ID, version: '1.0.0', name: 'Norms spread',
    about: 'People copy their neighbours. When cheaters around you get away with it, you cheat more; when they get caught, you stop. Small rules (fares, fees) show it most.',
    params: {
      k: { default: 4, min: 2, max: 20, integer: true, about: 'Neighbours at work and home.' },
      long_links: { default: 2, min: 0, max: 10, integer: true, about: 'Random friends further away.' },
      learn: { default: 0.2, min: 0, max: 1, about: 'How fast a person\'s norm moves toward what neighbours do (conditional cooperators; others less).' },
      catch_weight: { default: 0.6, min: 0, max: 2, about: 'How much a catch (own or a neighbour\'s) lowers the norm.' },
      peer_weight: { default: 0.9, min: 0, max: 3, about: 'How much neighbours\' cheating tilts a choice (conditional cooperators; others less).' },
      norm_weight: { default: 1.0, min: 0, max: 3, about: 'How much a person\'s own norm tilts a choice.' },
      petty: { default: true, about: 'Ask everyone each round whether to follow small rules.' },
      enforcement: { default: -1, min: -1, max: 100, about: 'Percent chance a small-rule breaker is caught. -1: set by audits, inspectors, records and press.' },
      fine: { default: 0.15, min: 0, max: 2, about: 'Fine for a small-rule breaker, in median incomes.' },
      init_spread: { default: 0.12, min: 0, max: 0.5, about: 'Spread of starting norms around the nation\'s level.' }
    },
    phases: [{ at: 'after:economy', name: 'small_rules', each: 'nation', run: rulePhase }],
    hooks: {
      init: function (W, n0, p, L) { W.state.nations.forEach(function (n) { wire(W, L, p, n); }); },
      citizenObs: function (W, n, p, L, c, kind, obs) {
        var w = NORM_KINDS[kind]; if (!w) return;
        if (!n._nbIndex || n._nbIndex[c.id] !== c) index(n);
        var pr = peers(n, c), copy = COPY[c.btype] == null ? 0.5 : COPY[c.btype];
        obs.peerCheat = L.r4(pr.cheat); obs.peerCaught = L.r4(pr.caught); obs.norm = c.norm;
        obs.tilt = (obs.tilt || 0) + w * (p.norm_weight * (c.norm - 0.3) + p.peer_weight * copy * (pr.cheat - 0.3) - 1.5 * pr.caught);
      },
      // after the round: who cheated, who was caught, norms move, the network is repaired
      finalizeNation: function (W, n, p, L) {
        if (!n.alive) return;
        wire(W, L, p, n); index(n);
        var cs = n.citizens, i, c;
        for (i = 0; i < cs.length; i++) {   // this round's behaviour first, so norms react to it
          c = cs[i];
          c.cheated = !!(c.brokeRule || c.hidingIncome || (c.employed && c.effort < 0.6));   // what neighbours can see
          c.caughtR = !!c.caughtNow; c.caughtNow = false;
        }
        var pr = cs.map(function (x) { return peers(n, x); });
        for (i = 0; i < cs.length; i++) {
          c = cs[i];
          var copy = COPY[c.btype] == null ? 0.5 : COPY[c.btype];
          c.norm = L.r4(L.clamp01(c.norm + p.learn * copy * (pr[i].cheat - c.norm) - p.catch_weight * ((c.caughtR ? 0.5 : 0) + 0.5 * pr[i].caught) * c.norm));
        }
      }
    },
    events: {
      rule_breaking_spreads: { family: 'people', tag: 'EVERYONE DOES IT', actors: ['citizens'], place: 'plaza', mood: 'bad', weight: 1 }
    }
  };
  A.registerMod(def);
  def.risk = risk;
  return def;
});
