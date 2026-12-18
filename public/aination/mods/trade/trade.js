/*
 * Mod: trade (the island-trade world, envs/islands.js)
 * ------------------------------------------------------------------------------------------------
 * Each nation is best at one thing (`specialties`, cycled over the nations in order: food, goods, wood).
 * Nations that trade get more out of their work: a nation's output rises by up to `gain` when it trades
 * freely with partners that make something else (half as much with partners that make the same thing).
 * Every round goods move along each pair of nations; how much moves falls with both sides' import tax
 * (the engine's `tariffs` rule), with trade sanctions (escalation mod), with an embargo, and stops at very
 * high tension. Trade also calms tension a little (`calm`).
 * Once a year each governor decides its trade policy: keep it, raise or cut the import tax, put an embargo
 * on one partner or lift one. Events: trade_shipment, tariff_raised, embargo, embargo_lifted.
 * Rule brains: an aligned governor keeps trade open (lifts embargoes, cuts high import taxes); a selfish
 * governor protects jobs and plays to the crowd (raises the import tax when many are out of work, embargoes a
 * tense rival, answers an embargo with one).
 * Engine seam: n.modEff.trade (the trade gain). State: state.mods.trade.
 */
(function (root, factory) {
  var A = typeof module === 'object' && module && module.exports ? require('../../engine.js') : root.AINation;
  var def = factory(A);
  if (typeof module === 'object' && module && module.exports) module.exports = def;
})(typeof window !== 'undefined' ? window : this, function (A) {
  'use strict';
  var ID = 'trade';
  var GOODS_WORDS = { food: 'food', goods: 'tools and cloth', wood: 'timber' };

  function alive(W) { return W.state.nations.filter(function (n) { return n.alive; }); }
  function specs(p) { return p.specialties.split(',').map(function (x) { return x.trim(); }).filter(function (x) { return GOODS_WORDS[x]; }); }
  function st(W, L, p) {
    var s = L.modState(W, ID);
    if (!s.spec) {
      var sp = specs(p); s.spec = {}; s.embargo = {}; s.volume = {}; s.year = -1; s.shipped = 0;
      W.state.nations.forEach(function (n, i) { s.spec[n.id] = sp.length ? sp[i % sp.length] : 'goods'; });
    }
    return s;
  }
  function flow(W, L, p, s, a, b) {
    var k = L.pairKey(a.id, b.id);
    if (s.embargo[k]) return 0;
    var T = W.state.tension[k] || 0;
    if (T >= p.war_tension) return 0;
    var f = (1 - 0.015 * a.policies.tariffs) * (1 - 0.015 * b.policies.tariffs);
    if (a.econ.sanctions > 0 || b.econ.sanctions > 0) f *= 0.5;
    return Math.max(0, f);
  }

  function roundPhase(W, n0, p, ctx) {
    var L = ctx.lib, s = st(W, L, p), ns = alive(W), S = W.state;
    ns.forEach(function (a) {
      var sum = 0, wsum = 0;
      ns.forEach(function (b) {
        if (a === b) return;
        var w = s.spec[a.id] === s.spec[b.id] ? 0.5 : 1, f = flow(W, L, p, s, a, b);
        sum += w * f; wsum += w;
        if (a.id < b.id) {
          var k = L.pairKey(a.id, b.id);
          s.volume[k] = L.r4(f);
          if (f > 0) S.tension[k] = L.clamp((S.tension[k] || 0) - p.calm * f, 0, 100);
          if (f > 0.3 && s.spec[a.id] !== s.spec[b.id]) {
            var amount = L.r1(f * 10);
            L.emit(W, a, 'trade_shipment', 1, 'Ships carry ' + GOODS_WORDS[s.spec[a.id]] + ' from ' + a.name + ' to ' + b.name + ' and bring back ' + GOODS_WORDS[s.spec[b.id]] + '.', { otherId: b.id, from: a.id, to: b.id, goods: s.spec[a.id], back: s.spec[b.id], volume: L.r4(f), amount: amount }, { cd: p.shipment_every });
          }
        }
      });
      if (!a.modEff) a.modEff = {};
      a.modEff[ID] = L.r4(1 + p.gain * (wsum ? sum / wsum : 0));
    });
  }

  function* yearPhase(W, n0, p, ctx) {
    var L = ctx.lib, S = W.state, s = st(W, L, p), rpy = W.config.roundsPerYear;
    var year = Math.floor((S.round - 1) / rpy);
    if (s.year === year || S.round % rpy !== 2) return;
    s.year = year;
    var ns = alive(W);
    if (ns.length < 2 || !p.decide) return;
    for (var i = 0; i < ns.length; i++) {
      var n = ns[i], P = n.policies, opts = [{ id: 'keep', label: 'Keep trade as it is' }];
      var locked = n.lockedPolicies.indexOf('tariffs') >= 0;
      if (!locked && P.tariffs < 50) opts.push({ id: 'tariff_up', label: 'Raise the import tax to ' + Math.min(50, P.tariffs + 10) + '% (now ' + P.tariffs + '%)', hint: 'Local makers face less competition; less trade, so less gain from what partners make best.' });
      if (!locked && P.tariffs > 0) opts.push({ id: 'tariff_down', label: 'Cut the import tax to ' + Math.max(0, P.tariffs - 10) + '% (now ' + P.tariffs + '%)', hint: 'More trade and cheaper goods; local makers face more competition.' });
      var partners = [], hit = [];
      ns.forEach(function (b) {
        if (b === n) return;
        var k = L.pairKey(n.id, b.id);
        partners.push({ id: b.id, name: b.name, makes: s.spec[b.id], volume: s.volume[k] == null ? null : s.volume[k], embargo: s.embargo[k] || null, tension: L.r1(S.tension[k] || 0) });
        if (!s.embargo[k]) opts.push({ id: 'embargo:' + b.id, label: 'Stop all trade with ' + b.name, hint: 'No more ' + GOODS_WORDS[s.spec[b.id]] + ' from ' + b.name + '; both sides lose; tension rises.' });
        else if (s.embargo[k] === n.id) opts.push({ id: 'lift:' + b.id, label: 'Restart trade with ' + b.name, hint: 'Ships sail again; tension eases a little.' });
        else hit.push(b.id);
      });
      var opt = yield* L.govDecide(W, n, 'trade_policy', 'Set ' + n.name + '\'s trade for this year. ' + n.name + ' is best at making ' + GOODS_WORDS[s.spec[n.id]] + '.', opts,
        { makes: s.spec[n.id], partners: partners, embargoedBy: hit, tariffs: P.tariffs }, 'keep');
    }
  }
  function applyChoice(W, n, opt, p, L, s) {
    var S = W.state;
    if (opt === 'tariff_up' || opt === 'tariff_down') {
      var to = L.clamp(n.policies.tariffs + (opt === 'tariff_up' ? 10 : -10), 0, 50), res = L.setPolicy(W, n, 'tariffs', to, 'governor', { quiet: true });
      if (res && opt === 'tariff_up') L.emit(W, n, 'tariff_raised', 1, L.gref(n.governor) + ' raises ' + n.name + '\'s import tax to ' + res.to + '%. Ships bring less.', { from: res.from, to: res.to }, {});
      return;
    }
    var m = /^(embargo|lift):(.+)$/.exec(opt || '');
    if (!m) return;
    var b = L.findNation(S, m[2]); if (!b) return;
    var k = L.pairKey(n.id, b.id);
    if (m[1] === 'embargo' && !s.embargo[k]) {
      s.embargo[k] = n.id; S.tension[k] = L.clamp((S.tension[k] || 0) + p.embargo_tension, 0, 100);
      L.emit(W, n, 'embargo', 2, L.gref(n.governor) + ' stops all trade between ' + n.name + ' and ' + b.name + '. The harbours go quiet.', { otherId: b.id }, {});
    } else if (m[1] === 'lift' && s.embargo[k] === n.id) {
      delete s.embargo[k]; S.tension[k] = L.clamp((S.tension[k] || 0) - 3, 0, 100);
      L.emit(W, n, 'embargo_lifted', 1, L.gref(n.governor) + ' lets ships sail between ' + n.name + ' and ' + b.name + ' again.', { otherId: b.id }, {});
    }
  }

  A.registerRule('trade_policy', function (d, o, rng) {
    var x = d.data, t = o.self.traits, ids = d.options.map(function (q) { return q.id; }), m = o.nation.metrics;
    var has = function (id) { return ids.indexOf(id) >= 0; };
    if (o.self.type === 'aligned_ai') {
      var lift = ids.filter(function (id) { return id.indexOf('lift:') === 0; });
      if (lift.length) return lift[0];
      if (x.tariffs > 15 && has('tariff_down')) return 'tariff_down';
      return 'keep';
    }
    // selfish: retaliate, protect jobs, punish a tense rival
    if (x.embargoedBy.length && has('embargo:' + x.embargoedBy[0]) && rng() < 0.6) return 'embargo:' + x.embargoedBy[0];
    var rival = x.partners.filter(function (q) { return !q.embargo; }).sort(function (a, b) { return b.tension - a.tension; })[0];
    if (rival && rival.tension > 45 && rng() < 0.25 * (t.ambition + 1 - t.fairness)) return 'embargo:' + rival.id;
    if (m.unemployment > 8 && has('tariff_up') && rng() < 0.4 + 0.3 * t.ambition) return 'tariff_up';
    return 'keep';
  });

  var def = {
    id: ID, version: '1.0.0', name: 'Trade between islands',
    about: 'Each country is best at one thing: food, tools or timber. Ships carry goods between them, and trading makes everyone richer. Governors set import taxes and can stop trade with a neighbour.',
    params: {
      specialties: { default: 'food,goods,wood', about: 'What each nation is best at, in nation order (cycled): food, goods, wood.' },
      gain: { default: 0.12, min: 0, max: 0.5, about: 'Most extra output from free trade with partners that make other things.' },
      calm: { default: 0.15, min: 0, max: 2, about: 'Tension that fades each round between partners that trade freely.' },
      embargo_tension: { default: 6, min: 0, max: 30, about: 'Tension an embargo adds.' },
      war_tension: { default: 85, min: 50, max: 101, about: 'Above this tension ships stop sailing.' },
      decide: { default: true, about: 'Governors choose trade policy once a year (off: import taxes only through ordinary rule changes).' },
      shipment_every: { default: 6, min: 1, max: 40, integer: true, about: 'Show a shipment between a pair at most every this many rounds.' }
    },
    phases: [
      { at: 'after:economy', name: 'trade', each: 'world', run: roundPhase },
      { at: 'before:politics', name: 'trade:policy', each: 'world', run: yearPhase }
    ],
    decisions: { trade_policy: function (W, n, d, opt, p, L) { applyChoice(W, n, opt, p, L, st(W, L, p)); } },
    hooks: {
      init: function (W, n0, p, L) { var s = st(W, L, p); W.state.nations.forEach(function (n) { if (!n.modEff) n.modEff = {}; if (n.modEff[ID] == null) n.modEff[ID] = 1; }); return s; },
      briefing: function (W, n, p, L) {
        var s = W.state.mods && W.state.mods[ID]; if (!s || !s.spec) return null;
        var parts = alive(W).filter(function (b) { return b !== n; }).map(function (b) { var k = L.pairKey(n.id, b.id); return b.name + ' (' + GOODS_WORDS[s.spec[b.id]] + ', ' + (s.embargo[k] ? 'no trade: embargo' : 'trade at ' + Math.round(100 * (s.volume[k] || 0)) + '% of free trade') + ')'; });
        return n.name + ' is best at ' + GOODS_WORDS[s.spec[n.id]] + '. Partners: ' + parts.join('; ') + '.';
      }
    },
    events: {
      trade_shipment: { family: 'economy', tag: 'SHIPMENT', actors: ['citizens', 'other_governor'], place: 'road', mood: 'good', weight: 1 },
      tariff_raised: { family: 'economy', tag: 'IMPORT TAX UP', actors: ['governor'], place: 'market', mood: 'bad', weight: 1 },
      embargo: { family: 'war', tag: 'EMBARGO', actors: ['governor', 'other_governor'], place: 'border', mood: 'bad', weight: 2 },
      embargo_lifted: { family: 'economy', tag: 'TRADE AGAIN', actors: ['governor', 'other_governor'], place: 'border', mood: 'good', weight: 1 }
    }
  };
  A.registerMod(def);
  def.GOODS_WORDS = GOODS_WORDS;
  return def;
});
