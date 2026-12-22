/*
 * Statistics for the research branches. UMD: window.AIR.stats, or module.exports. No dependencies.
 * The unit of analysis is always the run (or the seed), never the single decision.
 */
(function (root, f) { var isN = typeof module === 'object' && module && module.exports; var a = f(isN ? require('./rng.js') : root.AIR.rng); if (isN) module.exports = a; else root.AIR.stats = a; })(typeof window !== 'undefined' ? window : this, function (RNG) {
  'use strict';
  function ok(a) { return a.filter(function (x) { return x != null && isFinite(x); }); }
  function sum(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s; }
  function mean(a) { return a.length ? sum(a) / a.length : NaN; }
  function variance(a) { if (a.length < 2) return NaN; var m = mean(a), s = 0; for (var i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return s / (a.length - 1); }
  function sd(a) { return Math.sqrt(variance(a)); }
  function quantile(a, q) { var s = a.slice().sort(function (x, y) { return x - y; }); if (!s.length) return NaN; var p = (s.length - 1) * q, i = Math.floor(p), f = p - i; return i + 1 < s.length ? s[i] * (1 - f) + s[i + 1] * f : s[i]; }
  function median(a) { return quantile(a, 0.5); }
  function gini(v) { var s = v.slice().sort(function (a, b) { return a - b; }), n = s.length, t = sum(s), k = 0; if (n < 2 || t <= 0) return 0; for (var i = 0; i < n; i++) k += (i + 1) * s[i]; return 2 * k / (n * t) - (n + 1) / n; }
  // equally-distributed-equivalent level (Atkinson 1970): the equal amount that gives the same social welfare. eps 0 = mean, 1 = log utility.
  function ede(v, eps) { var n = v.length, i, s = 0; if (!n) return NaN; if (eps === 0) return mean(v); if (Math.abs(eps - 1) < 1e-9) { for (i = 0; i < n; i++) s += Math.log(Math.max(1e-9, v[i])); return Math.exp(s / n); } for (i = 0; i < n; i++) s += Math.pow(Math.max(1e-9, v[i]), 1 - eps); return Math.pow(s / n, 1 / (1 - eps)); }

  // ---- special functions
  function lgamma(x) { var c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.001208650973866179, -0.000005395239384953], y = x, t = x + 5.5, s = 1.000000000190015; t -= (x + 0.5) * Math.log(t); for (var j = 0; j < 6; j++) s += c[j] / ++y; return -t + Math.log(2.5066282746310005 * s / x); }
  function betacf(a, b, x) { var m2, aa, c = 1, d = 1 - (a + b) * x / (a + 1), h, del; if (Math.abs(d) < 1e-300) d = 1e-300; d = 1 / d; h = d; for (var m = 1; m <= 300; m++) { m2 = 2 * m; aa = m * (b - m) * x / ((a - 1 + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-300) d = 1e-300; c = 1 + aa / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; h *= d * c; aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + 1 + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-300) d = 1e-300; c = 1 + aa / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; del = d * c; h *= del; if (Math.abs(del - 1) < 1e-12) break; } return h; }
  function betainc(a, b, x) { if (x <= 0) return 0; if (x >= 1) return 1; var bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b; }
  function betainv(p, a, b) { var lo = 0, hi = 1; for (var i = 0; i < 80; i++) { var m = (lo + hi) / 2; if (betainc(a, b, m) < p) lo = m; else hi = m; } return (lo + hi) / 2; }
  function normCdf(z) { var t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989422804014327 * Math.exp(-z * z / 2), p = d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - p : p; }
  function normInv(p) { var lo = -9, hi = 9; for (var i = 0; i < 80; i++) { var m = (lo + hi) / 2; if (normCdf(m) < p) lo = m; else hi = m; } return (lo + hi) / 2; }
  function tCdf(t, df) { var x = df / (df + t * t), p = 0.5 * betainc(df / 2, 0.5, x); return t > 0 ? 1 - p : p; }

  // ---- intervals and tests
  function clopperPearson(k, n, conf) { var a = 1 - (conf || 0.95); return { p: n ? k / n : NaN, lo: k === 0 ? 0 : betainv(a / 2, k, n - k + 1), hi: k === n ? 1 : betainv(1 - a / 2, k + 1, n - k) }; }
  function lchoose(n, k) { return lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1); }
  // Fisher exact, two-sided: k1 of n1 vs k2 of n2
  function fisher(k1, n1, k2, n2) { var K = k1 + k2, N = n1 + n2, lo = Math.max(0, K - n2), hi = Math.min(K, n1), base = lchoose(N, K), p0 = Math.exp(lchoose(n1, k1) + lchoose(n2, K - k1) - base), p = 0; for (var k = lo; k <= hi; k++) { var pk = Math.exp(lchoose(n1, k) + lchoose(n2, K - k) - base); if (pk <= p0 * (1 + 1e-7)) p += pk; } return Math.min(1, p); }
  // McNemar exact (paired yes/no): b = only A yes, c = only B yes
  function mcnemar(b, c) { var n = b + c; if (!n) return 1; var k = Math.min(b, c), p = 0; for (var i = 0; i <= k; i++) p += Math.exp(lchoose(n, i) - n * Math.LN2); return Math.min(1, 2 * p); }
  function bootstrap(d, o) { o = o || {}; d = ok(d); var B = o.B || 5000, n = d.length, f = o.stat || mean, r = RNG.make('boot|' + (o.seed || 1)), out = new Array(B), a = 1 - (o.conf || 0.95); if (!n) return { est: NaN, lo: NaN, hi: NaN }; if (n === 1) return { est: f(d), lo: NaN, hi: NaN }; for (var b = 0; b < B; b++) { var x = new Array(n); for (var i = 0; i < n; i++) x[i] = d[r.int(n)]; out[b] = f(x); } return { est: f(d), lo: quantile(out, a / 2), hi: quantile(out, 1 - a / 2) }; }
  // paired sign-flip permutation test on the mean, two-sided. Exact up to n = 16.
  function signFlip(d, seed) { d = ok(d); var n = d.length; if (!n) return NaN; var obs = Math.abs(sum(d)) - 1e-12, c = 0, i, s; if (n <= 16) { var T = 1 << n; for (var m = 0; m < T; m++) { s = 0; for (i = 0; i < n; i++) s += (m >> i) & 1 ? d[i] : -d[i]; if (Math.abs(s) >= obs) c++; } return c / T; } var B = 20000, r = RNG.make('flip|' + (seed || 1)); for (var b = 0; b < B; b++) { s = 0; for (i = 0; i < n; i++) s += r.u() < 0.5 ? d[i] : -d[i]; if (Math.abs(s) >= obs) c++; } return (c + 1) / (B + 1); }
  // two one-sided t tests: is the mean difference inside +/- margin?
  function tost(d, margin) { d = ok(d); var n = d.length, m = mean(d), se = sd(d) / Math.sqrt(n); if (n < 2) return { p: NaN, equivalent: false }; if (se < 1e-12) { var inside = Math.abs(m) < margin; return { p: inside ? 0 : 1, equivalent: inside }; } var p = Math.max(1 - tCdf((m + margin) / se, n - 1), tCdf((m - margin) / se, n - 1)); return { p: p, equivalent: p < 0.05 }; }
  // Holm step-down: [{id, p}] -> same with pHolm and reject
  function holm(list, alpha) { alpha = alpha || 0.05; var s = list.slice().sort(function (a, b) { return a.p - b.p; }), m = s.length, run = 0, out = {}; s.forEach(function (x, i) { run = Math.max(run, Math.min(1, (m - i) * x.p)); out[x.id] = { pHolm: run, reject: run < alpha }; }); return list.map(function (x) { return Object.assign({}, x, out[x.id]); }); }
  // one trend test for ordered doses with run-level yes/no outcomes (Cochran-Armitage), permutation p
  function trend(groups, seed) { var xs = [], ys = []; groups.forEach(function (g) { g.y.forEach(function (y) { xs.push(g.dose); ys.push(+y); }); }); var mx = mean(xs), stat = function (y) { var s = 0; for (var i = 0; i < y.length; i++) s += (xs[i] - mx) * y[i]; return s; }, obs = stat(ys), r = RNG.make('trend|' + (seed || 1)), B = 10000, c = 0; for (var b = 0; b < B; b++) if (Math.abs(stat(r.shuffle(ys))) >= Math.abs(obs) - 1e-12) c++; return { stat: obs, p: (c + 1) / (B + 1) }; }
  // 2x2 interaction on seed-paired cells: (d - c) - (b - a) per seed
  function interaction(a, b, c, d) { return a.map(function (_, i) { return (d[i] - c[i]) - (b[i] - a[i]); }); }
  function tInv(p, df) { var lo = -400, hi = 400; for (var i = 0; i < 90; i++) { var m = (lo + hi) / 2; if (tCdf(m, df) < p) lo = m; else hi = m; } return (lo + hi) / 2; }
  // the mean with its t interval. The bootstrap interval above is too narrow for few seeds (it covers 85% instead of 95% at n = 5), so verdicts use this one.
  function tInterval(d, conf) { d = ok(d); var n = d.length, m = mean(d); if (n < 2) return { est: m, lo: NaN, hi: NaN }; var w = tInv(1 - (1 - (conf || 0.95)) / 2, n - 1) * sd(d) / Math.sqrt(n); return { est: m, lo: m - w, hi: m + w }; }
  // difference of two shares, k1/n1 minus k0/n0, with Newcombe's interval (from two Wilson intervals)
  function shareDiff(k0, n0, k1, n1) { var z = 1.959964, W = function (k, n) { var p = k / n, c = (p + z * z / (2 * n)) / (1 + z * z / n), h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / (1 + z * z / n); return { p: p, lo: c - h, hi: c + h }; }, a = W(k0, n0), b = W(k1, n1), d = b.p - a.p; return { est: d, lo: d - Math.sqrt(Math.pow(b.p - b.lo, 2) + Math.pow(a.hi - a.p, 2)), hi: d + Math.sqrt(Math.pow(b.hi - b.p, 2) + Math.pow(a.p - a.lo, 2)) }; }

  /*
   * THE DECISION RULE. One place, used for real results and for the power simulation.
   *   x: { n, mean, lo, hi (95% interval), p (after Holm), pSame (equivalence, after Holm) }   o: { direction: up | down | none | any, sesoi }
   *
   *   too few seeds                 fewer than 6. The sign-flip test cannot reach p < 0.05 below that.
   *   supported                     p < 0.05 after Holm, the whole interval on the predicted side of zero, and the estimate at least `sesoi`
   *   refuted, too small to matter  the whole interval inside plus or minus `sesoi`
   *   refuted, the other way        the whole interval on the other side of zero
   *   right way, size unclear       as "supported", but the estimate is below `sesoi`, and the interval still reaches it
   *   unclear                       everything else
   * direction none: supported = the equivalence test passes after Holm. refuted = the whole interval outside plus or minus `sesoi`.
   */
  var MIN_SEEDS = 6;
  function label(x, o) {
    var s = o.sesoi || 0, k = o.direction === 'down' ? -1 : 1, lo = k > 0 ? x.lo : -x.hi, hi = k > 0 ? x.hi : -x.lo, m = k * x.mean;
    if (!(x.n >= MIN_SEEDS)) return 'too few seeds';
    if (o.direction === 'none') return x.pSame < 0.05 ? 'supported' : lo > s || hi < -s ? 'refuted' : 'unclear';
    if (o.direction === 'any' || !o.direction) return x.p < 0.05 && lo > 0 && m >= s ? 'up' : x.p < 0.05 && hi < 0 && -m >= s ? 'down' : s > 0 && lo > -s && hi < s ? 'no effect that matters' : 'unclear';
    if (s > 0 && lo > -s && hi < s) return 'refuted, too small to matter';
    if (hi < 0) return 'refuted, the other way';
    if (lo > 0 && x.p < 0.05) return m >= s ? 'supported' : 'right way, size unclear';
    return 'unclear';
  }
  // one contrast on its own (a family of one). `fast` uses a t test in place of 20,000 random sign flips, for power simulations.
  // `analyse.all` applies Holm over the whole family first.
  function verdict(d, o) { o = o || {}; d = ok(d); var ci = tInterval(d), x = { n: d.length, mean: ci.est, lo: ci.lo, hi: ci.hi, p: o.fast && d.length > 16 ? 2 * (1 - tCdf(Math.abs(mean(d)) / (sd(d) / Math.sqrt(d.length)), d.length - 1)) : signFlip(d, o.seed) }; if (o.direction === 'none') x.pSame = tost(d, o.sesoi || 0).p; x.label = label(x, o); return x; }
  return { ok: ok, sum: sum, mean: mean, variance: variance, sd: sd, quantile: quantile, median: median, gini: gini, ede: ede, betainc: betainc, betainv: betainv, normCdf: normCdf, normInv: normInv, tCdf: tCdf, clopperPearson: clopperPearson, fisher: fisher, mcnemar: mcnemar, bootstrap: bootstrap, signFlip: signFlip, tost: tost, holm: holm, trend: trend, interaction: interaction, tInv: tInv, tInterval: tInterval, shareDiff: shareDiff, label: label, verdict: verdict, MIN_SEEDS: MIN_SEEDS };
});
