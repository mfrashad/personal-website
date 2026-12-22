/* Seeded random numbers for the research branches. UMD: window.AIR.rng, or module.exports. Never Math.random, never the clock. */
(function (root, f) { var a = f(); if (typeof module === 'object' && module && module.exports) module.exports = a; else { root.AIR = root.AIR || {}; root.AIR.rng = a; } })(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  function hash(s) { var h = 2166136261 >>> 0; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
  // make('race|7|noise') -> an independent stream. Separate tags keep one draw order from leaking into another,
  // so two arms on the same seed see the same shocks even when they make different choices.
  function make(tag) {
    var st = hash(tag) | 0, spare = null;
    function u() { var t = (st = (st + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
    var r = {
      u: u,
      range: function (a, b) { return a + (b - a) * u(); },
      int: function (n) { return Math.floor(u() * n) % n; },
      chance: function (p) { return u() < p; },
      normal: function () { if (spare !== null) { var s = spare; spare = null; return s; } var a, b, q; do { a = 2 * u() - 1; b = 2 * u() - 1; q = a * a + b * b; } while (q >= 1 || q === 0); q = Math.sqrt(-2 * Math.log(q) / q); spare = b * q; return a * q; },
      pick: function (arr) { return arr[Math.floor(u() * arr.length) % arr.length]; },
      shuffle: function (arr) { var x = arr.slice(); for (var i = x.length - 1; i > 0; i--) { var j = Math.floor(u() * (i + 1)); var t = x[i]; x[i] = x[j]; x[j] = t; } return x; }
    };
    return r;
  }
  return { hash: hash, make: make };
});
