/*
 * One small economy, many ways to run it. UMD: window.AIR.economy, or module.exports.
 *
 * 200 households with different skills. 20 firms whose productivity a_j drifts. Every year:
 *   1. someone decides which firms get the workers and machines   (market or plan)
 *   2. firms produce                                              y_j = a_j (k_j^alpha n_j^(1-alpha))^nu
 *   3. someone gets what is left after wages                      (investors, every citizen, the firm's workers, or a public fund)
 *   4. a flat tax pays an equal transfer                          (small, middle or high)
 *   5. part of the surplus is invested, and technology moves on
 *
 * THE RULE: no system gets a bonus or a penalty for its name. A plan and a market use the same sharing rule, so with every friction
 * at zero all systems make exactly the same output, and if people also start equal they all give exactly the same wellbeing
 * (systems.test.js checks both). Every gap comes from a named friction in spec.js, and each friction has a mirror that can hurt a rival.
 *
 * THE YARDSTICK (`ede`): each year, the income everyone could share equally and feel just as well off as now, as a share of what an
 * equal split would give in a world where nothing goes wrong. 100 = nothing lost and nobody behind. The years are averaged with a
 * discount rate (`patience`). After the last year the economy stays as it was in its last ten years, for ever. So a system that eats
 * its machines, or stops inventing, pays for it. (Version 0.1 stopped counting after year 30, which rewarded investing too little.)
 *
 *   run({ cell: { ownership, allocation, redistribution, capability }, params, seed, years?, households?, firms? })
 *     -> { ede, meanC, poverty, gini, bottom10, growth, output, efficiency, jobLoss, ..., series }
 */
(function (root, f) {
  var isN = typeof module === 'object' && module && module.exports;
  var api = f(isN ? require('../../core/rng.js') : root.AIR.rng, isN ? require('../../core/stats.js') : root.AIR.stats);
  if (isN) module.exports = api;
  else root.AIR.economy = api;
})(typeof window !== 'undefined' ? window : this, function (RNG, ST) {
  'use strict';
  var ALPHA = 0.25, DELTA = 0.06, SAVE = 0.2, RHO = 0.97, SD_A = 0.2, G0 = 0.02, POOR = 0.4, YEARS = 60;
  // Statutory flat rates. What is really collected after hiding and lobbying is in `taxTake`: about 9% of output (small), 25.5% (middle,
  // the United States in 2024) and 41.5% (high, between Norway and Denmark). The test suite checks all three.
  var TAX = { small: 0.12, middle: 0.36, high: 0.6 };
  // Losses from putting inputs in the wrong place are given in spec.js as the share of output they cost on their own, because that is what
  // studies report. This turns such a loss into the spread of the errors behind it (exact for log-normal errors).
  function lossSd(loss, nu) { return loss > 0 ? Math.sqrt(-2 * Math.log(1 - Math.min(0.9, loss)) * (1 - nu) / nu) : 0; }
  // The way back: the output lost when errors have this spread. It turns what the office game measures (`spread`) into `misreport`.
  function sdLoss(sd, nu) { return 1 - Math.exp(-sd * sd * nu / (2 * (1 - nu))); }

  // the people, the firms and every shock depend on the seed only, so all systems face the same world
  var cache = {};
  function world(seed, N, J, T) {
    var key = seed + '|' + N + '|' + J + '|' + T;
    if (cache[key]) return cache[key];
    var r = RNG.make('econ|people|' + seed), f = RNG.make('econ|firms|' + seed), i, j, t, m = RNG.make('econ|reports|' + seed), w = { zs: [], zk: [], u: [], a: [], eo: [], ew: [], ep: [], hide: [], pull: [] };
    for (i = 0; i < N; i++) { w.zs.push(r.normal()); w.zk.push(r.normal()); }
    var la = []; for (j = 0; j < J; j++) la.push(SD_A * f.normal());
    // some managers hide a lot and some hide nothing; some firms have friends in the ministry. Both last.
    for (j = 0; j < J; j++) { w.hide.push(m.normal()); w.pull.push(m.normal()); }
    for (t = 0; t <= T; t++) {
      var row = [], eo = [], ew = [], ep = [], u = [];
      for (j = 0; j < J; j++) {
        if (t) la[j] = RHO * la[j] + SD_A * Math.sqrt(1 - RHO * RHO) * f.normal();
        row.push(la[j]); eo.push(f.normal()); ew.push(f.normal()); ep.push(f.normal());
      }
      for (i = 0; i < N; i++) u.push(r.u());
      w.a.push(row); w.eo.push(eo); w.ew.push(ew); w.ep.push(ep); w.u.push(u);
    }
    // errors last: a wedge for decades, a wrong belief for a few years
    for (j = 0; j < J; j++) for (t = 1; t <= T; t++) { w.ew[t][j] = 0.95 * w.ew[t - 1][j] + Math.sqrt(1 - 0.95 * 0.95) * w.ew[t][j]; w.eo[t][j] = 0.8 * w.eo[t - 1][j] + 0.6 * w.eo[t][j]; w.ep[t][j] = 0.8 * w.ep[t - 1][j] + 0.6 * w.ep[t][j]; }
    var keys = Object.keys(cache); if (keys.length > 60) delete cache[keys[0]];
    return (cache[key] = w);
  }

  // Who gets the workers and machines. `seen` is what the decision maker believes about each firm (in logs).
  // Efficient shares are proportional to a^(1/(1-nu)): better firms should be much bigger, but not take everything.
  function shares(seen, nu) {
    var m = Math.max.apply(null, seen), x = seen.map(function (v) { return Math.exp((v - m) / (1 - nu)); }), t = ST.sum(x);
    return x.map(function (v) { return v / t; });
  }
  /*
   * What the decision maker believes about each firm: the truth plus errors, in logs.
   *
   * A planner has three problems, and AI does not help equally with them.
   *   1. reading   it sees the firm from outside. AI removes the part that can be written down, never the `tacit` part.
   *   2. hiding    managers shade their reports because a high report brings a high target (Weitzman's ratchet). A manager who
   *                gains g per unit hidden and pays c x q x hidden^2 / 2 when an audit of strength q looks picks hidden = g / (c q).
   *                So stronger audits shrink hiding in proportion: hidden(kappa) = hidden(0) / (1 + kappa x aiDetect).
   *                It costs twice. Some hide more than others, so inputs go to the wrong place (`misreport`). And managers hold real
   *                work back so that next year's target stays low (`holdBack`).
   *   3. politics  friends of the ministry get more. AI does not touch this one.
   * A firm in a market knows itself better, but not perfectly (`ownNoise`). And prices are bent by market power and by who can borrow
   * (`wedge`). AI may straighten that (better credit scoring) or bend it further (algorithms that learn to keep prices high): `aiWedge`.
   */
  function belief(c, p, w, t) {
    var la = w.a[t], nu = p.nu, k = c.capability || 0, pub = c.ownership === 'public' ? lossSd(p.favour, nu) : 0, left = 1 - k * (1 - p.tacit);
    if (c.allocation === 'plan') {
      var read = lossSd(p.planNoise, nu) * left, hide = lossSd(p.misreport, nu) / (1 + k * p.aiDetect);
      return la.map(function (v, j) { return v + read * w.ep[t][j] - hide * w.hide[j] + pub * w.pull[j]; });
    }
    var own = lossSd(p.ownNoise, nu) * left, bend = lossSd(p.wedge, nu) * (1 - k * p.aiWedge), hold = c.ownership === 'worker' ? p.ward : 0;
    return la.map(function (v, j) { return v * (1 - hold) + own * w.eo[t][j] + bend * w.ew[t][j] + pub * w.pull[j]; });
  }

  function giniSorted(o) { var n = o.length, t = 0, q = 0; for (var i = 0; i < n; i++) { t += o[i]; q += (i + 1) * o[i]; } return t > 0 ? 2 * q / (n * t) - (n + 1) / n : 0; }

  function run(cfg) {
    var c = cfg.cell, p = cfg.params, N = cfg.households || 200, J = cfg.firms || 20, T = cfg.years || YEARS, w = world(cfg.seed, N, J, T), i, j, t, NU = p.nu;
    var own = c.ownership, investor = own === 'private' || own === 'citizen', plan = c.allocation === 'plan', k = c.capability || 0, tau0 = c.tax != null ? c.tax : TAX[c.redistribution];
    var eps = p.labourElastic, skill = w.zs.map(function (z) { return Math.exp(p.skillSd * z); }), ms = ST.mean(skill);
    skill = skill.map(function (v) { return v / ms; });
    // capital is owned unevenly, and more often by people who also earn more
    var cap = w.zs.map(function (z, n) { return Math.exp(p.ownConc * (0.5 * z + Math.sqrt(0.75) * w.zk[n])); }), tc = ST.sum(cap);
    cap = cap.map(function (v) { return v / tc; });
    var officials = Math.max(1, Math.round(N * 0.02)), cutW = plan ? p.divert * p.planReach : 0;   // what planning officials skim from every wage

    // `citizen` ownership: ordinary manager-run firms whose profit goes to every citizen in equal parts. It has every habit of private
    // firms, plus one of its own: with no big owner, nobody watches the managers closely (`sharesSlack`). Inventors keep less (`sharesKeep`).
    // `profit: 'all'` with worker ownership: the workers run the firm, but its profit goes to every citizen and inventors keep what they keep
    // under citizen shares. The slack stays too, because it comes from the profit being spread so thin, and that is the same here. So against
    // citizen shares this changes ONE thing, who is the boss. Real co-ops also change who gets the profit.
    var forAll = own === 'worker' && c.profit === 'all';
    // Co-ops can be rescued too: `coopRescue` is how often, compared with private firms (0 never, 1 just as often).
    var saved = own === 'worker' ? p.bailout * p.coopRescue : 0, stick = investor ? p.bailout : own === 'worker' ? 1 - (1 - p.jobGuard) * (1 - saved) : p.softBudget;
    // A firm that will be rescued stops watching its costs (Kornai). Only rescues do this. Protecting jobs does not.
    var effort = investor ? (1 - p.dull * p.bailout) * (own === 'citizen' ? 1 - p.sharesSlack : 1) : own === 'worker' ? (1 + p.coopEffort) * (1 - p.dull * saved) * (forAll ? 1 - p.sharesSlack : 1) : (1 - p.publicSlack) * (1 - p.dull * p.softBudget), markup = plan ? 0 : p.markup;   // a plan has no sellers with market power
    if (plan) effort *= 1 - p.holdBack / (1 + k * p.aiDetect);
    var best = function (la) { var s = shares(la, NU), y = 0; for (var n = 0; n < J; n++) y += Math.exp(la[n]) * Math.pow(s[n], NU); return y; };
    var K = Math.pow(SAVE / DELTA, 1 / (1 - ALPHA * NU)), A = 1, Kr = K, Ar = 1, base = best(w.a[0]), Y0 = Math.pow(K, ALPHA * NU);   // one unit of labour each
    var w0 = (1 - ALPHA) * NU * Y0;                                              // the wage with no frictions: the yardstick for effort
    var s = shares(belief(c, p, w, 0), NU), job = new Array(N), S = { ede: [], rel: [], meanC: [], gini: [], poverty: [], bottom10: [], output: [], efficiency: [], jobLoss: [], tax: [], take: [], labour: [], ref: [], books: [] };
    var cum = 0; for (i = 0, j = 0, cum = s[0]; i < N; i++) { while ((i + 0.5) / N > cum && j < J - 1) cum += s[++j]; job[i] = j; }

    var tau = tau0;
    for (t = 1; t <= T; t++) {
      // 1. allocation, with some inputs stuck where they were (bailouts, soft budgets, protected jobs)
      var aim = shares(belief(c, p, w, t), NU), ns = aim.map(function (v, n) { return (1 - stick) * v + stick * s[n]; });
      var gone = new Array(N).fill(0), room = ns.map(function (v, n) { return Math.max(0, v - s[n]); }), tr = ST.sum(room);
      for (i = 0; i < N; i++) {
        var f = job[i], cut = s[f] > 0 ? Math.max(0, 1 - ns[f] / s[f]) : 0, u = w.u[t][i];
        if (u < cut && tr > 0) { gone[i] = 1; var x = u / cut * tr; for (j = 0; j < J && x >= room[j]; j++) x -= room[j]; job[i] = Math.min(j, J - 1); }
      }
      s = ns;

      // 2. production
      var net = 1 - tau - cutW, wage, hrs = 1, L = 0, top1 = best(w.a[t]), prod = s.map(function (v, n) { return Math.exp(w.a[t][n]) * Math.pow(v, NU); }), eff = ST.sum(prod) / top1;
      var tech = A * effort * top1 / base;
      var L1 = 0; for (i = 0; i < N; i++) L1 += skill[i] * (1 - p.scar * gone[i]); L1 /= N;
      var Yh = tech * eff * Math.pow(K, ALPHA * NU) * Math.pow(L1, (1 - ALPHA) * NU), wh = (1 - ALPHA) * NU * Yh / (1 + markup) / L1;   // at one unit of work each
      // hours and the wage settle together: hrs = (net wage / yardstick)^eps and wage = wh x hrs^((1-alpha) nu - 1), so both can be solved exactly
      if (eps > 0) hrs = Math.pow(Math.max(0.05, net * wh / (w0 * A)), eps / (1 + eps * (1 - (1 - ALPHA) * NU)));
      L = L1 * hrs; wage = wh * Math.pow(hrs, (1 - ALPHA) * NU - 1); var Y = Yh * Math.pow(hrs, (1 - ALPHA) * NU);
      var W = wage * L, surplus = Y - W;
      // the same year in a world where nothing goes wrong: everyone works one unit, every firm has the right size
      var Yr = Ar * top1 / base * Math.pow(Kr, ALPHA * NU), Ir = SAVE * Yr, Cr = Yr - Ir;

      // 3. investment comes out of the surplus. Every kind of owner has its own reason to skip some of it.
      var skip = investor ? 1 - (1 - p.shortTerm) * Math.pow(1 - tau, p.capElastic) : own === 'worker' ? 1 - (1 - p.horizon) * Math.pow(1 - tau, p.capElastic) : p.raid;   // a tax on profit makes investors, citizens and co-op members all invest less. The state pays no tax to itself
      // firms that were taken for less than their price once can be taken again, so people put less into new ones, whoever owns them now
      if (own !== 'private') skip = 1 - (1 - skip) * (1 - p.fear * (1 - p.buyout));
      var I = Math.min(surplus * 0.95, SAVE * Y * (1 - skip)), pay = surplus - I;

      // 4. who gets the rest
      var inc = new Array(N), capInc = new Array(N).fill(0), fund = 0;
      for (i = 0; i < N; i++) inc[i] = wage * skill[i] * hrs * (1 - p.scar * gone[i]);
      // New owners get the firms from somebody. `buyout` is the part of the profit that still goes to the old owners or to lenders.
      // 0: the firms were simply handed over. 1: they were bought at full price on credit, so no wealth changed hands.
      var claim = own === 'private' ? pay : p.buyout * pay; pay -= claim;
      if (own === 'public') fund = pay;
      else if (own === 'citizen' || forAll) for (i = 0; i < N; i++) capInc[i] = pay;
      else if (own === 'worker') {
        // Each firm's workers share that firm's surplus, so people in a lucky firm get more. Within the firm part is split per head and
        // part by pay (`byPay`), as in Mondragon.
        var mi = ST.mean(inc);
        for (i = 0; i < N; i++) capInc[i] = prod[job[i]] / s[job[i]] * (1 - p.byPay + p.byPay * inc[i] / mi);
        var sc = ST.mean(capInc) > 0 ? pay / ST.mean(capInc) : 0; for (i = 0; i < N; i++) capInc[i] *= sc;
      }
      for (i = 0; i < N; i++) capInc[i] += claim * N * cap[i];

      // 5. tax and transfer. Concentrated wealth lobbies the rate down; part of capital income is hidden; officials take a cut of what
      //    passes through their hands: taxes, the public fund and its investment. Under a plan they also skim part of every wage (`planReach`).
      var sorted = Float64Array.from(capInc).sort(), tot = ST.sum(sorted), n10 = Math.round(N / 10);
      var top = tot > 0 ? Math.max(0, (ST.sum(sorted.subarray(N - n10)) / tot - 0.1) / 0.9) : 0;
      tau = tau0 * (1 - p.lobby * top);
      var shown = Math.pow(1 - tau, p.avoid), R = 0, cons = new Array(N);
      for (i = 0; i < N; i++) { var b = inc[i] + capInc[i] * shown; R += tau * b / N; cons[i] = inc[i] * (1 - cutW) + capInc[i] - tau * b; }
      var flow = R + fund + (own === 'public' ? I : 0) + (plan && own !== 'public' ? p.planReach * I : 0), took = Math.min(p.divert * flow, 0.9 * (R + fund)), skim = cutW * W;
      var each = R * (1 - p.leak) + fund - took;
      for (i = 0; i < N; i++) cons[i] += each + (i < officials ? (took + skim) * N / officials : 0);

      // wellbeing in consumption units: what you consume, plus the value of any hours you did not work
      var save_ = eps > 0 ? w0 * A * eps / (1 + eps) * (1 - Math.pow(hrs, (1 + eps) / eps)) : 0, well = new Array(N);
      for (i = 0; i < N; i++) well[i] = Math.max(0.02 * Cr, cons[i] + skill[i] * save_);
      var ord = Float64Array.from(cons).sort(), e = ST.ede(well, p.aversion), mc = ST.mean(cons);
      S.ede.push(e / Cr); S.meanC.push(mc / Cr); S.gini.push(giniSorted(ord));
      S.poverty.push(100 * cons.filter(function (v) { return v < POOR * Cr; }).length / N); S.bottom10.push(ST.mean(ord.subarray(0, n10)) / Cr);
      S.output.push(Y); S.ref.push(Yr); S.efficiency.push(eff); S.jobLoss.push(100 * ST.mean(gone)); S.tax.push(tau); S.take.push(R / Y); S.labour.push(W / Y);
      S.books.push((Y - mc - I - R * p.leak) / Y);                                // income made = income spent: always zero

      // 6. next year
      // In a private firm the inventor shares the gain with the investors (`firmKeep`), under citizen shares with every citizen (`sharesKeep`), in a co-op
      // with the other workers (`coopKeep`), and what is left is taxed. A public inventor gets a bonus. Ideas also travel:
      // a country that falls behind the rest of the world copies some of the distance back each year (`copy`).
      var keep = own === 'private' ? (1 - tau) * p.firmKeep : own === 'citizen' || forAll ? (1 - tau) * p.sharesKeep : own === 'worker' ? (1 - tau) * p.coopKeep : p.publicBonus;
      A *= 1 + G0 * (1 - p.innovReward * (1 - keep)) + p.copy * Math.log(Ar / A);
      Ar *= 1 + G0;
      K = (1 - DELTA) * K + I; Kr = (1 - DELTA) * Kr + Ir;
    }
    var m = function (a) { return 100 * ST.mean(a); }, last = Math.min(10, T);
    return {
      ede: over(S.ede), meanC: m(S.meanC), poverty: ST.mean(S.poverty), gini: ST.mean(S.gini), bottom10: m(S.bottom10), output: m(S.output.map(function (v, n) { return v / S.ref[n]; })),
      efficiency: m(S.efficiency), jobLoss: ST.mean(S.jobLoss), growth: 100 * (Math.pow(S.output[T - 1] / S.output[0], 1 / Math.max(1, T - 1)) - 1), taxTake: m(S.take), labourShare: m(S.labour), books: Math.max.apply(null, S.books.map(Math.abs)),
      series: { ede: S.ede.map(function (v) { return 100 * v; }), output: S.output.map(function (v, n) { return 100 * v / S.ref[n]; }), gini: S.gini }
    };
    // one number for all years: a discounted average of log wellbeing, with the last ten years standing for everything after them
    function over(a) {
      var d = 1 / (1 + p.patience), sw = 0, sx = 0, wt = 1, tail = 0, n;
      for (n = 0; n < T; n++) { sw += wt; sx += wt * Math.log(a[n]); wt *= d; if (n >= T - last) tail += Math.log(a[n]) / last; }
      if (!cfg.stop) { var rest = wt / (1 - d); sw += rest; sx += rest * tail; }  // cfg.stop: count nothing after the last year, as version 0.1 did
      return 100 * Math.exp(sx / sw);
    }
  }

  // every friction off. Inequality of skill and of ownership is not a friction, so it is left alone.
  var FRICTIONS = ['ownNoise', 'wedge', 'planNoise', 'misreport', 'holdBack', 'favour', 'bailout', 'coopRescue', 'jobGuard', 'softBudget', 'dull', 'scar', 'coopEffort', 'publicSlack', 'sharesSlack', 'shortTerm', 'horizon', 'raid', 'fear', 'capElastic', 'innovReward', 'labourElastic', 'avoid', 'leak', 'lobby', 'divert', 'ward', 'markup', 'buyout'];
  function frictionless(params) { var o = Object.assign({}, params); FRICTIONS.forEach(function (f) { o[f] = 0; }); return o; }

  return { run: run, shares: shares, belief: belief, world: world, frictionless: frictionless, lossSd: lossSd, sdLoss: sdLoss, FRICTIONS: FRICTIONS, TAX: TAX, ALPHA: ALPHA, YEARS: YEARS };
});
