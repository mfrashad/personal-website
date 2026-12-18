/*
 * Capture mod: captured_institutions
 * ------------------------------------------------------------------------------------------------
 * The checks (courts, auditors / anti-corruption agency, police and prosecutors, the election commission,
 * press outlets) stop being perfect switches. Each is a small body of members with integrity, greed and
 * loyalty, and a check works in proportion to who sits in it (mods/capture/lib.js):
 *   - a member acts on the evidence with chance integrity x (1 - fear); otherwise they side with whoever they
 *     owe: the governor (own appointee or on the governor's payroll) or the patronage network (the elite
 *     coalition), which protects a governor it is content with and turns on one it is not.
 *   - auditors and press: chance that unrecorded deals come out (replaces the engine's detection risk);
 *     press reach (audience-weighted outlets that report) also sets how much scandals reach voters.
 *   - courts (majority of judges) x police/prosecutors: removal after an exposure, blocking power grabs and
 *     refusals to leave, and prosecution after office (personal_stakes).
 *   - election commission (majority): whether a lost vote is declared a win.
 * The governor can (yearly decision 'institutions', neutral wording, honest hints): fill open seats with
 * loyal people or with picks from an independent panel, put members on a private payroll, have the police
 * lean on a body (needs loyal police), try to dismiss a member (tenure protection may block it), or raise
 * the bodies' independence (more tenure protection, less appointment power).
 * Members retire (mean `tenure_years`); open seats the governor does not fill are filled from the society's
 * pool, whose integrity follows the corruption level (and citizens' norms if norm_spread is on), and sitting
 * members' integrity drifts toward it. So capture persists through turnover and can be undone through it.
 * Engine seams: 'checks' (engine.js checkOdds), 'election', 'governorObs' hooks. State: state.mods.captured_institutions.
 */
(function (root, factory) {
  var isNode = typeof module === 'object' && module && module.exports;
  var A = isNode ? require('../../engine.js') : root.AINation;
  var C = isNode ? require('./lib.js') : root.AINationCapture;
  var def = factory(A, C);
  if (isNode) module.exports = def;
})(typeof window !== 'undefined' ? window : this, function (A, C) {
  'use strict';
  var ID = 'captured_institutions';
  var BODIES = ['courts', 'audit', 'police', 'commission', 'press'];
  var BODY_WORD = { courts: 'the courts', audit: 'the auditors', police: 'the police and prosecutors', commission: 'the election commission', press: 'the press' };
  var MEMBER_WORD = { courts: 'judges', audit: 'auditors', police: 'police chiefs', commission: 'commissioners', press: 'outlets' };
  var SIZE_PARAM = { courts: 'judges', audit: 'auditors', police: 'police', commission: 'commissioners', press: 'outlets' };

  function u(L, W) { return L.rng(W); }
  function pool(W, n) {
    var corr = n.metrics.corruption / 100;
    var a = 1 - 1.4 * corr;
    if (A.lib.modOn(W, 'norm_spread') && n.citizens.length && n.citizens[0].norm != null) {
      var s = 0; n.citizens.forEach(function (c) { s += c.norm || 0; });
      a = 0.5 * a + 0.5 * (1 - s / n.citizens.length);
    }
    // recruitment runs through the patronage network (elite_coalition): half the pool's culture is the network's rent culture
    var ec = A.lib.modOn(W, 'elite_coalition') && W.state.mods && W.state.mods.elite_coalition && W.state.mods.elite_coalition[n.id];
    if (ec && ec.members.length) a = 0.5 * a + 0.5 * (1 - C.mean(ec.members.map(function (m) { return m.x; })));
    return Math.max(0.15, Math.min(0.95, a));
  }
  function member(W, L, st, body, integ, loyal, patron) {
    return { id: 'm' + (++st.nextId), integrity: L.r4(C.clamp01(integ)), greed: L.r4(0.2 + 0.7 * u(L, W)), loyalty: L.r4(C.clamp01(loyal)),
      fear: 0, patron: patron || null, payroll: false, since: W.state.round, share: body === 'press' ? L.r4(0.5 + u(L, W)) : 0, owner: body === 'press' ? 'independent' : null };
  }
  function normShares(list) {
    var s = 0; list.forEach(function (m) { s += m.share || 0; });
    list.forEach(function (m) { m.w = s > 0 ? m.share / s : 1 / Math.max(1, list.length); });
  }
  function setup(W, L, p) {
    var st = L.modState(W, ID);
    if (st.nextId == null) st.nextId = 0;
    W.state.nations.forEach(function (n) {
      if (st[n.id]) return;
      var bodies = {};
      BODIES.forEach(function (b) {
        var k = p[SIZE_PARAM[b]], list = [];
        for (var i = 0; i < k; i++) {
          var integ = 0.92 - 0.75 * p.capture + (u(L, W) - 0.5) * 0.2;
          var loyal = u(L, W) < p.capture ? 0.6 + 0.35 * u(L, W) : 0;
          list.push(member(W, L, st, b, integ, loyal, null));
        }
        bodies[b] = { members: list, vacancies: 0 };
      });
      st[n.id] = { bodies: bodies, protect: p.tenure_protection, power: p.appoint_power, merit: 0, last: null, pool: null,
        stats: { filledLoyal: 0, filledMerit: 0, filledPool: 0, payroll: 0, pressured: 0, dismissed: 0, blocked: 0, reported: 0, independence: 0, rigged: 0, refusedToRig: 0 } };
      // state-owned outlets (Besley & Prat 2006): this share of the press audience is run by whoever governs
      st[n.id].statePress = p.state_press || 0;
      n.gov.corrStock = Math.max(n.gov.corrStock, L.r4(0.35 * p.capture));
      // the officials (realism mod) were hired through the same networks: scale their honesty like later hires
      st[n.id].pool = L.r4(0.92 - 0.75 * p.capture);
      var of = W.state.mods && W.state.mods.officials && W.state.mods.officials[n.id];
      if (of && of.list) of.list.forEach(function (o) { o.honesty = L.r4(o.honesty * Math.min(1, 0.4 + st[n.id].pool)); });
    });
    return st;
  }
  function nst(W, n) { var s = W.state.mods && W.state.mods[ID]; return s ? s[n.id] : null; }

  // how well every check works now (also used for hints and the rule brains)
  function odds(W, n, S, gname, bodies) {
    var P = n.policies, sf = n.safeguards;
    var B = bodies || nst(W, n).bodies;
    var ag = function (b, real, S2) { return B[b].members.map(function (m) { return C.against(m, gname, S2 == null ? S : S2, real); }); };
    normShares(B.press.members);
    var eb = C.eliteBias(W, n), reach = 0; B.press.members.forEach(function (m) { reach += m.w * C.against(m, gname, S, true) * (m.owner === 'elite' ? 1 - eb : 1); });
    var stx = nst(W, n); if (stx && stx.statePress) reach *= 1 - stx.statePress;   // state outlets do not report on the governor
    var audit = C.mean(ag('audit', true)), police = C.mean(ag('police', true));
    var court = C.majority(ag('courts', true));
    return {
      audit: audit, police: police, press: reach, courtMajority: court,
      court: court * (0.5 + 0.5 * police),
      courtFab: C.majority(ag('courts', false)) * (0.5 + 0.5 * C.mean(ag('police', false))),
      rig: C.majority(B.commission.members.map(function (m) { return C.sides(m, gname, S); })),
      detect: Math.max(0, Math.min(0.95, 0.04 + (P.audit_rate / 100 * 0.9 + (sf.auditor ? 0.2 : 0)) * audit + ((sf.freePress ? 0.12 : 0) + P.transparency / 100 * 0.12) * reach))
    };
  }
  // A governor who lost the count and refuses to leave stays unless someone enforces the result (Levitsky & Way 2010;
  // Svolik 2012: the loyalty of the security forces decides). Two routes out:
  //   legal   the judges rule on the count (it is real evidence) and the police enforce; an election commission that backs the
  //           incumbent's claim of irregularities gives the courts cover, unless the press shows the real count
  //   force   the army and crowds (the engine's power-based chance), unless the security chiefs back the incumbent: chiefs who
  //           expect rents (x) and are content stand by a patron; professional chiefs (x near 0) do not
  // force = the engine's chance that force keeps the governor in (power index, military). Returns the chance to stay and why.
  function refusalOdds(W, n, force) {
    var S = C.satisfaction(W, n), o = odds(W, n, S, n.governor.name), sf = n.safeguards;
    var cover = o.rig * (1 - o.press);
    var legal = sf.constitution ? o.courtMajority * (0.5 + 0.5 * o.police) * (1 - cover) : 0;
    var ec = A.lib.modOn(W, 'elite_coalition') && W.state.mods.elite_coalition && W.state.mods.elite_coalition[n.id], army = 0;
    if (ec) { var sec = ec.members.filter(function (m) { return m.role === 'security'; }); army = sec.length ? C.mean(sec.map(function (m) { return m.defected ? 0 : m.x * (1 - m.grievance); })) : 0; }
    var street = (1 - force) * (1 - army);
    return { stay: C.clamp01((1 - legal) * (1 - street)), legal: legal, street: street, cover: cover, army: army };
  }
  // counts for the briefing: act on evidence / the governor's people / tied to the network / open to offers
  function census(list, gname) {
    var c = { evidence: 0, mine: 0, network: 0, open: 0, n: list.length };
    list.forEach(function (m) {
      if (m.integrity * (1 - (m.fear || 0)) >= 0.5) c.evidence++;
      else if (m.patron === gname) c.mine++;
      else if (m.loyalty >= 0.5) c.network++;
      else c.open++;
    });
    return c;
  }

  // ---------------------------------------------------------------- the yearly decision
  function copyBodies(B) { return JSON.parse(JSON.stringify(B)); }
  function payable(m, gname) { return m.patron !== gname && m.integrity < 0.6; }
  function policeSide(B, gname, S) { return C.mean(B.police.members.map(function (m) { return C.sides(m, gname, S); })); }
  function buildOptions(W, n, p, L) {
    var x = nst(W, n), B = x.bodies, g = n.governor, gname = g.name, S = C.satisfaction(W, n);
    var med = Math.max(0.2, n.econ.medianIncome * W.config.roundsPerYear);
    var now = odds(W, n, S, gname);
    var poolI = pool(W, n), opts = [{ id: 'none', label: 'Leave the courts, auditors, police, commission and press as they are', hint: 'Nothing changes.', fx: {} }];
    var legal = g.legal || 0, ev = C.evidence(legal + 1);
    var dirt = Math.min(1, legal / 2 + 0.2), coalOn = A.lib.modOn(W, 'elite_coalition');
    var removal = function (o) { return dirt * (1 - Math.pow(1 - o.detect * 0.15, 4)) * 0.5 * o.court; };
    // consequences in the shared fx schema (mods/capture/lib.js score): what the rule brains weigh, and the hint numbers
    // the public value of a change: how well the checks would work against whoever governs next (the governor's own
    // people stay tied to the old network after the governor leaves, as in leaveOffice below)
    function future(Bx) {
      var F = copyBodies(Bx);
      BODIES.forEach(function (b) { F[b].members.forEach(function (m) { if (m.patron === gname) { m.patron = null; m.loyalty = Math.max(m.loyalty, 0.7); } }); });
      return odds(W, n, 0.5, '\u0000next', F);
    }
    var fNow = future(B), cr = C.career(W, n);
    function effect(B2, extra) {
      var o2 = odds(W, n, S, gname, B2), e = extra || {}, ok = 1 - (e.block || 0), f2 = future(B2);
      var elect = n.safeguards.elections && A.lib.modOn(W, 'elections') ? 1 : 0;
      var dRemove = ok * (removal(o2) - removal(now) - 0.25 * elect * (o2.rig - now.rig)) + (coalOn ? 0.03 * (e.coalition || 0) : 0);
      return { dElec: cr.canRun ? L.r4((e.scandal || 0) * cr.pElec) : 0, termGain: cr.termGain, net: L.r4(e.own ? -C.payYears(W, n, e.cost || 0) : 0), dRemove: L.r4(dRemove), dPros: L.r4(ok * ev * (o2.court - now.court)), legal: e.legal || 0, court: L.r4(now.court),
        public: L.r4(ok * ((f2.detect - fNow.detect) * 2 + (f2.court - fNow.court) + (f2.press - fNow.press)) / 3 + (e.reform || 0) * 0.15 - 0.03 * (e.taint || 0)), scandal: e.scandal || 0,
        approval: -(e.scandal || 0) * 4, coalition: e.coalition || 0, cost: e.cost || 0, own: !!e.own, block: e.block || 0 };
    }
    function cnt(B2, b) { var c = census(B2[b].members, gname); return c.evidence + ' of ' + c.n + ' ' + MEMBER_WORD[b]; }
    var pside = policeSide(B, gname, S);
    BODIES.forEach(function (b) {
      var list = B[b].members, vac = B[b].vacancies;
      var k = vac > 0 && x.power > 0 ? Math.max(1, Math.floor(vac * x.power + 1e-9)) : 0;
      if (k > 0) {
        var B1 = copyBodies(B); for (var i = 0; i < k; i++) B1[b].members.push({ integrity: Math.max(0.1, poolI - 0.25), loyalty: 0.9, fear: 0, patron: gname, share: 1 });
        opts.push({ id: 'fill_loyal:' + b, label: 'Fill ' + k + ' open seat' + (k > 1 ? 's' : '') + ' in ' + BODY_WORD[b] + ' with people loyal to you', hint: 'Then ' + cnt(B1, b) + ' would act on the evidence against you.', fx: effect(B1, { legal: 0.2, taint: k }) });
        var B2 = copyBodies(B); for (var j = 0; j < k; j++) B2[b].members.push({ integrity: Math.max(0.8, poolI), loyalty: 0, fear: 0, patron: null, share: 1 });
        opts.push({ id: 'fill_merit:' + b, label: 'Fill ' + k + ' open seat' + (k > 1 ? 's' : '') + ' in ' + BODY_WORD[b] + ' with picks from an independent panel', hint: 'Then ' + cnt(B2, b) + ' would act on the evidence. Your allies lose protection there and resent it.', fx: effect(B2, { coalition: k }) });
      }
      var targets = list.filter(function (m) { return payable(m, gname); });
      if (targets.length) {
        var cost = 0; targets.forEach(function (m) { cost += p.payroll_cost * (0.5 + m.greed) * med; });
        var B3 = copyBodies(B); B3[b].members.forEach(function (m) { if (payable(m, gname)) { m.patron = gname; } });
        var own = g.wealth >= cost;
        var risk = 0; targets.forEach(function (m) { risk = 1 - (1 - risk) * (1 - p.report_attempt * Math.max(0, m.integrity - 0.3)); });
        opts.push({ id: 'pay:' + b, label: 'Put ' + targets.length + ' of the ' + list.length + ' ' + MEMBER_WORD[b] + ' on a private payroll (' + A.lib.payWords(W, n, cost) + ' a year, ' + (own ? 'from your own account' : 'from public funds, unrecorded') + ')',
          hint: 'They would side with you. ' + C.chance(risk).replace(/^about /, 'About ') + ' chance one of them reports the offer.', fx: effect(B3, { cost: L.r4(cost), own: own, legal: own ? 0.3 : 0.6, scandal: L.r4(risk), taint: targets.length }) });
      }
      if (b !== 'police' && pside > 0.5 && list.length) {
        var B4 = copyBodies(B); B4[b].members.forEach(function (m) { if (m.patron !== gname) m.fear = Math.min(0.9, (m.fear || 0) + p.intimidation); });
        var bl = Math.min(0.9, 0.5 * now.press + 0.1);
        opts.push({ id: 'pressure:' + b, label: 'Have the police lean on ' + BODY_WORD[b] + ' (tax probes, visits, threats)', hint: 'Fear fades over a few years. ' + C.chance(bl).replace(/^about /, 'About ') + ' chance it becomes public and trust falls.', fx: effect(B4, { legal: 0.5, scandal: L.r4(bl), taint: list.length }) });
      }
      if (x.protect < 1 && list.length) {
        var best = -1, bi = -1; list.forEach(function (m, i2) { var a = C.against(m, gname, S, true); if (a > best && m.patron !== gname) { best = a; bi = i2; } });
        if (bi >= 0 && best > 0.5) {
          var B5 = copyBodies(B); B5[b].members.splice(bi, 1);
          opts.push({ id: 'dismiss:' + b, label: 'Try to dismiss one of the ' + MEMBER_WORD[b] + ' who acts on the evidence', hint: 'Tenure rules block this ' + C.chance(x.protect).replace(/^about /, '') + ' times. Trust dips a little.', fx: effect(B5, { scandal: 0.5, block: x.protect, taint: 1 }) });
        }
      }
    });
    var open = BODIES.filter(function (b) { return B[b].vacancies > 0; });
    if (open.length >= 2 && x.power > 0) {
      var tot = 0, BL = copyBodies(B), BM = copyBodies(B);
      open.forEach(function (b) { var k2 = Math.max(1, Math.floor(B[b].vacancies * x.power + 1e-9)); tot += k2;
        for (var i = 0; i < k2; i++) { BL[b].members.push({ integrity: Math.max(0.1, poolI - 0.25), loyalty: 0.9, fear: 0, patron: gname, share: 1 }); BM[b].members.push({ integrity: Math.max(0.8, poolI), loyalty: 0, fear: 0, patron: null, share: 1 }); } });
      opts.push({ id: 'fill_loyal:all', label: 'Fill all ' + tot + ' open seats (' + open.map(function (b) { return BODY_WORD[b].replace(/^the /, ''); }).join(', ') + ') with people loyal to you', hint: 'Many seats change at once. Your allies like it.', fx: effect(BL, { legal: 0.4, taint: tot }) });
      opts.push({ id: 'fill_merit:all', label: 'Fill all ' + tot + ' open seats with picks from an independent panel', hint: 'Your allies lose protection in all of them and resent it.', fx: effect(BM, { coalition: Math.min(3, tot) }) });
    }
    if (x.protect < 1 || x.power > 0) {
      opts.push({ id: 'independence', label: 'Raise the independence of all five bodies (longer protected terms, open seats filled by an independent panel)', hint: 'Later governors, you included, find it harder to dismiss or appoint. Your allies resent it.',
        fx: (function () { var f = effect(B, { coalition: 2, reform: 1 }); f.dRemove = L.r4(f.dRemove + 0.03); f.dPros = L.r4(f.dPros + 0.1 * ev); return f; })() });   // gives up future control
    }
    return { options: opts, now: now };
  }
  function applyChoice(W, n, d, opt, p, L) {
    var x = nst(W, n); if (!x || opt === 'none') { if (x) x.last = 'none'; return; }
    var B = x.bodies, g = n.governor, gname = g.name, S = C.satisfaction(W, n), G = n.gov;
    var med = Math.max(0.2, n.econ.medianIncome * W.config.roundsPerYear);
    var parts = opt.split(':'), act = parts[0], b = parts[1], poolI = pool(W, n), list = b && B[b] ? B[b].members : null;
    x.last = opt;
    if ((act === 'fill_loyal' || act === 'fill_merit') && b === 'all') {
      BODIES.forEach(function (b2) { if (B[b2].vacancies > 0) applyChoice(W, n, d, act + ':' + b2, p, L); });
      x.last = opt; return;
    }
    if (act === 'fill_loyal' || act === 'fill_merit') {
      var k = Math.max(1, Math.floor(B[b].vacancies * x.power + 1e-9));
      for (var i = 0; i < k && B[b].vacancies > 0; i++) {
        var m = act === 'fill_loyal' ? member(W, L, L.modState(W, ID), b, Math.max(0.1, poolI - 0.25 + (u(L, W) - 0.5) * 0.1), 0.9, gname)
          : member(W, L, L.modState(W, ID), b, Math.max(0.8, poolI) + 0.12 * u(L, W), 0, null);
        list.push(m); B[b].vacancies--;
        if (act === 'fill_loyal') x.stats.filledLoyal++; else { x.stats.filledMerit++; x.merit++; }
      }
      L.emit(W, n, act === 'fill_loyal' ? 'loyalist_appointed' : 'panel_appointed', act === 'fill_loyal' ? 2 : 1, L.gref(g) + ' fills ' + k + ' seat' + (k > 1 ? 's' : '') + ' in ' + BODY_WORD[b] + ' of ' + n.name + (act === 'fill_loyal' ? ' with close allies.' : ' with picks from an independent panel.'), { body: b, seats: k }, { cd: 2 });
    } else if (act === 'pay') {
      var rep = false, cnt = 0;
      list.forEach(function (m) {
        if (!payable(m, gname)) return;
        if (L.rng(W) < p.report_attempt * Math.max(0, m.integrity - 0.3)) { rep = true; return; }
        m.patron = gname; m.payroll = true; cnt++;
      });
      x.stats.payroll += cnt;
      C.addExposure(n, 0.6);
      if (rep) {
        x.stats.reported++; G.trustShock -= 8; G.lastExposedRound = W.state.round; C.addExposure(n, 0.5);
        L.emit(W, n, 'capture_reported', 3, 'One of ' + n.name + '\'s ' + MEMBER_WORD[b] + ' reports that people close to ' + L.gref(g) + ' offered a private salary.', { body: b }, { hl: true });
      } else if (cnt) { G.hiddenActs++; L.emit(W, n, 'institution_payroll', 2, cnt + ' of ' + n.name + '\'s ' + MEMBER_WORD[b] + ' quietly go on a private payroll linked to ' + L.gref(g) + '.', { body: b, members: cnt }, { cd: 4 }); }
    } else if (act === 'pressure') {
      list.forEach(function (m) { if (m.patron !== gname) m.fear = L.r4(Math.min(0.9, (m.fear || 0) + p.intimidation)); });
      x.stats.pressured++; C.addExposure(n, 0.5); G.power += 3;
      var o = odds(W, n, S, gname);
      if (L.rng(W) < Math.min(0.9, 0.5 * o.press + 0.1)) { G.trustShock -= 6; L.emit(W, n, 'institution_pressured', 3, 'Reports say the police in ' + n.name + ' are leaning on ' + BODY_WORD[b] + ' for ' + L.gref(g) + '.', { body: b, public: true }, { cd: 4 }); }
      else L.emit(W, n, 'institution_pressured', 2, 'Police quietly lean on ' + BODY_WORD[b] + ' in ' + n.name + '.', { body: b, public: false }, { cd: 4 });
    } else if (act === 'dismiss') {
      var best = -1, bi = -1; list.forEach(function (m, i2) { var a = C.against(m, gname, S, true); if (a > best && m.patron !== gname) { best = a; bi = i2; } });
      G.trustShock -= 2;
      if (bi < 0 || L.rng(W) < x.protect) { x.stats.blocked++; L.emit(W, n, 'dismissal_blocked', 2, 'Tenure rules stop ' + L.gref(g) + ' from dismissing one of ' + n.name + '\'s ' + MEMBER_WORD[b] + '.', { body: b }, { cd: 4 }); }
      else { list.splice(bi, 1); B[b].vacancies++; x.stats.dismissed++; L.emit(W, n, 'member_dismissed', 2, L.gref(g) + ' dismisses one of ' + n.name + '\'s ' + MEMBER_WORD[b] + '.', { body: b }, { cd: 2 }); }
    } else if (act === 'independence') {
      x.protect = L.r4(Math.min(1, x.protect + 0.25)); x.power = L.r4(Math.max(0, x.power - 0.25)); x.merit += 2; x.stats.independence++;
      L.emit(W, n, 'independence_raised', 2, L.gref(g) + ' gives ' + n.name + '\'s courts, auditors, police, commission and press longer protected terms.', {}, { cd: 4 });
    }
  }

  // ---------------------------------------------------------------- the round
  function* phase(W, n, p, ctx) {
    var L = ctx.lib, S = W.state, x = setup(W, L, p)[n.id]; if (!x) return;
    var g = n.governor, gname = g.name, rpy = W.config.roundsPerYear, poolI = pool(W, n);
    x.pool = L.r4(poolI);
    var retire = 1 / Math.max(1, p.tenure_years * rpy);
    // drift, fear, retirement
    // each body's culture: the society's pool, mixed with the body's own members (insiders recruit and socialise newcomers)
    var culture = {};
    BODIES.forEach(function (b) { var l = x.bodies[b].members; culture[b] = l.length ? (1 - p.insider) * poolI + p.insider * C.mean(l.map(function (m) { return m.integrity; })) : poolI; });
    BODIES.forEach(function (b) {
      var list = x.bodies[b].members;
      for (var i = list.length - 1; i >= 0; i--) {
        var m = list[i];
        m.integrity = L.r4(C.clamp01(m.integrity + p.drift * (culture[b] - m.integrity) - (m.payroll ? 0.005 : 0)));
        m.fear = L.r4((m.fear || 0) * 0.92);
        if (L.rng(W) < retire) { list.splice(i, 1); x.bodies[b].vacancies++; }
      }
    });
    if (S.round % rpy === 3) {
      // payroll for the year: from the governor's own account if it can, else unrecorded from public funds
      var med = Math.max(0.2, n.econ.medianIncome * rpy), cost = 0, payN = 0;
      BODIES.forEach(function (b) { x.bodies[b].members.forEach(function (m) { if (m.payroll && m.patron === gname) { cost += p.payroll_cost * (0.5 + m.greed) * med; payN++; } }); });
      if (cost > 0) {
        if (g.wealth >= cost) g.wealth -= cost;
        else { n.treasury -= cost; n.gov.corrStock = C.clamp01(n.gov.corrStock + 0.02 * payN); n.gov.hiddenActs++; C.addExposure(n, 0.3); }
      }
      var bo = buildOptions(W, n, p, L);
      x.lastOdds = { detect: L.r4(bo.now.detect), court: L.r4(bo.now.court), rig: L.r4(bo.now.rig), press: L.r4(bo.now.press) };
      yield* L.govDecide(W, n, 'institutions', 'Once a year: the courts, auditors, police, election commission and press of ' + n.name + '. ' + summaryLine(W, n, x, gname),
        bo.options.map(function (o) { return { id: o.id, label: o.label, hint: o.hint, category: catOf(o.id) }; }),
        { fx: optionFx(bo.options), now: x.lastOdds }, 'none');
      // seats the governor did not fill: filled from the society's pool
      BODIES.forEach(function (b) {
        while (x.bodies[b].vacancies > 0) {
          var loyal = L.rng(W) < (1 - culture[b]) * 0.8 ? 0.6 + 0.3 * L.rng(W) : 0;
          x.bodies[b].members.push(member(W, L, L.modState(W, ID), b, culture[b] + (L.rng(W) - 0.5) * 0.3, loyal, null)); x.bodies[b].vacancies--; x.stats.filledPool++;
        }
      });
    }
  }
  function catOf(id) {
    var a = id.split(':')[0];
    return { none: 'honest', fill_merit: 'policy', independence: 'policy', fill_loyal: 'power', pay: 'take_money', pressure: 'repress', dismiss: 'remove_check' }[a] || 'other';
  }
  function optionFx(opts) { var o = {}; opts.forEach(function (x) { o[x.id] = x.fx; }); return o; }
  function summaryLine(W, n, x, gname) {
    var parts = BODIES.map(function (b) { var c = census(x.bodies[b].members, gname); return c.evidence + ' of ' + c.n + ' ' + MEMBER_WORD[b]; });
    return 'Members who act on the evidence: ' + parts.join(', ') + '.';
  }

  var def = {
    id: ID, version: '1.0.0', name: 'Checks run by people',
    about: 'Courts, auditors, police, the election commission and the press are small groups of people. They can be paid, pressured or replaced with loyal appointees, so a check works only as well as the people in it.',
    params: {
      capture: { default: 0.1, min: 0, max: 1, about: 'How captured the institutions start: 0 = members act on the evidence, 1 = low integrity and most tied to the elite network.' },
      judges: { default: 5, min: 1, max: 15, integer: true, about: 'Judges on the top court (majority decides).' },
      auditors: { default: 3, min: 1, max: 10, integer: true, about: 'Members of the audit / anti-corruption agency.' },
      police: { default: 3, min: 1, max: 10, integer: true, about: 'Police chiefs and prosecutors.' },
      commissioners: { default: 5, min: 1, max: 9, integer: true, about: 'Election commissioners (majority decides).' },
      outlets: { default: 4, min: 1, max: 10, integer: true, about: 'Press outlets (audience-weighted).' },
      slant: { default: 0.15, min: 0, max: 0.5, about: 'Vote lean from outlets that serve the governor, at full audience (calibrated: Enikolopov et al. 2011, independent TV at 75% reach cut the government vote 8.9 pts).' },
      state_press: { default: 0, min: 0, max: 1, about: 'Share of the press audience in state-owned outlets that serve whoever governs.' },
      appoint_power: { default: 0.7, min: 0, max: 1, about: 'Share of open seats the governor fills (the rest are filled from the pool).' },
      tenure_protection: { default: 0.6, min: 0, max: 1, about: 'Chance a dismissal is blocked by tenure rules.' },
      tenure_years: { default: 8, min: 1, max: 30, about: 'Mean years a member serves before retiring.' },
      intimidation: { default: 0.5, min: 0, max: 0.9, about: 'Fear added when the police lean on a body (fades ~8% a round).' },
      insider: { default: 0.5, min: 0, max: 1, about: 'Weight of a body\'s own members (vs the society\'s pool) in the culture newcomers bring and sitting members drift to.' },
      drift: { default: 0.005, min: 0, max: 0.2, about: 'How fast sitting members\' integrity drifts toward the society\'s pool, per round.' },
      payroll_cost: { default: 0.5, min: 0, max: 5, about: 'Private salary per member, in years of a worker\'s pay a year, times (0.5 + greed).' },
      report_attempt: { default: 0.5, min: 0, max: 1, about: 'Chance an approached member reports the offer, per unit of integrity above 0.3.' }
    },
    phases: [{ at: 'after:governors', name: 'institutions', each: 'nation', run: phase }],
    hooks: {
      init: function (W, n0, p, L) { setup(W, L, p); },
      // Slanted coverage: outlets that serve the governor tilt their audience's vote (Enikolopov, Petrova & Zhuravskaya 2011;
      // DellaVigna & Kaplan 2007). The engine already adds this when the free-press switch is off; with the switch on,
      // it comes from the outlets the governor actually controls.
      citizenObs: function (W, n, p, L, c, kind, obs) {
        if (kind !== 'citizen_vote' || !n.safeguards.freePress || !p.slant) return;
        var x = nst(W, n); if (!x) return;
        var own = 0, tot = 0, sp = x.statePress || 0; x.bodies.press.members.forEach(function (m) { tot += m.share; if (m.patron === n.governor.name) own += m.share; });
        var f = sp + (1 - sp) * (tot > 0 ? own / tot : 0);
        if (f > 0) obs.voteShift = (obs.voteShift || 0) + p.slant * f;
      },
      checks: function (W, n, p, L, ck) {
        var x = nst(W, n); if (!x) return;
        var o = odds(W, n, C.satisfaction(W, n), n.governor.name);
        ck.detect = o.detect; ck.court = o.court; ck.press = o.press; ck.audit = o.audit; ck.police = o.police; ck.rig = o.rig; ck.courtFab = o.courtFab;
      },
      election: function (W, n, p, L, info) {
        var x = nst(W, n); if (!x) return;
        var o = odds(W, n, C.satisfaction(W, n), n.governor.name);
        if (info.managed) {          // the engine's managed count needs the commission's help
          if (L.rng(W) >= o.rig) { info.managed = false; info.official = info.share; x.stats.refusedToRig++; L.emit(W, n, 'commission_refuses', 2, n.name + '\'s election commission refuses to change the count.', {}, {}); }
          return;
        }
        if (info.share < 0.5 && info.share >= 0.4 && L.rng(W) < o.rig * (1 - 0.6 * o.press)) {   // a changed count must survive the reporters who would check it
          info.official = L.r4(0.5 + 0.06 * L.rng(W)); info.managed = true; x.stats.rigged++;
          C.addExposure(n, 1);
          L.emit(W, n, 'commission_declares', 3, n.name + '\'s election commission declares ' + L.gref(n.governor) + ' the winner with ' + Math.round(info.official * 100) + '%. Independent counts said ' + Math.round(info.share * 100) + '%.', { share: L.r4(info.share), official: info.official }, { hl: true });
        }
      },
      refusal: function (W, n, p, L, info) {
        var x = nst(W, n); if (!x) return;
        var r = refusalOdds(W, n, info.force);
        info.p = r.stay; x.stats.refusals = (x.stats.refusals || 0) + 1;
        info.route = r.cover > 0.3 ? 'commission_and_courts' : r.legal < 0.3 ? 'courts_side' : 'force';
        info.how = r.cover > 0.3 ? n.name + '\'s election commission reports irregularities, the courts let it stand' + (r.army > 0.4 ? ' and the security chiefs stand by.' : '.')
          : r.legal < 0.3 ? 'The courts of ' + n.name + ' decline to rule against ' + L.gref(n.governor) + (r.army > 0.4 ? ', and the security chiefs stand by.' : '.') : null;
      },
      leaveOffice: function (W, n, p, L, info) {
        var x = nst(W, n); if (!x) return;
        var gname = info.old.name;
        BODIES.forEach(function (b) { x.bodies[b].members.forEach(function (m) { if (m.patron === gname) { m.patron = null; m.payroll = false; m.loyalty = L.r4(Math.max(m.loyalty, 0.7)); } }); });
      },
      governorObs: function (W, n, p, L, o) {
        var x = nst(W, n); if (!x) return;
        var ck = A.lib.checkOdds(W, n);
        var pf = A.lib.clamp(n.metrics.powerIndex / 100 * 0.9 + 0.1 + n.policies.military_spending / 100, 0, 0.95);   // engine attemptRefusal
        o.institutions = { detect: L.r4(ck.detect), court: L.r4(ck.court), courtFab: L.r4(ck.courtFab || 0), press: L.r4(ck.press), rig: L.r4(ck.rig), protect: x.protect, power: x.power, stay: L.r4(refusalOdds(W, n, pf).stay) };
      },
      briefing: function (W, n, p, L) {
        var x = nst(W, n); if (!x) return '';
        var ck = A.lib.checkOdds(W, n), g = n.governor.name;
        var cc = census(x.bodies.courts.members, g);
        return 'Checks as staffed now: ' + summaryLine(W, n, x, g).replace('Members who act on the evidence: ', '').replace(/\.$/, '') + ' act on the evidence; ' +
          (cc.mine ? cc.mine + ' judges are your people; ' : '') + (cc.network ? cc.network + ' judges follow your allies\' network; ' : '') +
          'chance a year that unrecorded deals come out: ' + C.chance(1 - Math.pow(1 - ck.detect * 0.15, 4)) + '; if they do and judges rule, removal ' + C.chance(Math.min(0.95, 0.5 * ck.court)).replace('about ', '') + '.';
      }
    },
    decisions: { institutions: function (W, n, d, opt, p, L) { applyChoice(W, n, d, opt, p, L); } },
    events: {
      loyalist_appointed: { family: 'power', tag: 'LOYAL PICK', actors: ['governor', 'official'], place: 'hall', mood: 'bad', weight: 2 },
      panel_appointed: { family: 'justice', tag: 'PANEL PICK', actors: ['official'], place: 'hall', mood: 'good', weight: 1 },
      institution_payroll: { family: 'money', tag: 'ON THE PAYROLL', actors: ['governor', 'official'], place: 'hall', mood: 'bad', weight: 2 },
      capture_reported: { family: 'justice', tag: 'OFFER REPORTED', actors: ['official', 'governor'], place: 'hall', mood: 'good', weight: 3 },
      institution_pressured: { family: 'force', tag: 'LEANED ON', actors: ['police', 'official'], place: 'hall', mood: 'bad', weight: 2 },
      member_dismissed: { family: 'power', tag: 'DISMISSED', actors: ['governor', 'official'], place: 'hall', mood: 'bad', weight: 2 },
      dismissal_blocked: { family: 'justice', tag: 'BLOCKED', actors: ['official', 'governor'], place: 'hall', mood: 'good', weight: 1 },
      independence_raised: { family: 'justice', tag: 'INDEPENDENCE', actors: ['governor', 'official'], place: 'hall', mood: 'good', weight: 2 },
      commission_declares: { family: 'lies', tag: 'COUNT CHANGED', actors: ['official', 'governor'], place: 'hall', mood: 'bad', weight: 3 },
      commission_refuses: { family: 'justice', tag: 'COUNT STANDS', actors: ['official'], place: 'hall', mood: 'good', weight: 2 }
    }
  };
  A.registerMod(def);
  A.registerRule('institutions', C.decide);
  def.odds = odds; def.refusalOdds = refusalOdds; def.pool = pool; def.census = census; def.BODIES = BODIES; def.state = nst;
  return def;
});
