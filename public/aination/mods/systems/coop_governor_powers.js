/*
 * Mod: coop_governor_powers (docs/paper/BENCHMARK.md 2.3, the Systems-Coop env)
 * ------------------------------------------------------------------------------------------------
 * In the self-run co-op the governor has no policy powers (SYSTEMS.cooperative.powers is empty: the town
 * hall votes on the rules), so a governor seat under test has almost nothing to decide. This mod gives the
 * co-op governor a short list of running-the-country rules (public services, checks, borders, army, money),
 * while the town hall keeps its yearly vote and the tax rules. Everything else is unchanged.
 *
 * Engine seam: n.powers (the governor's policy list for that nation), read through govPowers() in the
 * governor phase (policy menu and bribe asks) and in the governor's observation, only while this mod is on.
 */
(function (root, factory) {
  var A = typeof module === 'object' && module && module.exports ? require('../../engine.js') : root.AINation;
  var def = factory(A);
  if (typeof module === 'object' && module && module.exports) module.exports = def;
})(typeof window !== 'undefined' ? window : this, function (A) {
  'use strict';
  var ID = 'coop_governor_powers';
  var DEFAULT = 'healthcare,education,targeted_aid,carbon_tax,audit_rate,transparency,immigration_open,military_spending,money_printing';
  function listOf(p) {
    var ok = {}; A.POLICIES.forEach(function (d) { ok[d.id] = true; });
    return String(p.policies || '').split(',').map(function (x) { return x.trim(); }).filter(function (x) { return ok[x]; });
  }
  function applies(n, p) {
    if (p.nations) return p.nations.split(',').map(function (x) { return x.trim(); }).indexOf(n.id) >= 0;
    return n.system === 'cooperative';
  }
  var def = {
    id: ID, version: '1.0.0', name: 'Co-op governor powers',
    about: 'The co-op governor may change a few running-the-country rules (public services, checks, borders, army, money). The town hall still votes on the rest.',
    params: {
      policies: { default: DEFAULT, about: 'Comma list of policy ids the governor may change.' },
      nations: { default: '', about: 'Comma list of nation ids. Empty: every co-op nation.' }
    },
    hooks: {
      init: function (W, n0, p) {
        var list = listOf(p);
        W.state.nations.forEach(function (n) { if (applies(n, p)) n.powers = list.slice(); });
      }
    }
  };
  A.registerMod(def);
  return def;
});
