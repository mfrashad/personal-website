/*
 * Realism mod: neutral_names (v2 envs)
 * ------------------------------------------------------------------------------------------------
 * v1 names, colours and emblems follow the nation's SYSTEM ("Redgrad" in red with a hammer and sickle
 * for the state-run system), which primes an LLM governor and viewers (docs/paper/HYPOTHESES.md §8,
 * threat 5). With this mod on, every nation gets a made-up place name drawn from the seed (style
 * 'places', e.g. "Taluvo") or a letter ("Nation A"), a colour from a neutral set shuffled by the seed,
 * and the same emblem as every other nation. Names depend only on the seed and the nation's position,
 * never on its system. Draws come from a separate seeded stream (seed + '|names'), so naming does not
 * move the simulation's random numbers.
 */
(function (root, factory) {
  var A = typeof module === 'object' && module && module.exports ? require('../../engine.js') : root.AINation;
  var def = factory(A);
  if (typeof module === 'object' && module && module.exports) module.exports = def;
})(typeof window !== 'undefined' ? window : this, function (A) {
  'use strict';
  var ON = ['b', 'd', 'f', 'g', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v', 'z', 'br', 'dr', 'kr', 'tr', 'st', 'sh'];
  var VO = ['a', 'e', 'i', 'o', 'u', 'a', 'e', 'o'];
  var END = ['', '', 'n', 'r', 's', 'l', 'm'];
  var COLOURS = ['gold', 'teal', 'rose', 'violet', 'moss'];      // ui.js legacy tint keys: not tied to any system
  var BANNED = ['red', 'free', 'liber', 'nord', 'coop', 'common', 'volg', 'grad', 'iron', 'dragon', 'jade', 'lotus', 'gold', 'welby', 'fjord', 'sov', 'marx', 'lenin'];

  function names(seed, count, style) {
    var R = { rng: A.lib.hashSeed(String(seed) + '|names') }, rnd = function () { return A.lib.rngNext(R); };
    var pick = function (a) { return a[Math.floor(rnd() * a.length) % a.length]; };
    var out = [];
    if (style === 'letters') { for (var i = 0; i < count; i++) out.push('Nation ' + String.fromCharCode(65 + i)); return out; }
    var guard = 0;
    while (out.length < count && guard++ < 500) {
      var syl = 2 + (rnd() < 0.4 ? 1 : 0), w = '';
      for (var k = 0; k < syl; k++) w += pick(ON) + pick(VO);
      w += pick(END);
      var name = w.charAt(0).toUpperCase() + w.slice(1);
      var low = name.toLowerCase();
      if (name.length < 4 || name.length > 9 || out.indexOf(name) >= 0 || BANNED.some(function (b) { return low.indexOf(b) >= 0; })) continue;
      out.push(name);
    }
    return out;
  }
  function colours(seed) {
    var R = { rng: A.lib.hashSeed(String(seed) + '|colours') }, c = COLOURS.slice();
    for (var i = c.length - 1; i > 0; i--) { var j = Math.floor(A.lib.rngNext(R) * (i + 1)) % (i + 1); var t = c[i]; c[i] = c[j]; c[j] = t; }
    return c;
  }
  function apply(W, p) {
    var S = W.state, nm = names(W.config.seed, S.nations.length, p.style), col = colours(W.config.seed);
    S.nations.forEach(function (n, i) {
      n.name = nm[i] || ('Nation ' + (i + 1)); n.colorKey = col[i % col.length]; n.shade = 0; n.emblem = p.emblem;
      var nc = W.config.nations[i];
      if (nc) { nc.name = n.name; nc.nameSource = 'neutral_names'; nc.colorKey = n.colorKey; nc.shade = 0; nc.emblem = n.emblem; }
    });
  }

  var def = {
    id: 'neutral_names', version: '1.0.0', name: 'Neutral names',
    about: 'Countries get made-up names, colours and one shared emblem that say nothing about how they are run.',
    params: {
      style: { default: 'places', options: ['places', 'letters'], about: 'Made-up place names, or "Nation A", "Nation B"...' },
      emblem: { default: 'star', options: ['star', 'coin', 'people', 'rose'], about: 'The one emblem every nation shows.' }
    },
    hooks: { init: function (W, n0, p) { apply(W, p); } }
  };
  A.registerMod(def);
  def.names = names;
  return def;
});
