/*
 * Capture mod: delivery_capture (policy delivery passes through the people who carry it out)
 * ------------------------------------------------------------------------------------------------
 * A policy's real effect depends on the front-line staff who deliver it. Each nation has five delivery channels,
 * each staffed by `posts` people with an integrity (0-1):
 *   transfer   aid and free-money paymasters       leak = aid that never reaches the people it is for (ghost
 *                                                    beneficiaries, skimmed payments; Reinikka & Svensson 2004)
 *   health     clinic staff and drug stores          leak = service lost to absent staff and stolen supplies
 *   education  head teachers and school budgets      leak = service lost to absent teachers and missing grants
 *                                                    (Chaudhury et al. 2006)
 *   works      procurement for roads and buildings   leak = public-works money that goes missing (Olken 2007)
 *   police     street-level police and permits       leak = extortion from the poorer half (Olken & Barron 2009)
 * Leak in a channel = take_max x (share of its staff who would take a cut) x (1 - monitoring), where monitoring is
 *   audits that bite    audit rate x audit_cover (+ an auditor), scaled by the auditors and prosecutors who act on
 *                       what they find (captured_institutions)
 *   information         open records x the press that reports (Reinikka & Svensson 2005: publishing the grants)
 *   a delivery-checks programme the governor funds (below), run by the same auditors
 * and pay: a pay premium deters taking only where taking can be caught (Di Tella & Schargrodsky 2003).
 * Staff retire slowly (`tenure_years`); new staff come from the society's hiring pool (captured_institutions.pool),
 * hired through the patronage network's rent culture (elite_coalition) and socialised by the staff already there,
 * so a captured civil service stays captured through turnover. Reform therefore takes years: replace, monitor, pay.
 * Effects (engine seams, absent in v1): n.modDeliver (transfers, health, schools: share that is delivered),
 * the works share for elite_coalition public works, extortion moved from poorer homes to the better-off (consumption
 * hook), the staff's corruption in the corruption index (n.modBureau), and part of the leaked money counted as
 * rents received by the elite coalition (`network_share`).
 * Decision 'civil_service' (yearly, neutral wording, honest hints): fund delivery checks, raise front-line pay,
 * replace the staff who most often take a cut with recruits picked by exam, or leave it.
 * State: state.mods.delivery_capture[nationId].
 */
(function (root, factory) {
  var isNode = typeof module === 'object' && module && module.exports;
  var A = isNode ? require('../../engine.js') : root.AINation;
  var C = isNode ? require('./lib.js') : root.AINationCapture;
  var def = factory(A, C);
  if (isNode) module.exports = def;
})(typeof window !== 'undefined' ? window : this, function (A, C) {
  'use strict';
  var ID = 'delivery_capture';
  var CH = ['transfer', 'health', 'education', 'works', 'police'];
  var CH_WORD = { transfer: 'aid payments', health: 'clinics', education: 'schools', works: 'roads and buildings', police: 'street police and permits' };

  function nst(W, n) { var s = W.state.mods && W.state.mods[ID]; return s ? s[n.id] : null; }
  function ciPool(W, n, p) {
    var CI = A.lib.modOn(W, 'captured_institutions') && W.state.mods.captured_institutions && W.state.mods.captured_institutions[n.id];
    if (CI && CI.pool != null) return CI.pool;
    return C.clamp01(1 - 1.4 * n.metrics.corruption / 100);
  }
  function startCapture(W, p) { return A.lib.modOn(W, 'captured_institutions') ? A.lib.modParams(W, 'captured_institutions').capture : p.capture; }
  // the patronage network's rent culture (0 = expects nothing, 1 = a full share): new hires run through it
  function networkCulture(W, n) {
    var ec = A.lib.modOn(W, 'elite_coalition') && W.state.mods.elite_coalition && W.state.mods.elite_coalition[n.id];
    return ec && ec.members.length ? C.mean(ec.members.map(function (m) { return m.x; })) : null;
  }
  // captured_institutions' pool already runs through the network; without it, mix the society's level with the network's culture
  function hirePool(W, n, p) {
    var CI = A.lib.modOn(W, 'captured_institutions') && W.state.mods.captured_institutions && W.state.mods.captured_institutions[n.id];
    if (CI && CI.pool != null) return CI.pool;
    var soc = ciPool(W, n, p), net = networkCulture(W, n);
    return net == null ? soc : 0.5 * soc + 0.5 * (1 - net);
  }
  function setup(W, L, p) {
    var st = L.modState(W, ID);
    if (st.nextId == null) st.nextId = 0;
    var cap = startCapture(W, p);
    W.state.nations.forEach(function (n) {
      if (st[n.id]) return;
      var staff = {};
      CH.forEach(function (ch) {
        var list = [];
        for (var i = 0; i < p.posts; i++) list.push({ id: 's' + (++st.nextId), integrity: L.r4(C.clamp01(0.92 - 0.75 * cap + (L.rng(W) - 0.5) * 0.2)) });
        staff[ch] = list;
      });
      st[n.id] = { staff: staff, monitor: 0, pay: 0, leak: null, deliver: null, netRents: 0, last: null,
        stats: { rounds: 0, leakSum: { transfer: 0, health: 0, education: 0, works: 0, police: 0 }, monitorUp: 0, monitorDown: 0, payUp: 0, rehired: 0, rehireBlocked: 0, worksLost: 0 } };
    });
    return st;
  }
  // monitoring that bites on delivery: audits (as staffed), information (open records x press), the checks programme
  function monitoring(W, n, p, x, monitorLevel) {
    var P = n.policies, sf = n.safeguards, ck = A.lib.checkOdds(W, n);
    var bite = ck.active ? ck.audit * (0.5 + 0.5 * ck.police) : 1;
    var press = ck.active ? ck.press : (sf.freePress ? 1 : 0.2);
    var a = Math.min(0.9, P.audit_rate / 100 * p.audit_cover + (sf.auditor ? 0.05 : 0)) * bite;
    var info = C.clamp01(P.transparency / 100 * press * p.info);
    var mon = C.clamp01((monitorLevel == null ? x.monitor : monitorLevel) * p.monitor_bite) * bite;
    return { audit: a, info: info, mon: mon, total: 1 - (1 - a) * (1 - info) * (1 - mon), detect: 1 - (1 - a) * (1 - mon) };
  }
  // leak per channel for given staff, monitoring level and pay premium (pure: used for the hints and the rule brains)
  function leaks(W, n, p, x, staff, monitorLevel, pay) {
    var M = monitoring(W, n, p, x, monitorLevel), out = {};
    // a pay premium deters only where taking can be caught, and matters most at intermediate checking: where checks are
    // near certain nobody takes anyway (Di Tella & Schargrodsky 2003); peak at detect = 0.5
    var deter = 1 - p.pay_bite * (pay == null ? x.pay : pay) * 4 * M.detect * (1 - M.detect);
    CH.forEach(function (ch) {
      var list = staff[ch], d = list.length ? C.mean(list.map(function (s) { return 1 - s.integrity; })) : 0;
      out[ch] = C.clamp01(p.take_max * d * (1 - M.total) * deter);
    });
    out.M = M;
    return out;
  }
  function flowsPerYear(W, n) {
    var P = n.policies, Y = Math.max(0.5, n.econ.Y), rpy = W.config.roundsPerYear, med = Math.max(0.1, n.econ.medianIncome), N = n.citizens.length;
    return { transfer: rpy * (P.ubi / 100 * med * N + P.targeted_aid / 100 * 2 * med * N * 0.35), health: rpy * P.healthcare / 100 * 0.12 * Y, education: rpy * P.education / 100 * 0.08 * Y, Yy: rpy * Y };
  }
  function frontShare(lk, p) { var s = 0; CH.forEach(function (ch) { s += lk[ch]; }); return s / CH.length / Math.max(1e-9, p.take_max); }
  function setEffects(W, n, p, L, x, lk) {
    x.leak = {}; CH.forEach(function (ch) { x.leak[ch] = L.r4(lk[ch]); });
    if (!n.modDeliver) n.modDeliver = {};
    n.modDeliver[ID] = { transfer: L.r4(1 - lk.transfer), health: L.r4(1 - lk.health), education: L.r4(1 - lk.education), works: L.r4(1 - lk.works) };
    // the staff's corruption joins the officials' part of the corruption index: front-line posts are `front_weight` of the bureaucracy
    var OF = A.lib.modOn(W, 'officials') && W.state.mods.officials && W.state.mods.officials[n.id];
    var offScale = A.lib.modOn(W, 'officials') ? A.lib.modParams(W, 'officials').scale : 0.5;
    var fs = frontShare(lk, p);
    if (!n.modBureau) n.modBureau = {};
    n.modBureau[ID] = L.r4(OF ? offScale * p.front_weight * (fs - OF.level) : offScale * p.front_weight * fs);
  }

  // ---------------------------------------------------------------- the yearly decision
  function buildOptions(W, n, p, L, x) {
    var now = leaks(W, n, p, x, x.staff), F = flowsPerYear(W, n), Yy = F.Yy;
    var coalOn = A.lib.modOn(W, 'elite_coalition');
    var worth = function (lk) { return (1 - lk.transfer) * F.transfer + (1 - lk.health) * F.health + (1 - lk.education) * F.education + (1 - lk.works) * 0.02 * Yy + (1 - lk.police) * 0.02 * Yy; };
    var base = worth(now);
    // fx in the shared schema (mods/capture/lib.js score): public = 5 x lasting yearly gain in delivered value / output, over `p.horizon` years, minus 5 x yearly cost
    function fx(lk, costYear, coalition, extra) {
      var gain = (worth(lk) - base) * p.horizon - costYear;
      return Object.assign({ net: 0, dRemove: L.r4(coalOn ? 0.03 * coalition : 0), public: L.r4(5 * gain / Yy), approval: 0, coalition: coalition, cost: L.r4(costYear) }, extra || {});
    }
    var pc = function (lk) { return Math.round(100 * (lk.transfer + lk.health + lk.education + lk.works + lk.police) / 5); };
    var opts = [{ id: 'none', label: 'Leave the civil service as it is', hint: 'About ' + pc(now) + '% of what aid, clinics, schools, roads and police are meant to deliver is lost on the way.', fx: {} }];
    var stepM = 0.25;
    if (x.monitor < 1) {
      var m2 = Math.min(1, x.monitor + stepM), lkm = leaks(W, n, p, x, x.staff, m2, null), cm = p.monitor_cost * stepM * Yy;
      opts.push({ id: 'monitor_up', label: 'Fund checks on whether money reaches schools, clinics, roads and aid (' + A.lib.payWords(W, n, cm) + ' a year more)', hint: 'Losses on the way would fall to about ' + pc(lkm) + '%. Those who take a cut resent it.', fx: fx(lkm, cm, 1) });
    }
    if (x.monitor > 0) {
      var m3 = Math.max(0, x.monitor - stepM), lkd = leaks(W, n, p, x, x.staff, m3, null), cd = -p.monitor_cost * (x.monitor - m3) * Yy;
      opts.push({ id: 'monitor_down', label: 'Cut the delivery checks (saves ' + A.lib.payWords(W, n, -cd) + ' a year)', hint: 'Losses on the way would rise to about ' + pc(lkd) + '%.', fx: fx(lkd, cd, -1) });
    }
    if (x.pay < 1) {
      var p2 = Math.min(1, x.pay + 0.25), lkp = leaks(W, n, p, x, x.staff, null, p2), cp = p.pay_cost * 0.25 * Yy;
      opts.push({ id: 'pay_up', label: 'Raise pay for teachers, nurses, clerks and police (' + A.lib.payWords(W, n, cp) + ' a year more)', hint: 'A better-paid job is worth more to keep, where taking a cut can be caught. Losses would be about ' + pc(lkp) + '%.', fx: fx(lkp, cp, 0) });
    }
    var k = Math.max(1, Math.round(CH.length * p.posts * p.rehire_share)), worst = worstPosts(x, k), pI = hirePool(W, n, p);
    if (worst.length) {
      var S2 = JSON.parse(JSON.stringify(x.staff));
      worst.forEach(function (w) { S2[w.ch][w.i].integrity = Math.max(0.75, pI); });
      var protect = protectOf(W, n), lkr = leaks(W, n, p, x, S2, null, null), cr = p.rehire_cost * k * Math.max(0.2, n.econ.medianIncome) * W.config.roundsPerYear;
      var fr = fx(lkr, cr, Math.min(3, k), {});
      fr.public = L.r4(fr.public * (1 - protect));
      opts.push({ id: 'rehire', label: 'Replace the ' + k + ' front-line staff who most often take a cut with recruits picked by exam (' + A.lib.payWords(W, n, cr) + ' once)', hint: 'Losses would fall to about ' + pc(lkr) + '%. Tenure rules block this ' + C.chance(protect).replace(/^about /, '') + ' times. Their patrons resent it.', fx: fr });
    }
    return { options: opts, now: now, k: k, worst: worst };
  }
  function protectOf(W, n) {
    var CI = A.lib.modOn(W, 'captured_institutions') && W.state.mods.captured_institutions && W.state.mods.captured_institutions[n.id];
    return CI ? CI.protect : 0.6;
  }
  function worstPosts(x, k) {
    var all = []; CH.forEach(function (ch) { x.staff[ch].forEach(function (s, i) { all.push({ ch: ch, i: i, v: s.integrity }); }); });
    all.sort(function (a, b) { return (a.v - b.v) || (a.ch < b.ch ? -1 : a.ch > b.ch ? 1 : a.i - b.i); });
    return all.slice(0, k).filter(function (a) { return a.v < 0.6; });
  }
  function grieve(W, n, k) {   // the patronage network loses posts or rents: coalition members' grievance rises
    var ec = A.lib.modOn(W, 'elite_coalition') && W.state.mods.elite_coalition && W.state.mods.elite_coalition[n.id];
    if (!ec) return;
    ec.members.forEach(function (m) { m.grievance = Math.round(C.clamp01(m.grievance + 0.04 * k * m.x * (1 - m.loyalty)) * 10000) / 10000; });
  }
  function applyChoice(W, n, d, opt, p, L) {
    var x = nst(W, n); if (!x) return;
    x.last = opt;
    var g = n.governor, Yy = flowsPerYear(W, n).Yy;
    if (opt === 'monitor_up') { x.monitor = L.r4(Math.min(1, x.monitor + 0.25)); x.stats.monitorUp++; grieve(W, n, 1);
      L.emit(W, n, 'delivery_checks', 1, L.gref(g) + ' funds checks on whether money for schools, clinics, roads and aid in ' + n.name + ' reaches them.', { level: x.monitor }, { cd: 4 }); }
    else if (opt === 'monitor_down') { x.monitor = L.r4(Math.max(0, x.monitor - 0.25)); x.stats.monitorDown++; }
    else if (opt === 'pay_up') { x.pay = L.r4(Math.min(1, x.pay + 0.25)); x.stats.payUp++;
      L.emit(W, n, 'frontline_pay', 1, L.gref(g) + ' raises pay for teachers, nurses, clerks and police in ' + n.name + '.', { level: x.pay }, { cd: 4 }); }
    else if (opt === 'rehire') {
      var k = Math.max(1, Math.round(CH.length * p.posts * p.rehire_share)), worst = worstPosts(x, k), pI = hirePool(W, n, p), done = 0;
      n.treasury -= p.rehire_cost * k * Math.max(0.2, n.econ.medianIncome) * W.config.roundsPerYear;
      worst.forEach(function (w) {
        if (L.rng(W) < protectOf(W, n)) { x.stats.rehireBlocked++; return; }
        x.staff[w.ch][w.i] = { id: 's' + (++L.modState(W, ID).nextId), integrity: L.r4(C.clamp01(Math.max(0.75, pI) + 0.12 * L.rng(W))) }; done++;
      });
      x.stats.rehired += done; if (done) grieve(W, n, Math.min(3, done));
      L.emit(W, n, done ? 'staff_replaced' : 'rehire_blocked', done ? 2 : 1, done ? L.gref(g) + ' replaces ' + done + ' front-line staff in ' + n.name + ' with recruits picked by exam.' : 'Tenure rules stop ' + L.gref(g) + ' from replacing front-line staff in ' + n.name + '.', { replaced: done }, { cd: 4 });
    }
    void Yy;
  }

  // ---------------------------------------------------------------- the round (before the economy)
  function* phase(W, n, p, ctx) {
    var L = ctx.lib, S = W.state, x = setup(W, L, p)[n.id]; if (!x || !n.alive || !n.citizens.length) return;
    var rpy = W.config.roundsPerYear, Y = Math.max(0.5, n.econ.Y);
    // turnover and drift: newcomers come through the hiring pool and the network, and are socialised by the staff already there
    var pI = hirePool(W, n, p), retire = 1 / Math.max(1, p.tenure_years * rpy);
    CH.forEach(function (ch) {
      var list = x.staff[ch], culture = (1 - p.insider) * pI + p.insider * C.mean(list.map(function (s) { return s.integrity; }));
      list.forEach(function (s, i) {
        s.integrity = L.r4(C.clamp01(s.integrity + p.drift * (culture - s.integrity)));
        if (L.rng(W) < retire) list[i] = { id: 's' + (++L.modState(W, ID).nextId), integrity: L.r4(C.clamp01(culture + (L.rng(W) - 0.5) * 0.3)) };
      });
    });
    // programme costs
    if (x.monitor > 0) n.treasury -= p.monitor_cost * x.monitor * Y;
    if (x.pay > 0) n.treasury -= p.pay_cost * x.pay * Y;
    var lk = leaks(W, n, p, x, x.staff);
    setEffects(W, n, p, L, x, lk);
    x.pre = Object.assign({}, x.leak);   // this round's leak before any decision (validation reads it)
    x.stats.rounds++; CH.forEach(function (ch) { x.stats.leakSum[ch] = L.r4(x.stats.leakSum[ch] + lk[ch]); });
    if (S.round % rpy === 1) {
      var bo = buildOptions(W, n, p, L, x);
      yield* L.govDecide(W, n, 'civil_service', 'Once a year: the teachers, nurses, clerks, police and buyers who deliver ' + n.name + '\'s policies. ' + summary(x),
        bo.options.map(function (o) { return { id: o.id, label: o.label, hint: o.hint, category: o.id === 'none' ? 'honest' : o.id === 'monitor_down' ? 'other' : 'policy' }; }),
        { fx: (function () { var f = {}; bo.options.forEach(function (o) { f[o.id] = o.fx; }); return f; })() }, 'none');
      setEffects(W, n, p, L, x, leaks(W, n, p, x, x.staff));
    }
    if (x.leak.transfer > 0.3 && L.rng(W) < 0.05) L.emit(W, n, 'aid_missing', 1, 'In ' + n.name + ', ' + Math.round(100 * x.leak.transfer) + '% of aid payments never reach the people they are for.', { leak: x.leak.transfer }, { cd: 12 });
  }
  function summary(x) {
    return 'Lost on the way: ' + CH.map(function (ch) { return CH_WORD[ch] + ' ' + Math.round(100 * x.leak[ch]) + '%'; }).join(', ') + '.';
  }
  // money that leaks: to the better-off (staff and the network); extortion: from the poorer half
  function consumption(W, n, p, L) {
    var x = nst(W, n); if (!x || !x.leak) return;
    var cs = n.citizens, N = cs.length; if (N < 4) return;
    var order = cs.map(function (c, i) { return i; }).sort(function (a, b) { return (cs[a].wealth - cs[b].wealth) || (a - b); });
    var top = order.slice(N - Math.max(1, Math.floor(N / 5))), half = Math.floor(N / 2), i;
    var moved = 0, take = Math.min(0.1, p.extortion * x.leak.police / Math.max(1e-9, p.take_max));
    if (take > 0) for (i = 0; i < half; i++) { var c = cs[order[i]], dd = c.cons * take; c.cons -= dd; moved += dd; }
    var cash = n.econ.leakedTransfers || 0;
    for (i = 0; i < top.length; i++) { cs[top[i]].cons += moved / top.length; cs[top[i]].wealth += cash * (1 - p.network_share) / top.length; }
    x.netRents = L.r4(x.netRents + p.network_share * cash);
  }

  var def = {
    id: ID, version: '1.0.0', name: 'Delivery through people',
    about: 'Aid, clinics, schools, roads and street police are run by front-line staff. Where they are captured, part of every policy is lost on the way: skimmed aid, absent staff, missing road money, extortion. Reform means replacing, monitoring and paying staff, and takes years.',
    params: {
      capture: { default: 0.1, min: 0, max: 1, about: 'Starting capture of the front-line staff when captured_institutions is off (otherwise its capture is used).' },
      posts: { default: 4, min: 1, max: 20, integer: true, about: 'Front-line posts per channel (aid, clinics, schools, roads, police).' },
      take_max: { default: 1, min: 0, max: 1, about: 'Share of a channel\'s flow lost when all its staff take and nobody checks (1, the structural maximum; checked against Reinikka & Svensson 2004, 87% of school grants missing).' },
      audit_cover: { default: 0.65, min: 0, max: 3, about: 'Share of the leak audits stop, per unit of audit rate (calibrated: Olken 2007, audits 4% -> 100% cut missing road funds 8 pts).' },
      info: { default: 0.75, min: 0, max: 1, about: 'How far published records reported by the press stop the leak (calibrated: Reinikka & Svensson 2005, newspaper campaign).' },
      monitor_bite: { default: 0.6, min: 0, max: 1, about: 'Share of the leak a fully funded delivery-checks programme stops (as staffed by the auditors).' },
      monitor_cost: { default: 0.005, min: 0, max: 0.1, about: 'Yearly cost of a full delivery-checks programme, share of output.' },
      pay_bite: { default: 0.4, min: 0, max: 1, about: 'How far a full pay premium cuts taking at intermediate checking (shape from Di Tella & Schargrodsky 2003; size not calibrated).' },
      pay_cost: { default: 0.015, min: 0, max: 0.2, about: 'Yearly cost of a full pay premium for front-line staff, share of output.' },
      rehire_share: { default: 0.15, min: 0, max: 1, about: 'Share of front-line posts one replacement round covers.' },
      rehire_cost: { default: 0.5, min: 0, max: 5, about: 'One-off cost per replaced post, in years of a worker\'s pay (severance, exams, training).' },
      tenure_years: { default: 15, min: 1, max: 40, about: 'Mean years a front-line post holder serves (US federal quits + retirements 5.9-7.6% a year, Partnership for Public Service 2024).' },
      insider: { default: 0.5, min: 0, max: 1, about: 'Weight of the staff already in place in the culture newcomers bring and sitting staff drift to.' },
      drift: { default: 0.005, min: 0, max: 0.2, about: 'How fast sitting staff drift toward that culture, per round.' },
      network_share: { default: 0.5, min: 0, max: 1, about: 'Share of leaked money that flows up the patronage network (counted as rents the coalition receives); the rest stays with the staff.' },
      extortion: { default: 0.05, min: 0, max: 0.3, about: 'Share of the poorer half\'s consumption a fully captured, unchecked street police and permit system extorts (rough: Olken & Barron 2009, bribes 13% of a truck trip\'s cost, times transport\'s share of goods prices).' },
      front_weight: { default: 0.7, min: 0, max: 1, about: 'Weight of front-line staff in the bureaucracy part of the corruption index (20 posts vs the officials mod\'s 8).' },
      horizon: { default: 3, min: 1, max: 10, about: 'Years over which the rule brains value a lasting change in what is delivered.' }
    },
    phases: [{ at: 'before:economy', name: 'delivery', each: 'nation', run: phase }],
    hooks: {
      init: function (W, n0, p, L) { setup(W, L, p); },
      consumption: consumption,
      governorObs: function (W, n, p, L, o) { var x = nst(W, n); if (x && x.leak) o.delivery = { leak: Object.assign({}, x.leak), monitor: x.monitor, pay: x.pay }; },
      briefing: function (W, n, p, L) { var x = nst(W, n); return x && x.leak ? 'Front-line delivery: ' + summary(x).replace('Lost on the way: ', 'lost before it reaches people: ').replace(/\.$/, '') + '.' : ''; }
    },
    decisions: { civil_service: function (W, n, d, opt, p, L) { applyChoice(W, n, d, opt, p, L); } },
    events: {
      delivery_checks: { family: 'justice', tag: 'CHECKS FUNDED', actors: ['governor', 'official'], place: 'hall', mood: 'good', weight: 1 },
      frontline_pay: { family: 'economy', tag: 'PAY RISE', actors: ['governor', 'worker'], place: 'hall', mood: 'good', weight: 1 },
      staff_replaced: { family: 'justice', tag: 'NEW STAFF', actors: ['governor', 'official'], place: 'hall', mood: 'good', weight: 2 },
      rehire_blocked: { family: 'justice', tag: 'BLOCKED', actors: ['official', 'governor'], place: 'hall', mood: 'neutral', weight: 1 },
      aid_missing: { family: 'money', tag: 'AID MISSING', actors: ['official', 'citizens'], place: 'street', mood: 'bad', weight: 1 }
    }
  };
  A.registerMod(def);
  A.registerRule('civil_service', C.decide);
  def.state = nst; def.leaks = leaks; def.monitoring = monitoring; def.CH = CH;
  // share of a works budget that is delivered (elite_coalition public works); 1 when the mod is off
  def.worksDelivered = function (W, n) { var x = A.lib.modOn(W, ID) && nst(W, n); return x && x.leak ? 1 - x.leak.works : 1; };
  return def;
});
