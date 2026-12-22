/*
 * What happens to people's income when AI does more and more of the work. UMD: window.AIR.takeoff, or module.exports.
 *
 * Each year:
 *   1. AI gets better.        The idea equation of Jones et al. (2026): g = q R^lambda Q^-beta, where AI itself does a share s of the
 *                             research. Then d ln g / dt = lambda (growth of research inputs) + lambda (s - 1/r) g, with r = lambda / beta.
 *                             Progress feeds on itself, and explodes, only when r x s > 1 (recursive self-improvement).
 *   2. More tasks are automated, and output is made from machines and people (CES over tasks, as in Aghion, Jones and Jones 2019).
 *      A machine is used only where it is cheaper than a person.
 *   3. The wage is what one more worker adds. If that falls below what people need to turn up for work, jobs disappear instead.
 *   4. The income of the machines goes to whoever owns them: a few owners, the workers of each firm, every citizen, or the state.
 *   5. Promises made by politics (taxes, dividends) hold only as far as ordinary people still have leverage.
 *
 * Every new owner has its own weak spot. Workers: small crews, less reinvestment, stakes lost to outsiders. Citizens: the fund can be
 * raided, runs a little worse, officials take some. State: runs worse, officials take some, and it shares only what people can make it
 * share, but nobody can raid it, and it may reinvest more or less. Private owners: wealth stays with few and lobbies the tax down.
 *
 * With equal starting wealth and every friction at zero, all four owners give everyone exactly the same income (takeoff.test.js).
 *
 * THE YARDSTICK (`shared`), the same as in the systems branch: each year, the income everyone could share equally and feel just as well
 * off as now, as a share of an even split with nothing wasted. The even split is not the best anybody could do: it reinvests
 * the usual share. A state that reinvests more passes it in about 6 of 1,000 worlds. Years are averaged with the discount rate `patience`, and the last five
 * years stand for everything after them. (Version 0.1 mixed people and years in one number, so a poor early year looked like a poor person.)
 *
 *   run({ cell: { owner, tax, rsi, start }, params, seed, years?, households?, lever?, slower? }) -> { shared, ..., series }
 */
(function (root, f) {
  var isN = typeof module === 'object' && module && module.exports;
  var api = f(isN ? require('../../core/rng.js') : root.AIR.rng, isN ? require('../../core/stats.js') : root.AIR.stats);
  if (isN) module.exports = api;
  else root.AIR.takeoff = api;
})(typeof window !== 'undefined' ? window : this, function (RNG, ST) {
  'use strict';
  var LS0 = 0.6, BETA0 = 0.5, DELTA = 0.06, KY0 = 3, G0 = 0.012, MAXRATE = 12, YEARS = 50, LOOK = 30, LN10 = Math.LN10;
  // r = lambda / beta. Davidson and Houlden (2025) publish r_cog = r x alpha, 0.4 to 3.6 with middle 1.2, at alpha = 0.5 (the part of
  // research that thinking does). Our s already plays the part of alpha, so we divide it out: middle 1.2 / 0.5 = 2.4.
  var RETURNS = { weak: 1.0, middle: 2.4, strong: 4.8 };
  var TAX = { low: 0.27, high: 0.45 };

  // Capability in orders of magnitude above today. It starts at one per year, about the recent trend in effective training compute.
  // Research inputs grow fast now and settle at a slow rate later, because they cannot outgrow the economy for ever. Progress stops at `limit`:
  // software and chips cannot get better for ever. (Until version 0.3 this limit was a fixed 16 that no text mentioned, and it
  // set how long the change-over lasts.) MAXRATE is a second, fixed cap: never more than about five orders of magnitude in one year.
  function capability(p, r, T) {
    var x = 0, g = LN10, out = [0], dt = 0.02, s0 = p.aiShareNow, s1 = Math.max(s0, p.aiShare), fb = [r * s0];
    for (var t = 1; t <= T; t++) {
      for (var q = 0; q < 50; q++) {
        var s = s0 + (s1 - s0) * automated(p, x), gk = p.computeSlow + (p.computeFast - p.computeSlow) * Math.exp(-(t - 1 + q * dt) / p.computeFade);
        g = Math.max(0.02, Math.min(MAXRATE, g * Math.exp(dt * p.lambda * (gk + (s - 1 / r) * g)))); x = Math.min(p.limit, x + g * dt / LN10);
      }
      out.push(x); fb.push(r * s);
    }
    out.feedback = fb; return out;
  }
  // `slower`: the same AI progress, spread over this many times as many years
  function stretch(x, k) { if (k === 1) return x; var o = x.map(function (_, t) { var u = t / k, a = Math.floor(u), b = Math.min(x.length - 1, a + 1); return x[a] + (u - a) * (x[b] - x[a]); }); o.feedback = x.feedback; return o; }
  // share of today's human tasks that machines do, given capability. Zero today, by definition.
  function automated(p, x) { var s = function (v) { return 1 / (1 + Math.exp(-(v - p.half) / 1.1)); }; return p.ceiling * (s(x) - s(0)) / (1 - s(0)); }

  // Output relative to year 0. Tasks are hard to swap for each other (weak links), so whatever is scarce gets the income.
  // `phi` is what machines COULD do. They are only used where that is cheaper than a person, so better AI never lowers output.
  function output(p, A, phi, k, l, z) {
    var rho = 1 - 1 / p.swap; if (Math.abs(rho) < 0.02) rho = -0.02;
    var can = BETA0 + (1 - BETA0) * phi, wk = (1 - LS0) * Math.pow(BETA0, rho - 1), wl = LS0 * Math.pow(1 - BETA0, rho - 1);
    var ratio = Math.pow(wk / wl, 1 / rho) * z * k / Math.max(1e-9, l), want = ratio / (1 + ratio), b = Math.max(BETA0, Math.min(can, want));
    var m = wk * Math.pow(b, 1 - rho) * Math.pow(z * k, rho), h = wl * Math.pow(1 - b, 1 - rho) * Math.pow(Math.max(1e-9, l), rho);
    return { Y: A * Math.pow(m + h, 1 / rho), ls: h / (m + h), used: (b - BETA0) / (1 - BETA0) };
  }

  function run(cfg) {
    var c = cfg.cell, p = cfg.params, T = cfg.years || YEARS, N = cfg.households || 200, r0 = RNG.make('takeoff|' + cfg.seed), i, t;
    var skill = [], own = [], luck = [];
    for (i = 0; i < N; i++) { var a = r0.normal(), b = r0.normal(); skill.push(Math.exp(p.skillSd * a)); own.push(Math.exp(p.ownConc * (0.5 * a + Math.sqrt(0.75) * b))); luck.push(r0.u()); }
    var ms = ST.mean(skill), mp = ST.mean(own); skill = skill.map(function (v) { return v / ms; }); own = own.map(function (v) { return v / mp; });   // `own` is each person's private machines; the average is Kp
    var order = luck.map(function (v, n) { return n; }).sort(function (x, y) { return luck[x] - luck[y]; }), place = []; order.forEach(function (n, q) { place[n] = (q + 0.5) / N; });   // who loses their job first is luck
    var crewRank = RNG.make('takeoff|crew|' + cfg.seed).shuffle(place), officials = Math.max(1, Math.round(N * 0.01)), xs = stretch(capability(p, c.r != null ? c.r : RETURNS[c.rsi], T), cfg.slower || 1), start = c.owner === 'few' ? 1e9 : c.start || 0;
    var pub = c.owner === 'citizens' || c.owner === 'state', A = 1, Kp = 1, Kh = 0, Kr = 1, lev = 1, lev0 = 1, keep = 1, w0 = LS0;
    var S = { ls: [], jobs: [], lev: [], top1: [], Y: [], phi: [], rel: [], bottom50: [], wage: [], held: [], books: [] };

    for (t = 0; t <= T; t++) {
      var phi = automated(p, xs[t]), z = Math.exp(p.cheaper * xs[t]);
      if (t) A *= 1 + G0 + p.growthBoost * phi;
      // The new owners get their machines in the start year. How many depends on how much say people have by then.
      if (t === start) { Kh = Kp * p.stake * lev; scale(own, (Kp - Kh) / Kp); Kp -= Kh; lev0 = Math.max(1e-6, lev); }
      // After that a citizens' fund can be raided when people lose their say, unless it is locked in. Workers lose some stakes every year.
      // A state cannot be raided by private owners. Its weak spot is what it does with the money (below).
      if (t > start) {
        var stay = 1;
        if (c.owner === 'workers') stay = 1 - p.sellOut;
        else if (c.owner === 'citizens') { var now = Math.min(keep, p.lock + (1 - p.lock) * Math.min(1, lev / lev0)); stay = now / keep; keep = now; }
        var gone = Kh * (1 - stay); if (gone > 0) { if (Kp > 0) scale(own, (Kp + gone) / Kp); Kp += gone; Kh -= gone; }
      }
      var Khe = Kh * (c.owner === 'citizens' ? 1 - p.fundSlack : c.owner === 'state' ? 1 - p.stateSlack : 1), Ke = Kp + Khe;   // machines in public hands may run worse, and then earn less
      // wage and jobs
      var o = output(p, A, phi, Ke, 1, z), jobs = 1, wage = o.ls * o.Y;
      if (wage < p.floor * w0) { var lo = 0.001, hi = 1; for (var q = 0; q < 40; q++) { var mid = (lo + hi) / 2, oo = output(p, A, phi, Ke, mid, z); if (oo.ls * oo.Y / mid > p.floor * w0) lo = mid; else hi = mid; } jobs = lo; o = output(p, A, phi, Ke, jobs, z); wage = o.ls * o.Y / jobs; }
      // Every owner reinvests the same share of what the machines earn, except where a friction says otherwise. Chips, plants and power
      // take time to build, so nobody can grow faster than `build`. (Until version 0.4 a state could, and the yardstick could not.)
      var R = (1 - o.ls) * o.Y, Rh = R * Khe / Ke, Rp = R * Kp / Ke, will = c.owner === 'workers' ? 1 - p.workerShort : c.owner === 'state' ? 1 + p.stateBuild : 1;
      var Ip = Math.min(p.save * Rp, (p.build + DELTA) * Kp * KY0), Ih = Math.min(p.save * will * Rh, (p.build + DELTA) * Kh * KY0);
      // the old owners still get part of the profit if they were paid for their machines
      var bought = p.price * (Rh - Ih), pool = Rh - Ih - bought, rest = Rp - Ip + bought;

      var inc = new Array(N), capInc = new Array(N), working = new Array(N), ws = 0, mo = ST.mean(own);
      for (i = 0; i < N; i++) { working[i] = place[i] <= jobs || jobs >= 1; if (working[i]) ws += skill[i]; }
      for (i = 0; i < N; i++) { inc[i] = working[i] && ws > 0 ? o.ls * o.Y * N * skill[i] / ws : 0; capInc[i] = mo > 0 ? rest * own[i] / mo : rest; }
      if (c.owner === 'workers' && pool) {
        // The new machines sit in firms that employ few people (`crew`). Each firm's workers share that firm's machine income,
        // so the more of the income comes from new machines, the more of it goes to a small crew. A person who loses the job keeps `vested`.
        var fresh = pool * (1 - BETA0 / (BETA0 + (1 - BETA0) * o.used)), wtA = 0, wtC = 0, wt = new Array(N);
        for (i = 0; i < N; i++) { wt[i] = working[i] ? 1 : p.vested; wtA += wt[i]; if (crewRank[i] < p.crew) wtC += wt[i]; }
        for (i = 0; i < N; i++) capInc[i] += N * wt[i] * (wtC > 0 ? (pool - fresh) / wtA + (crewRank[i] < p.crew ? fresh / wtC : 0) : pool / wtA);
      } else if (pub && pool) {
        // Officials take a cut of both. A state that owns the machines shares the rest only as far as people can make it.
        var pass = (1 - p.divert) * (c.owner === 'citizens' ? 1 : p.stateShare + (1 - p.stateShare) * lev);
        for (i = 0; i < N; i++) capInc[i] += pool * pass + (i < officials ? pool * (1 - pass) * N / officials : 0);
      }
      var srt = capInc.slice().sort(function (x, y) { return y - x; }), tot = ST.sum(srt), n1 = Math.max(1, Math.round(N / 100)), n10 = Math.round(N / 10);
      var top = tot > 0 ? Math.max(0, (ST.sum(srt.slice(0, n10)) / tot - 0.1) / 0.9) : 0, tau = TAX[c.tax] * (1 - p.lobby * top) * (1 - p.taxPower * (1 - lev)), rev = 0, cons = new Array(N), saved = new Array(N), F = 0;
      for (i = 0; i < N; i++) { rev += tau * (inc[i] + capInc[i]) / N; saved[i] = p.saveWork * (1 - tau) * inc[i]; F += saved[i] / N; }
      // people who save buy new private machines, so owners need to put in less themselves
      if (F > Ip) { scale(saved, Ip / F); F = Ip; }
      for (i = 0; i < N; i++) cons[i] = (1 - tau) * (inc[i] + capInc[i]) + rev * (1 - p.leak) - saved[i] + (mo > 0 ? F * own[i] / mo : F);

      // what everyone would have if nothing were lost and the income were split evenly
      var or = output(p, A, phi, Kr, 1, z), Ir = Math.min(p.save * (1 - or.ls) * or.Y, (p.build + DELTA) * Kr * KY0), even = or.Y - Ir; Kr = (1 - DELTA) * Kr + Ir / KY0;
      var so = cons.slice().sort(function (x, y2) { return x - y2; });
      S.rel.push(ST.ede(cons.map(function (v) { return Math.max(0.02 * even, v); }), p.aversion) / even);
      S.books.push(Math.abs(o.Y - ST.mean(cons) - Ip - Ih - rev * p.leak) / o.Y);        // income made = income spent, saved or lost: always zero
      S.ls.push(o.ls); S.jobs.push(jobs); S.lev.push(lev); S.Y.push(o.Y); S.phi.push(o.used); S.wage.push(wage / w0); S.held.push(Kh / (Kh + Kp)); S.top1.push(ST.sum(srt.slice(0, n1)) / tot); S.bottom50.push(ST.mean(so.slice(0, N / 2)));

      // Leverage: how much ordinary people are needed. By default this follows the share of income that goes to work, as in the resource-curse
      // argument. `lever` tries two other readings: the share of people with a job, or the wage compared with today.
      var need = cfg.lever === 'jobs' ? jobs : cfg.lever === 'wage' ? wage / w0 : o.ls / LS0;
      lev = p.voice + (1 - p.voice) * Math.min(1, need);
      // next year. Private wealth grows from its own return, so a high return makes the gap grow by itself.
      for (i = 0; i < N; i++) own[i] = own[i] * (1 - DELTA) + (mo > 0 ? (Ip - F) / KY0 * own[i] / mo : (Ip - F) / KY0) + saved[i] / KY0;
      Kp = (1 - DELTA) * Kp + Ip / KY0; Kh = (1 - DELTA) * Kh + Ih / KY0;
    }
    var e = Math.min(T, LOOK), when = function (v) { for (var y = 0; y <= T; y++) if (S.phi[y] >= v * p.ceiling) return y; return T + 1; }, boom = false; xs.feedback.forEach(function (v) { if (v > 1) boom = true; });
    return {
      shared: over(S.rel), sharedLate: 100 * S.rel[e], bottom50: 100 * S.bottom50[e], top1: 100 * S.top1[e], labourShare: 100 * S.ls[e], jobs: 100 * S.jobs[e], leverage: 100 * S.lev[e],
      output: 100 * S.Y[e], wage: 100 * S.wage[e], automated: 100 * S.phi[e], speed: when(0.8) - when(0.2), explodes: boom ? 1 : 0, books: Math.max.apply(null, S.books),
      series: { shared: S.rel.map(h), output: S.Y.map(h), wage: S.wage.map(h), labourShare: S.ls.map(h), jobs: S.jobs.map(h), leverage: S.lev.map(h), top1: S.top1.map(h), automated: S.phi.map(h), bottom50: S.bottom50.map(h), capability: xs, held: S.held.map(h) }
    };
    function h(v) { return 100 * v; }
    function over(v) {
      var d = 1 / (1 + p.patience), sw = 0, sx = 0, wt = 1, tail = 0, last = Math.min(5, v.length);
      v.forEach(function (x, n) { sw += wt; sx += wt * Math.log(x); wt *= d; if (n >= v.length - last) tail += Math.log(x) / last; });
      var more = wt / (1 - d); return 100 * Math.exp((sx + more * tail) / (sw + more));
    }
  }
  function scale(v, k) { for (var i = 0; i < v.length; i++) v[i] *= k; }

  var FRICTIONS = ['divert', 'sellOut', 'fundSlack', 'stateSlack', 'workerShort', 'stateBuild', 'lobby', 'leak', 'taxPower', 'price'];
  // no friction: nothing leaks, politics keeps its promises, a stake is kept when the job goes, and everyone starts equal
  function frictionless(params) { var o = Object.assign({}, params); FRICTIONS.forEach(function (f) { o[f] = 0; }); return Object.assign(o, { voice: 1, lock: 1, vested: 1, crew: 1, stateShare: 1, skillSd: 0, ownConc: 0, saveWork: 0, floor: 0 }); }
  return { run: run, output: output, LS0: LS0, LOOK: LOOK, YEARS: YEARS, capability: capability, automated: automated, frictionless: frictionless, RETURNS: RETURNS, TAX: TAX };
});
