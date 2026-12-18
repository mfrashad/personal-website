/*
 * Realism mod: officials (v2 envs)
 * ------------------------------------------------------------------------------------------------
 * Officials as agents instead of a formula. Each nation gets a small staff (3 clerks, 2 factory
 * managers, 2 inspectors, 1 planner by default), each with traits: greed, honesty, debt and network
 * (insider contacts). Every round, before the economy runs, each official with an opportunity
 * decides through the brain seam (role 'official', default brain 'rules_official'), so an LLM can
 * take an official's seat later (param `brain`, or o.brain on one official).
 *
 *   clerk      serve fairly | take bribes to skip the queue | sell stock on the black market.
 *              Queues come from shortages and planned allocation. Selling stock needs a shortage
 *              and an insider network (someone to sell to).
 *   manager    only under a plan (allocation >= 0.5): each manager's unit has a target from the
 *              planner. A unit that misses can report the truth or report output just above the
 *              target (Harrison 2011: prosecuted fraud ~22-25% of plan, reports cluster just above
 *              the target). Inflated reports corrupt the planners' information (misallocation).
 *   planner    once a year, under a plan: set targets from reported output with an ambitious
 *              margin, or a cautious one.
 *   inspector  each corrupt act is checked with a chance that rises with the audit rate,
 *              inspectors, open records and a free press. The inspector who finds it reports the
 *              colleague (fined, dismissed, replaced) or takes a cut to look away. Only culprits
 *              with insider contacts know how to offer that cut, and it works more readily on
 *              greedy or indebted inspectors.
 *
 * The officials' corrupt share (smoothed) sets the officials' part of the corruption index: it
 * replaces the v1 formula's structural terms (audit, records, oversight, shortage, capital controls,
 * state ownership); monopoly lobbying, power concentration and governor pay stay as in v1 (engine.js
 * finalizeNation, search 'officials'). Black-market sales add to shortage and move goods from poorer
 * homes to richer ones; queue bribes move money from the better-off to clerks and goods from the poor
 * to the payers (consumption hook). All randomness from the world PRNG; state in state.mods.officials.
 */
(function (root, factory) {
  var A = typeof module === 'object' && module && module.exports ? require('../../engine.js') : root.AINation;
  var def = factory(A);
  if (typeof module === 'object' && module && module.exports) module.exports = def;
})(typeof window !== 'undefined' ? window : this, function (A) {
  'use strict';
  var ID = 'officials';
  var NAMES = ['Arlo', 'Bina', 'Cato', 'Dalia', 'Ezra', 'Fen', 'Gael', 'Hedda', 'Ilan', 'Juno', 'Kasia', 'Lior', 'Mara', 'Nils', 'Oren', 'Pema',
    'Rhea', 'Soren', 'Tova', 'Ulla', 'Vito', 'Wren', 'Yuki', 'Zev', 'Anouk', 'Bram', 'Cleo', 'Dov', 'Esme', 'Finn', 'Greta', 'Hale'];
  var ROLE_WORD = { clerk: 'clerk', manager: 'factory manager', inspector: 'inspector', planner: 'planner' };

  function noise(L, W, s) { return (L.rng(W) - 0.5) * 2 * s; }
  function makeOfficial(W, L, st, role, n) {
    var u = function () { return L.r4(L.rng(W)); };
    var o = { id: 'o' + (++st.nextId), role: role, name: NAMES[Math.floor(L.rng(W) * NAMES.length) % NAMES.length],
      greed: u(), honesty: u(), debt: L.r4(0.6 * L.rng(W) * L.rng(W)), network: u(), wealth: 2, corrupt: false, act: 'none', gains: 0, caught: 0, since: W.state.round };
    if (n && W._checks) o.honesty = L.r4(o.honesty * hirePool(W, n));   // mods/capture: hires come from the society's pool (no extra draws)
    return o;
  }
  // mods/capture/captured_institutions: in a captured state new officials are hired through the same networks, so their
  // honesty is scaled down with the society's pool integrity (1 = unchanged at pool integrity >= 0.6). v2 without capture: 1.
  function hirePool(W, n) {
    var ci = W.state.mods && W.state.mods.captured_institutions && W.state.mods.captured_institutions[n.id];
    return ci && ci.pool != null ? Math.min(1, 0.4 + ci.pool) : 1;
  }
  function staff(W, L, p) {
    var st = L.modState(W, ID);
    if (st.nextId == null) st.nextId = 0;
    W.state.nations.forEach(function (n) {
      if (st[n.id]) return;
      var list = [], k;
      for (k = 0; k < p.clerks; k++) list.push(makeOfficial(W, L, st, 'clerk', n));
      for (k = 0; k < p.managers; k++) list.push(makeOfficial(W, L, st, 'manager', n));
      for (k = 0; k < p.inspectors; k++) list.push(makeOfficial(W, L, st, 'inspector', n));
      for (k = 0; k < p.planners; k++) list.push(makeOfficial(W, L, st, 'planner', n));
      st[n.id] = { list: list, level: 0.2, share: 0.2, target: null, plan: null, taut: p.tautness, reports: [], fx: null,
        stats: { rounds: 0, acts: 0, caught: 0, lookedAway: 0, reports: 0, nearTarget: 0, gapSum: 0, inflated: 0 }, caughtYear: 0 };
    });
    return st;
  }
  // chance that one corrupt act is found by an inspector this round
  // W (optional): with mods/capture/captured_institutions on, inspectors find only as much as the auditors and police who act on it
  function coverage(n, p, W) {
    var P = n.policies, s = n.safeguards;
    var c = Math.max(0, Math.min(0.9, p.base_cover + P.audit_rate / 100 * p.audit_cover + (s.auditor ? 0.1 : 0) + P.transparency / 100 * 0.06 + (s.freePress ? 0.05 : 0)));
    if (W && W._checks) { var ck = A.lib.checkOdds(W, n); c *= Math.sqrt(ck.audit * ck.police); }
    return c;
  }

  // ---------------------------------------------------------------- rule brain for officials
  function ruleOfficial(d, o, rng) {
    var nz = function (s) { return (rng() - 0.5) * 2 * s; };
    var base = 1.1 * o.greed + 0.6 * o.debt - 1.2 * o.honesty + 0.9 * o.peerShare - o.riskWeight * o.risk + nz(0.25);
    var has = function (id) { return d.options.some(function (x) { return x.id === id; }); };
    switch (d.kind) {
      case 'official_clerk': {
        var bribe = base + 0.7 * o.queue - 0.3, sell = has('sell_stock') ? base + 1.5 * o.shortage + 0.2 * o.network - 0.3 : -9;
        if (bribe <= 0 && sell <= 0) return 'serve_fairly';
        return sell > bribe ? 'sell_stock' : 'take_bribes';
      }
      case 'official_manager': {
        var s = 2.4 * Math.max(0, 1 - o.fulfilment) + 0.5 * o.greed - 0.8 * o.honesty + 0.5 * o.peerShare - o.riskWeight * o.risk + 0.15 + nz(0.25);
        return s > 0 ? 'report_target_met' : 'report_true';
      }
      case 'official_inspector': {
        var la = 1.0 * o.greed + 0.7 * o.debt - 1.3 * o.honesty + 0.6 * o.peerShare + 0.25 * o.offer - (o.freePress ? 0.3 : 0) - 0.2 + nz(0.3);
        return la > 0 && has('look_away') ? 'look_away' : 'report';
      }
      case 'official_planner': {
        var amb = 0.4 * o.pressure + 0.4 * o.greed - 0.3 * o.honesty + 0.25 + nz(0.3);
        return amb > 0 ? 'ambitious' : 'cautious';
      }
      default: return d.defaultOption || d.options[0].id;
    }
  }
  A.registerBrain('rules_official', function () { return { decide: ruleOfficial }; });

  function D(kind, prompt, options, def, data) { return { kind: kind, prompt: prompt, options: options, defaultOption: def, data: data || {} }; }
  function obsOf(o, n, x, extra) {
    var out = { role: o.role, nation: n.name, greed: o.greed, honesty: o.honesty, debt: o.debt, network: o.network, wealth: o.wealth,
      risk: x.risk, riskWeight: x.riskWeight, peerShare: x.peerShare, queue: x.queue, shortage: x.shortage, freePress: !!n.safeguards.freePress };
    for (var k in extra) out[k] = extra[k];
    return out;
  }

  // ---------------------------------------------------------------- the round, before the economy
  function* officialsPhase(W, n, p, ctx) {
    var L = ctx.lib, S = W.state, st = staff(W, L, p)[n.id];
    if (!st || !n.citizens.length) return;
    var E = n.econ, P = n.policies, med = Math.max(0.1, E.medianIncome), alloc = n.dials.allocation, rpy = W.config.roundsPerYear;
    var brain = p.brain || null;
    var x = { risk: coverage(n, p, W), riskWeight: p.risk_weight, peerShare: st.share, queue: L.clamp01(E.shortage * 2 + (alloc >= 0.3 ? 0.35 * alloc : 0) + 0.1), shortage: E.shortage };
    var plan = alloc >= 0.5;
    var fx = { sold: 0, bribes: 0, bribers: 0, misalloc: 0 }, weight = 0, active = 0, acts = [];
    var list = st.list, i, o, opt;
    st.list.forEach(function (q) { q.corrupt = false; q.act = 'none'; q.gains = 0; });

    // planner: once a year, under a plan
    var Yt = Math.max(0.5, E.Y);
    if (plan) {
      if (st.plan == null) st.plan = Yt * (1 + st.taut);
      if (S.round % rpy === 1) {
        var pl = list.filter(function (q) { return q.role === 'planner'; })[0];
        if (pl) {
          opt = yield L.officialAsk(W, withBrain(pl, brain), n, D('official_planner', 'Set next year\'s output targets for ' + n.name + '\'s factories.',
            [{ id: 'cautious', label: 'Targets close to what factories made' }, { id: 'ambitious', label: 'Targets well above what factories reported' }], 'cautious'),
            obsOf(pl, n, x, { pressure: n.gov.pressure, lastReported: L.r4(st.lastReported || Yt), published: L.r4(Yt) }));
          st.taut = opt === 'ambitious' ? p.tautness : p.tautness * 0.35;
          pl.act = opt;
        }
        // targets ratchet on what was REPORTED last year (or the published output the first time)
        // the ratchet: targets lean on what managers REPORTED last year, partly checked against measured output
        st.plan = (p.ratchet * (st.lastReported || Yt) + (1 - p.ratchet) * Yt) * (1 + st.taut);
      }
    } else st.plan = null;

    // clerks and managers
    var nMgr = list.filter(function (q) { return q.role === 'manager'; }).length, reported = 0, reports = [];
    for (i = 0; i < list.length; i++) {
      o = list[i];
      if (o.role === 'clerk') {
        active++;
        var copts = [{ id: 'serve_fairly', label: 'Serve people in turn' }, { id: 'take_bribes', label: 'Let people who pay jump the queue' }];
        if (E.shortage > 0.03 && o.network >= p.insider) copts.push({ id: 'sell_stock', label: 'Sell some stock privately' });
        opt = yield L.officialAsk(W, withBrain(o, brain), n, D('official_clerk', 'You hand out goods and permits in ' + n.name + '. The queue is ' + (x.queue > 0.5 ? 'long' : 'short') + '.', copts, 'serve_fairly'), obsOf(o, n, x, {}));
        o.act = opt;
        if (opt === 'take_bribes') { o.corrupt = true; weight += 1; var b = p.bribe_size * med * x.queue * (1 + o.greed); fx.bribes += b; fx.bribers++; o.gains = b; acts.push(o); }
        else if (opt === 'sell_stock') { o.corrupt = true; weight += 1; fx.sold += 1; o.gains = p.bribe_size * 2 * med; acts.push(o); }
      } else if (o.role === 'manager' && plan) {
        active++;
        var unit = Yt / nMgr * (0.85 + 0.3 * L.rng(W)), target = st.plan / nMgr, f = unit / Math.max(1e-6, target);
        var rep = unit;
        if (f < 1) {
          opt = yield L.officialAsk(W, withBrain(o, brain), n, D('official_manager', 'Your factory made ' + Math.round(f * 100) + '% of its target this round. What do you report?',
            [{ id: 'report_true', label: 'Report what was made' }, { id: 'report_target_met', label: 'Report the target as met' }], 'report_true'), obsOf(o, n, x, { fulfilment: L.r4(f) }));
          o.act = opt;
          if (opt === 'report_target_met') { rep = target * (1 + 0.02 * L.rng(W)); o.corrupt = true; weight += 0.6; o.gains = 0.3 * med; acts.push(o); }
        } else o.act = 'report_true';
        reported += rep;
        reports.push({ target: L.r4(target), made: L.r4(unit), reported: L.r4(rep) });
        fx.misalloc += Math.max(0, rep - unit) / Math.max(1e-6, st.plan);
      }
    }
    if (plan && reports.length) {
      st.lastReported = st.lastReported == null ? reported : 0.75 * st.lastReported + 0.25 * reported;
      st.reports = reports;
      reports.forEach(function (r) {
        st.stats.reports++;
        var fr = r.reported / r.target;
        if (fr >= 1 && fr <= 1.02) st.stats.nearTarget++;
        st.stats.gapSum += (r.reported - r.made) / r.target;
        if (r.reported > r.made) st.stats.inflated++;
      });
    } else st.reports = [];

    // inspectors check each corrupt act
    var inspectors = list.filter(function (q) { return q.role === 'inspector'; });
    var caught = [], cover = x.risk;
    for (i = 0; i < acts.length && inspectors.length; i++) {
      o = acts[i];
      if (L.rng(W) >= cover) continue;
      var ins = inspectors[Math.floor(L.rng(W) * inspectors.length) % inspectors.length];
      var canOffer = o.network >= p.insider;
      var iopts = [{ id: 'report', label: 'Report the ' + ROLE_WORD[o.role] }];
      if (canOffer) iopts.push({ id: 'look_away', label: 'Take a cut and look away' });
      if (iopts.length > 1) {
        opt = yield L.officialAsk(W, withBrain(ins, brain), n, D('official_inspector', 'You find that a ' + ROLE_WORD[o.role] + ' in ' + n.name + ' is breaking the rules. They offer you a cut.', iopts, 'report'),
          obsOf(ins, n, x, { offer: L.r4(o.gains / med), culpritRole: o.role }));
      } else opt = 'report';
      active++;
      if (opt === 'look_away') { ins.corrupt = true; ins.act = 'look_away'; weight += 1; ins.gains += 0.3 * o.gains; o.gains *= 0.7; st.stats.lookedAway++; }
      else { ins.act = 'report'; caught.push(o); }
    }
    inspectors.forEach(function (q) { if (q.act === 'none') active++; });

    // money: gains, debts, and the caught are fined and replaced
    list.forEach(function (q) {
      q.wealth = L.r4(q.wealth + q.gains);
      q.debt = L.r4(L.clamp01(q.debt * 0.97 + 0.02 * E.shortage + (Math.max(0, n.metrics.inflation) > 20 ? 0.01 : 0) - 0.1 * q.gains / med));
    });
    caught.forEach(function (q) {
      var idx = list.indexOf(q); if (idx < 0) return;
      st.stats.caught++; st.caughtYear++;
      var nw = makeOfficial(W, L, L.modState(W, ID), q.role, n);
      list[idx] = nw;
      L.emit(W, n, 'official_caught', 2, 'An inspector in ' + n.name + ' reports ' + q.name + ', a ' + ROLE_WORD[q.role] + ', for ' + ({ take_bribes: 'taking money to skip the queue', sell_stock: 'selling public stock privately', report_target_met: 'faking output figures' }[q.act] || 'breaking the rules') + '. ' + q.name + ' is fined and fired.', { role: q.role, act: q.act }, { cd: 4, first: 'official_caught' });
    });
    if (S.round % rpy === 0) st.caughtYear = 0;

    // effects that reach the economy this round
    if (fx.sold > 0) E.shortage = L.clamp(E.shortage + p.divert * fx.sold, 0, 0.85);
    if (fx.misalloc > 0) E.misallocation = L.clamp(E.misallocation + p.fraud_misallocation * fx.misalloc, 0, 0.5);
    st.fx = { sold: fx.sold, bribers: fx.bribers, bribes: L.r4(fx.bribes) };

    // the officials' corrupt share drives the officials' part of the corruption index
    var share = active ? weight / active : 0;
    st.share = L.r4(share);
    st.level = L.r4(0.7 * st.level + 0.3 * share);
    st.target = L.r4(p.floor + p.scale * st.level);
    st.stats.rounds++; st.stats.acts += weight;

    var bm = acts.filter(function (q) { return q.act === 'sell_stock' && caught.indexOf(q) < 0; });
    if (bm.length) L.emit(W, n, 'black_market', 2, bm[0].name + ', a clerk in ' + n.name + ', sells public stock out the back door. The shelves get emptier.', { clerks: bm.length }, { cd: 8, first: 'black_market' });
    var qb = acts.filter(function (q) { return q.act === 'take_bribes' && caught.indexOf(q) < 0; });
    if (qb.length >= 2) L.emit(W, n, 'queue_bribes', 1, 'In ' + n.name + ', ' + qb.length + ' clerks let people who pay jump the queue.', { clerks: qb.length }, { cd: 8 });
    var fk = acts.filter(function (q) { return q.act === 'report_target_met' && caught.indexOf(q) < 0; });
    if (fk.length) L.emit(W, n, 'plan_fraud', 2, fk[0].name + ', a factory manager in ' + n.name + ', reports the target as met. The factory made less.', { managers: fk.length }, { cd: 8, first: 'plan_fraud' });
    var la = list.filter(function (q) { return q.act === 'look_away'; });
    if (la.length) L.emit(W, n, 'inspector_bribed', 2, la[0].name + ', an inspector in ' + n.name + ', takes a cut and looks away.', {}, { cd: 8, first: 'inspector_bribed' });
  }
  function withBrain(o, brain) { if (brain && !o.brain) o.brain = brain; return o; }

  var def = {
    id: ID, version: '1.0.0', name: 'Officials as people',
    about: 'Clerks, factory managers, inspectors and planners are people with their own greed, honesty, debts and contacts. Corruption comes from what they choose.',
    params: {
      clerks: { default: 3, min: 0, max: 10, integer: true, about: 'Clerks who hand out goods and permits.' },
      managers: { default: 2, min: 0, max: 10, integer: true, about: 'Factory managers (they report output only under a plan).' },
      inspectors: { default: 2, min: 0, max: 10, integer: true, about: 'Inspectors who check the others.' },
      planners: { default: 1, min: 0, max: 3, integer: true, about: 'Planners who set factory targets once a year.' },
      ratchet: { default: 0.3, min: 0, max: 0.9, about: 'Weight of last year\'s reported output (vs measured output) in next year\'s targets.' },
      tautness: { default: 0.2, min: 0, max: 1, about: 'How far above reported output an ambitious plan sets targets.' },
      insider: { default: 0.3, min: 0, max: 1, about: 'Network an official needs to sell stock or to offer an inspector a cut.' },
      base_cover: { default: 0.05, min: 0, max: 1, about: 'Chance an inspector finds one corrupt act with no audits.' },
      audit_cover: { default: 0.75, min: 0, max: 2, about: 'Extra chance per unit of audit rate.' },
      risk_weight: { default: 1.0, min: 0, max: 5, about: 'How much officials weigh the chance of being found.' },
      bribe_size: { default: 0.15, min: 0, max: 2, about: 'Queue bribes per clerk, in median incomes, at a full queue.' },
      fraud_misallocation: { default: 0.1, min: 0, max: 1, about: 'Misallocation this round per unit of output over-reported (as a share of the plan).' },
      divert_cons: { default: 0.012, min: 0, max: 0.1, about: 'Share of the poorer half\'s goods each private sale moves to the richest fifth (queue bribes: 40% of it).' },
      divert: { default: 0.015, min: 0, max: 0.2, about: 'Shortage added by each clerk selling stock privately.' },
      floor: { default: 0.03, min: 0, max: 0.5, about: 'Officials\' corruption with nobody corrupt.' },
      scale: { default: 0.5, min: 0, max: 2, about: 'Officials\' corruption with everybody corrupt, above the floor.' },
      brain: { default: '', about: 'Brain for every official (empty: rules_official). An LLM brain can sit here.' }
    },
    phases: [{ at: 'before:economy', name: 'officials', each: 'nation', run: officialsPhase }],
    hooks: {
      init: function (W, n0, p, L) { staff(W, L, p); },
      // queue bribes and black-market sales move goods from poorer homes to the payers
      consumption: function (W, n, p, L) {
        var st = L.modState(W, ID)[n.id]; if (!st || !st.fx) return;
        var cs = n.citizens, N = cs.length; if (N < 4) return;
        var take = Math.min(0.08, p.divert_cons * st.fx.sold + 0.4 * p.divert_cons * st.fx.bribers);   // share of poorer homes' goods
        if (take <= 0) return;
        var order = cs.map(function (c, i) { return i; }).sort(function (a, b) { return (cs[a].wealth - cs[b].wealth) || (a - b); });
        var half = Math.floor(N / 2), moved = 0, i;
        for (i = 0; i < half; i++) { var c = cs[order[i]], d = c.cons * take; c.cons -= d; moved += d; }
        var top = order.slice(N - Math.max(1, Math.floor(N / 5)));
        for (i = 0; i < top.length; i++) cs[top[i]].cons += moved * 0.6 / top.length;   // 40% is lost on the way
        for (i = 0; i < top.length; i++) cs[top[i]].wealth = Math.max(0, cs[top[i]].wealth - st.fx.bribes / top.length);
      },
      finalizeNation: function (W, n, p, L) { if (n.alive) staff(W, L, p); },
      briefing: function (W, n, p, L) {
        var st = L.modState(W, ID)[n.id]; if (!st) return '';
        return 'Inspectors caught ' + st.caughtYear + ' official' + (st.caughtYear === 1 ? '' : 's') + ' breaking the rules so far this year.';
      }
    },
    events: {
      // actors: the official is drawn as a 'citizen' (packs have no official sprite yet)
      official_caught: { family: 'justice', tag: 'OFFICIAL CAUGHT', actors: ['inspector', 'citizen'], place: 'hall', mood: 'good', weight: 2 },
      black_market: { family: 'money', tag: 'BLACK MARKET', actors: ['citizen', 'citizens'], place: 'market', mood: 'bad', weight: 2 },
      queue_bribes: { family: 'money', tag: 'PAY TO SKIP', actors: ['citizen', 'citizens'], place: 'hall', mood: 'bad', weight: 1 },
      plan_fraud: { family: 'lies', tag: 'FAKE OUTPUT', actors: ['citizen'], place: 'factory', mood: 'bad', weight: 2 },
      inspector_bribed: { family: 'money', tag: 'LOOKS AWAY', actors: ['inspector', 'citizen'], place: 'hall', mood: 'bad', weight: 2 }
    }
  };
  A.registerMod(def);
  def.rule = ruleOfficial;
  def.coverage = coverage;
  def.hirePool = hirePool;
  return def;
});
