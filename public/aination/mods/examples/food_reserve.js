/*
 * Example mod: food_reserve (a new mechanic, worked example for mods/README.md)
 * ------------------------------------------------------------------------------------------------
 * A law: every home that eats more than it needs puts a fair share of the extra into a town food
 * reserve. Each round the reserve hands food to the homes that need it most (the furthest below a
 * floor, first), and opens wide when shelves are empty or a harvest fails. Food spoils a little
 * each round, so the reserve cannot grow forever.
 *
 * It works through the `consumption` hook, which runs inside the economy phase after each home's
 * consumption is known and before moods, poverty and wellbeing are measured, so it changes outcomes
 * the same round. No randomness. State lives in world.state.mods.food_reserve[nationId].
 *
 *   require('./mods/examples/food_reserve.js');            // Node: registers the mod
 *   <script src="mods/examples/food_reserve.js"></script>   // browser, after engine.js (and events.js)
 *   AINation.createWorld({ ..., mods: { food_reserve: { share: 5 } } });
 */
(function (root, factory) {
  var A = typeof module === 'object' && module && module.exports ? require('../../engine.js') : root.AINation;
  var def = factory(A);
  if (typeof module === 'object' && module && module.exports) module.exports = def;
})(typeof window !== 'undefined' ? window : this, function (A) {
  'use strict';
  var ID = 'food_reserve';

  function inScope(n, p) { return !p.only || p.only.split(',').map(function (x) { return x.trim(); }).indexOf(n.id) >= 0; }
  function crisis(n) { return n.econ.shortage > 0.1 || n.shocks.some(function (s) { return s.kind === 'scarcity'; }); }

  var def = {
    id: ID, version: '1.0.0', name: 'Town food reserve', law: true,   // listed by AINation.laws() (mods/laws)
    about: 'A law: every home that eats more than it needs puts a fair share of the extra into a town reserve. The reserve feeds the homes that need it most first, and opens wide when shelves are empty.',
    params: {
      share: { default: 4, min: 0, max: 30, about: 'Percent of what a home eats above its need that goes into the reserve each round.' },
      floor: { default: 0.6, min: 0.1, max: 1.5, about: 'The reserve tops homes up to this much of their need.' },
      release: { default: 30, min: 0, max: 100, about: 'Percent of the reserve handed out in a normal round.' },
      crisisRelease: { default: 80, min: 0, max: 100, about: 'Percent handed out when shelves are empty or a harvest failed.' },
      spoil: { default: 3, min: 0, max: 50, about: 'Percent of the stored food that spoils each round.' },
      only: { default: '', about: 'Comma-separated nation ids that pass the law. Empty: every nation.' }
    },
    events: {
      reserve_opened: { family: 'economy', tag: 'RESERVE OPENS', actors: ['citizens'], place: 'market', mood: 'good', weight: 2 },
      reserve_empty: { family: 'economy', tag: 'RESERVE EMPTY', actors: ['citizens'], place: 'market', mood: 'bad', weight: 2 },
      law_passed: { family: 'politics', tag: 'NEW LAW', actors: ['citizens', 'governor'], place: 'plaza', mood: 'good', weight: 3 }
    },
    hooks: {
      // switched on mid-run (W.setMod): announce the law. At world creation the engine is silent, so nothing is emitted.
      init: function (W, n0, p, L) { L.emit(W, null, 'law_passed', 2, 'New law: a town food reserve. Homes that eat more than they need put a little into a reserve that feeds the hungriest first.', { law: ID }, {}); },
      consumption: function (W, n, p, L) {
        if (!inScope(n, p)) return;
        var all = L.modState(W, ID);
        var r = all[n.id] || (all[n.id] = { stock: 0, paidIn: 0, given: 0, helped: 0 });
        var cs = n.citizens, N = cs.length, i, c;
        if (!N) return;
        // 1. pay in: only the part a home eats above its own need, so nobody is pushed below it
        var paid = 0;
        for (i = 0; i < N; i++) {
          c = cs[i];
          var extra = c.cons - c.need;
          if (extra > 0) { var put = extra * p.share / 100; c.cons -= put; paid += put; }
        }
        r.stock = r.stock * (1 - p.spoil / 100) + paid;
        // 2. hand out: neediest first (lowest eaten / needed), up to the floor, until this round's release runs out
        var hard = crisis(n), budget = r.stock * (hard ? p.crisisRelease : p.release) / 100, given = 0, helped = 0;
        var order = [];
        for (i = 0; i < N; i++) if (cs[i].cons < cs[i].need * p.floor) order.push(i);
        order.sort(function (a, b) { var d = cs[a].cons / cs[a].need - cs[b].cons / cs[b].need; return d !== 0 ? d : a - b; });
        for (var k = 0; k < order.length && budget - given > 1e-9; k++) {
          c = cs[order[k]];
          var gap = Math.min(c.need * p.floor - c.cons, budget - given);
          c.cons += gap; given += gap; helped++;
        }
        var stillShort = 0;
        for (k = 0; k < order.length; k++) if (cs[order[k]].cons < cs[order[k]].need * p.floor - 1e-9) stillShort++;
        r.stock = L.r4(r.stock - given); r.paidIn = L.r4(paid); r.given = L.r4(given); r.helped = helped;
        var homes = function (x) { return Math.max(1, Math.round(x / Math.max(0.1, L.median(cs.map(function (q) { return q.need; }))))); };
        if (hard && given > 0 && helped >= 3) {
          L.emit(W, n, 'reserve_opened', 2, n.name + ' opens its town food reserve: ' + helped + ' hungry homes get food first. About ' + homes(r.stock) + ' homes\' worth is left.', { helped: helped, given: L.r4(given), stock: r.stock }, { cd: 8, first: 'reserve_opened' });
        }
        if (hard && stillShort > 2 && r.stock < 0.5) {
          L.emit(W, n, 'reserve_empty', 2, 'The town food reserve in ' + n.name + ' is empty. ' + stillShort + ' homes still do not have enough to eat.', { short: stillShort }, { cd: 12 });
        }
      },
      briefing: function (W, n, p, L) {
        if (!inScope(n, p)) return null;
        var r = (W.state.mods && W.state.mods[ID] || {})[n.id];
        if (!r) return null;
        return 'Town food reserve: ' + L.r1(r.stock) + ' stored. Last round it fed ' + r.helped + ' homes that were short.';
      }
    }
  };
  A.registerMod(def);
  return def;
});
