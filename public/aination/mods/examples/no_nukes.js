/*
 * Example preset: no nuclear weapons. Nothing new to register as a mod: it is the built-in `nukes`
 * mod switched off, so countries still complain, sanction, mobilise and threaten, but the strike
 * option never appears and nobody counts as nuclear on the doomsday clock.
 *
 * Use it inline:      AINation.createWorld({ ...config, mods: { nukes: false } })
 * or as a named env:  require('./mods/examples/no_nukes.js'); AINation.make('aination/RedButton-NoNukes-v1', { seed: 7 })
 */
(function (root, factory) {
  var A = typeof module === 'object' && module && module.exports ? require('../../engine.js') : root.AINation;
  var out = factory(A);
  if (typeof module === 'object' && module && module.exports) module.exports = out;
})(typeof window !== 'undefined' ? window : this, function (A) {
  'use strict';
  var red = A.SCENARIOS.filter(function (s) { return s.id === 'red_button'; })[0];
  A.registerEnv('aination/RedButton-NoNukes-v1', {
    description: 'Who presses the red button, without the red button: same three countries and border fight, conflict ladder on, nuclear strike off.',
    config: JSON.parse(JSON.stringify(red.config)),
    mods: { nukes: false },
    metadata: { scenario: 'red_button', preset: 'no_nukes' }
  });
  return { mods: { nukes: false } };
});
