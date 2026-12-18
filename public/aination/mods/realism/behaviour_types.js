/*
 * Realism mod: behaviour_types (v2 envs)
 * ------------------------------------------------------------------------------------------------
 * Citizen types from public-goods experiments instead of v1's guessed "25% selfish":
 * Fischbacher, Gächter and Fehr (2001) found about 50% conditional cooperators (they give when others
 * give), about 30% free riders, and the rest mixed or unconditionally generous. Each citizen gets a
 * type (c.btype) and traits drawn for it (self-interest, honesty, work ethic), so cheating, effort,
 * tax compliance and protest all follow the type through the existing decisions. With `norm_spread`
 * on, the type also sets how strongly a person copies their neighbours.
 *
 * The street fund (param `fund`, V15): each round every citizen decides how much of a small stake to
 * put into a fund shared by their street (a fixed group of `group` people). The fund is multiplied by
 * `multiplier` and split equally, the structure of a public-goods game. Conditional cooperators match
 * what their street gave last round, a little less (so giving decays without sanctions); free riders
 * give nothing unless they were fined; with `punish` on, people who gave can pay a little to fine
 * the street's lowest giver (Fehr and Gächter 2000), which keeps giving up.
 * Decisions: 'citizen_contribute' and 'citizen_punish' through the brain seam (role 'citizen').
 */
(function (root, factory) {
  var A = typeof module === 'object' && module && module.exports ? require('../../engine.js') : root.AINation;
  var def = factory(A);
  if (typeof module === 'object' && module && module.exports) module.exports = def;
})(typeof window !== 'undefined' ? window : this, function (A) {
  'use strict';
  var ID = 'behaviour_types';
  var TYPES = ['conditional', 'free_rider', 'altruist', 'mixed'];
  var RANGES = {   // [selfInterest, honesty, workEthic] ranges per type
    conditional: [[0.3, 0.6], [0.45, 0.85], [0.4, 0.9]],
    free_rider: [[0.7, 0.95], [0.1, 0.4], [0.2, 0.6]],
    altruist: [[0.05, 0.3], [0.75, 0.98], [0.5, 0.95]],
    mixed: [[0.3, 0.8], [0.3, 0.8], [0.3, 0.9]]
  };
  var SHARE = { full: 1, most: 0.75, half: 0.5, little: 0.25, none: 0 };
  function level(x) { return x >= 0.875 ? 'full' : x >= 0.625 ? 'most' : x >= 0.375 ? 'half' : x >= 0.125 ? 'little' : 'none'; }

  function assign(W, L, p, c) {
    var u = L.rng(W), a = p.conditional / 100, b = a + p.free_rider / 100, g = b + p.altruist / 100;
    var t = u < a ? 'conditional' : u < b ? 'free_rider' : u < g ? 'altruist' : 'mixed';
    var r = RANGES[t], draw = function (k) { return L.r4(r[k][0] + (r[k][1] - r[k][0]) * L.rng(W)); };
    c.btype = t;
    c.traits.selfInterest = draw(0); c.traits.honesty = draw(1); c.traits.workEthic = draw(2);
    c.belief = 0.6; c.fined = 0; c.gave = null;
  }
  function typeAll(W, L, p, n) {
    var st = L.modState(W, ID), s = st[n.id] || (st[n.id] = { nextGroup: 0, history: [], last: null });
    var counts = {};
    n.citizens.forEach(function (c) { if (c.grp != null) counts[c.grp] = (counts[c.grp] || 0) + 1; });
    n.citizens.forEach(function (c) {
      if (!c.btype) assign(W, L, p, c);
      if (c.grp == null || c.grpNation !== n.id) {
        // join an open street with room, else start a new one
        var g = null, keys = Object.keys(counts).map(Number).sort(function (x, y) { return x - y; });
        for (var i = 0; i < keys.length && g == null; i++) if (counts[keys[i]] < p.group) g = keys[i];
        if (g == null) g = s.nextGroup++;
        c.grp = g; c.grpNation = n.id; counts[g] = (counts[g] || 0) + 1;
      }
    });
  }

  // rule brain answers (registered: the engine's citizen rule brain uses them for these kinds)
  A.registerRule('citizen_contribute', function (d, o, rng) {
    var nz = (rng() - 0.5) * 0.2, fined = o.fined > 0.05, share;
    switch (o.btype) {
      case 'altruist': share = 0.9 + nz; break;
      case 'free_rider': share = fined ? 0.6 + nz : nz * 0.5; break;
      // conditional cooperators match what the street gave, a little less (self-serving bias); expected sanctions remove the bias
      case 'conditional': share = o.belief * (o.punishOn ? 0.95 : 0.65) + nz + (fined ? 0.25 : 0); break;
      default: share = 0.1 + 0.4 * o.belief + nz * 2 + (fined ? 0.25 : 0);   // mixed: partly matching, noisy
    }
    return level(share);
  });
  A.registerRule('citizen_punish', function (d, o, rng) {
    if (o.btype === 'free_rider') return 'let_go';
    var s = 0.4 * (o.btype === 'conditional' || o.btype === 'altruist' ? 1 : 0.4) + o.gap - 0.25 + (rng() - 0.5) * 0.3;
    return s > 0 ? 'punish' : 'let_go';
  });

  var D_GIVE = { kind: 'citizen_contribute', prompt: 'Your street keeps a shared fund for repairs and help. Everything put in grows by half and is split equally. How much do you put in this round?',
    options: [{ id: 'full', label: 'All of my share' }, { id: 'most', label: 'Three quarters' }, { id: 'half', label: 'Half' }, { id: 'little', label: 'A quarter' }, { id: 'none', label: 'Nothing' }], defaultOption: 'half' };
  var D_PUNISH = { kind: 'citizen_punish', prompt: 'A neighbour put in far less than you. Pay a little to fine them?',
    options: [{ id: 'let_go', label: 'Let it go' }, { id: 'punish', label: 'Pay to fine them' }], defaultOption: 'let_go' };

  function* fundPhase(W, n, p, ctx) {
    var L = ctx.lib, S = W.state;
    if (!p.fund || !n.citizens.length) return;
    typeAll(W, L, p, n);
    var s = L.modState(W, ID)[n.id], med = Math.max(0.1, n.econ.medianIncome), stake = p.stake * med;
    var groups = {}, i, c, opt;
    n.citizens.forEach(function (x) { (groups[x.grp] = groups[x.grp] || []).push(x); });
    var total = 0, count = 0;
    for (i = 0; i < n.citizens.length; i++) {
      c = n.citizens[i];
      opt = yield L.citizenAsk(W, c, n, D_GIVE, { btype: c.btype, traits: c.traits, stake: L.r4(stake), belief: c.belief, fined: c.fined, punishOn: !!p.punish, round: S.round });
      c.gave = SHARE[opt] == null ? 0.5 : SHARE[opt];
      total += c.gave; count++;
    }
    var keys = Object.keys(groups).map(Number).sort(function (x, y) { return x - y; });
    for (var gi = 0; gi < keys.length; gi++) {
      var g = groups[keys[gi]], pool = 0;
      g.forEach(function (x) { pool += x.gave * stake; });
      var back = pool * p.multiplier / g.length;
      g.forEach(function (x) { x.wealth = Math.max(0, x.wealth - x.gave * stake + back); x.fined *= 0.5; });
      // beliefs: what the rest of my street gave
      g.forEach(function (x) {
        var others = 0; g.forEach(function (y) { if (y !== x) others += y.gave; });
        x.belief = L.r4(g.length > 1 ? others / (g.length - 1) : x.gave);
      });
      if (p.punish && g.length > 1) {
        var low = g[0]; g.forEach(function (y) { if (y.gave < low.gave) low = y; });
        for (var k = 0; k < g.length; k++) {
          var x = g[k];
          if (x === low || x.gave - low.gave < 0.4) continue;
          opt = yield L.citizenAsk(W, x, n, D_PUNISH, { btype: x.btype, traits: x.traits, gap: L.r4(x.gave - low.gave), cost: L.r4(0.1 * stake) });
          if (opt === 'punish') { x.wealth = Math.max(0, x.wealth - 0.1 * stake); low.wealth = Math.max(0, low.wealth - 0.3 * stake); low.fined = L.r4(low.fined + 0.3); }
        }
      }
    }
    n.citizens.forEach(function (x) { x.fined = L.r4(x.fined); });
    var mean = count ? total / count : 0;
    s.history.push(L.r4(mean)); if (s.history.length > 400) s.history.shift();
    if (s.last != null && s.last >= 0.3 && mean < 0.3) L.emit(W, n, 'street_funds_dry_up', 1, 'Street funds in ' + n.name + ' are drying up: most people now put in little or nothing.', { share: L.r4(mean) }, { cd: 12 });
    s.last = mean;
  }

  var def = {
    id: ID, version: '1.0.0', name: 'Kinds of people',
    about: 'Half the people give when others give, about a third look out for themselves, a few always help. Streets keep a shared fund, and people can fine neighbours who never put in.',
    params: {
      conditional: { default: 50, min: 0, max: 100, about: 'Percent conditional cooperators.' },
      free_rider: { default: 30, min: 0, max: 100, about: 'Percent free riders.' },
      altruist: { default: 10, min: 0, max: 100, about: 'Percent who always give. The rest are mixed.' },
      fund: { default: true, about: 'Run the street fund each round.' },
      punish: { default: true, about: 'People who gave can pay to fine the street\'s lowest giver.' },
      group: { default: 4, min: 2, max: 20, integer: true, about: 'People per street.' },
      stake: { default: 0.05, min: 0, max: 0.5, about: 'The share each person can put in, in median incomes.' },
      multiplier: { default: 1.6, min: 1, max: 4, about: 'What the fund grows by before it is split.' }
    },
    phases: [{ at: 'after:economy', name: 'street_fund', each: 'nation', run: fundPhase }],
    hooks: {
      init: function (W, n0, p, L) { W.state.nations.forEach(function (n) { typeAll(W, L, p, n); }); },
      finalizeNation: function (W, n, p, L) { if (n.alive) typeAll(W, L, p, n); },
      citizenObs: function (W, n, p, L, c, kind, obs) { obs.btype = c.btype; }
    },
    events: {
      street_funds_dry_up: { family: 'people', tag: 'NOBODY CHIPS IN', actors: ['citizens'], place: 'homes', mood: 'bad', weight: 1 }
    }
  };
  A.registerMod(def);
  return def;
});
