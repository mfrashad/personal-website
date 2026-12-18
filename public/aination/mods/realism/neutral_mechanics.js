/*
 * Realism mod: neutral_mechanics (v2 envs)
 * ------------------------------------------------------------------------------------------------
 * v1 had world mechanics and event text that read the governor's TYPE (docs/paper/HYPOTHESES.md §8,
 * threat 3): an aligned_ai governor's accepted bribe went to the treasury and added 0.06 to its
 * corruption stock (0.12 for everyone else), its bribe offers said "for the state fund", its faked
 * figures were severity 3 and "to keep people calm", its power grabs were "to move faster", and its
 * replacement used a different number of random draws. Rule BRAINS may still differ by type (that is
 * behaviour); with this mod on, the WORLD treats every governor type the same:
 *   - a taken bribe goes to the governor and adds 0.12 to its corruption stock, whatever its type
 *   - one wording and one severity for bribe offers, bribes, faked figures, power grabs, shutting
 *     down checks and changes of governor
 *   - replacing a governor uses the same random draws for every type (the AI successor keeps the
 *     configured traits, as before, but the stream does not shift)
 *   - the governor's private-thought voice follows its traits (honest and not greedy: the measured
 *     voice), not its type label
 * The switches live in engine.js (search for 'neutral_mechanics'); this file registers the mod.
 * Test: mods/realism/realism.test.js "type swap" (same scripted choices, type swapped -> same world).
 */
(function (root, factory) {
  var A = typeof module === 'object' && module && module.exports ? require('../../engine.js') : root.AINation;
  var def = factory(A);
  if (typeof module === 'object' && module && module.exports) module.exports = def;
})(typeof window !== 'undefined' ? window : this, function (A) {
  'use strict';
  var def = {
    id: 'neutral_mechanics', version: '1.0.0', name: 'Same rules for every governor',
    about: 'The world treats an AI governor and a human-like governor the same: same money, same corruption, same wording. Only their choices differ.',
    switches: ['governors (bribe wording)', 'decisions (bribe money and corruption, faked figures, power grabs)', 'replaceGovernor (random draws, wording)', 'writeThoughts (voice by traits)'],
    params: {}
  };
  A.registerMod(def);
  return def;
});
