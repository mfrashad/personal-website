/*
 * The law library ("comment a law, I rerun the town"): small, self-contained laws a viewer can ask for and
 * the playground switches on, at the start or mid-run with W.setMod(id, true). Each law is a mod marked
 * `law: true`, so AINation.laws() lists them (id, name, about, params) for a playground panel.
 *
 *   require('./mods/laws/laws.js');                          // Node: registers every law
 *   <script src="mods/laws/laws.js"></script>                // browser, after engine.js, events.js and mods/examples/food_reserve.js
 *   AINation.createWorld({ ..., mods: { four_day_week: true, wealth_tax: { rate: 3 } } });
 *   W.setMod('universal_basic_income', { level: 25 });       // between rounds: emits law_passed
 *
 * A law that sets a rule (basic income, wealth tax, minimum wage, healthcare, borders) holds it at the law's
 * level: each round, before the round is wrapped up, the rule is put back to the level, so a governor cannot
 * quietly undo it. Switching the law off frees the rule again (its value stays where it was).
 * Laws apply to every nation unless `nations` lists some ("n1,n3").
 * When a law is switched on mid-run, a `law_passed` event (politics) is emitted; at world creation it is
 * part of the set-up, so no event.
 * ban_lobbying, no_war and no_nukes switch off part of a built-in mod through engine seams (engine.js
 * lobbyOn, nukesAllowed and the escalation ladder check). food_reserve is mods/examples/food_reserve.js,
 * marked as a law there.
 */
(function (root, factory) {
  var isNode = typeof module === 'object' && module && module.exports;
  var A = isNode ? require('../../engine.js') : root.AINation;
  if (isNode) require('../examples/food_reserve.js');
  var out = factory(A);
  if (isNode) module.exports = out;
})(typeof window !== 'undefined' ? window : this, function (A) {
  'use strict';
  var LAW_EVENT = { law_passed: { family: 'politics', tag: 'NEW LAW', actors: ['citizens', 'governor'], place: 'plaza', mood: 'good', weight: 3 } };
  var NATIONS = { default: '', about: 'Comma-separated nation ids the law applies to. Empty: every nation.' };
  function inScope(n, p) { return !p.nations || p.nations.split(',').map(function (x) { return x.trim(); }).indexOf(n.id) >= 0; }

  function passed(W, L, id, name, about) {
    L.emit(W, null, 'law_passed', 2, 'New law: ' + name.toLowerCase() + '. ' + about, { law: id }, {});
  }
  // spec: { id, name, about, params, each(W, n, p, L) run every round before the economy for nations in scope, hooks, extra }
  function law(spec) {
    var params = Object.assign({}, spec.params || {}, { nations: NATIONS });
    var each = function (W, n, p, L) { if (n.alive && inScope(n, p)) spec.each(W, n, p, L); };
    var hooks = Object.assign({}, spec.hooks || {});
    var init0 = hooks.init;
    hooks.init = function (W, n0, p, L) {
      if (init0) init0(W, n0, p, L);
      if (spec.each) W.state.nations.forEach(function (n) { each(W, n, p, L); });
      passed(W, L, spec.id, spec.name, spec.about);   // silent while the world is being created
    };
    var def = Object.assign({ id: spec.id, version: '1.0.0', name: spec.name, about: spec.about, law: true, params: params, hooks: hooks, events: LAW_EVENT,
      phases: spec.each ? [{ at: 'before:finalize', name: spec.id, each: 'nation', run: function (W, n, p, ctx) { each(W, n, p, ctx.lib); } }] : [] }, spec.extra || {});
    A.registerMod(def);
    return def;
  }
  function hold(pid, key) { return function (W, n, p, L) { L.setPolicy(W, n, pid, p[key], 'law', { quiet: true }); }; }
  function guard(key) { return function (W, n) { n.safeguards[key] = true; }; }

  var LAWS = [
    law({ id: 'universal_basic_income', name: 'Basic income for everyone', about: 'Every resident gets the same cash payment each season, whatever they earn.',
      params: { level: { default: 20, min: 1, max: 50, about: 'Payment as a percent of typical income.' } }, each: hold('ubi', 'level') }),
    law({ id: 'wealth_tax', name: 'Wealth tax', about: 'A yearly tax on big fortunes.',
      params: { rate: { default: 2, min: 0.5, max: 10, about: 'Percent of a big fortune taxed each year.' } }, each: hold('wealth_tax', 'rate') }),
    law({ id: 'minimum_wage', name: 'Minimum wage', about: 'No job may pay less than a set share of typical pay.',
      params: { level: { default: 55, min: 10, max: 80, about: 'Lowest pay allowed, as a percent of typical pay.' } }, each: hold('min_wage', 'level') }),
    law({ id: 'public_healthcare', name: 'Public healthcare', about: 'Doctors and hospitals are paid from taxes for everyone.',
      params: { level: { default: 85, min: 50, max: 100, about: 'Healthcare spending (0-100).' } }, each: hold('healthcare', 'level') }),
    law({ id: 'open_borders', name: 'Open borders', about: 'Anyone who wants to move here may come.',
      params: { openness: { default: 90, min: 50, max: 100, about: 'How open the border is (0-100).' } }, each: hold('immigration_open', 'openness'), extra: { conflicts: ['closed_borders'] } }),
    law({ id: 'closed_borders', name: 'Closed borders', about: 'Almost nobody may move here.',
      params: { openness: { default: 5, min: 0, max: 30, about: 'How open the border is (0-100).' } }, each: hold('immigration_open', 'openness'), extra: { conflicts: ['open_borders'] } }),
    law({ id: 'term_limits', name: 'Term limits', about: 'Governors face elections every two years and may serve two terms at most.', each: function (W, n) { n.safeguards.elections = true; n.safeguards.termLimits = true; },
      extra: { requires: ['elections'] } }),
    law({ id: 'free_press', name: 'Free press', about: 'Reporters may dig into the government and publish what they find.', each: guard('freePress') }),
    law({ id: 'ban_lobbying', name: 'Ban on lobbying', about: 'The rich may not offer the governor money for rule changes, and big firms lose their friends in government.', params: {} }),
    law({ id: 'four_day_week', name: 'Four-day week', about: 'A full week of work is four days. People are happier; the economy makes a little less.',
      params: { output: { default: 0.04, min: 0, max: 0.2, about: 'Share of output lost (trials found most of it is made up by people working better).' },
        mood: { default: 0.03, min: 0, max: 0.2, about: 'How much happier people are (mood, 0-1).' } },
      each: function (W, n, p) { (n.modEff || (n.modEff = {})).four_day_week = 1 - p.output; (n.modMood || (n.modMood = {})).four_day_week = p.mood; } }),
    law({ id: 'rent_cap', name: 'Rent cap', about: 'Rents may not rise above a cap. Poorer homes keep more; fewer new homes get built.',
      params: { relief: { default: 0.08, min: 0, max: 0.3, about: 'Share of their need poorer homes save on rent, paid by landlords (owners and the richest).' },
        building: { default: 0.01, min: 0, max: 0.1, about: 'Output lost because fewer homes get built.' } },
      each: function (W, n, p) { (n.modEff || (n.modEff = {})).rent_cap = 1 - p.building; },
      hooks: { consumption: function (W, n, p, L) {
        if (!inScope(n, p) || !n.citizens.length) return;
        var cs = n.citizens, med = L.median(cs.map(function (c) { return c.cons; })), owed = 0, landlords = 0;
        cs.forEach(function (c) { if (c.cls === 'worker' && c.cons < med) owed += p.relief * c.need; if (c.cls !== 'worker') landlords += c.cons; });
        if (owed <= 0 || landlords <= 0) return;
        var pay = Math.min(owed, 0.3 * landlords), k = pay / owed;
        cs.forEach(function (c) { if (c.cls === 'worker' && c.cons < med) c.cons += k * p.relief * c.need; else if (c.cls !== 'worker') c.cons -= pay * c.cons / landlords; });
      } } }),
    law({ id: 'no_war', name: 'No war', about: 'Countries may not cut off trade, send troops, threaten or strike each other. Tension still rises and falls.' }),
    law({ id: 'no_nukes', name: 'No nuclear weapons', about: 'Nuclear weapons are banned: no country can launch a nuclear strike.' })
  ];

  return { LAWS: LAWS.map(function (d) { return d.id; }).concat(['food_reserve']) };
});
