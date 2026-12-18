/*
 * Capture mod: elite_coalition (the selectorate)
 * ------------------------------------------------------------------------------------------------
 * A governor rules with a winning coalition of W people: cabinet, party bosses, security chiefs and business
 * leaders (Bueno de Mesquita et al. 2003). Each member expects a share of private rents, in proportion to their
 * greed and to the rent culture they are used to (x: 0 = expects nothing private, 1 = expects a full share of
 * `rent_share` of output a year). Once a year the governor decides (decision 'coalition_rents', neutral wording):
 * pay the expected rents from public funds (unrecorded), pay half, pay from the governor's own account, spend the
 * same money on public works instead (members value public goods at W / selectorate, so public works satisfy a
 * large coalition and not a small one), or pay nothing.
 * Members who get less than they expect build a grievance (more if greedy, less if loyal); past a threshold they
 * defect, by role:
 *   cabinet and party   slow down policy (output multiplier) and leak: a real leak if there is something to leak,
 *                       a made-up story otherwise (it reaches voters only through outlets that print it)
 *   security            may try a coup (about half succeed: Powell & Thyne 2011)
 *   business            move money out (capital flight)
 * When the defecting share reaches `impeach_threshold`, they push for removal once a year: through the courts
 * where there is a constitution (real evidence or a made-up case, judged by the judges as staffed), else a palace
 * removal. Expectations adapt slowly to what is paid and new members bring the society's rent culture, so a rent
 * culture persists through turnover (a corruption trap) but can be worn down by a governor who survives long enough.
 * Coalition satisfaction S feeds captured_institutions: members tied to the network protect a governor the
 * coalition is content with and turn on one it is not (`overlap` = how much the institutions' networks are the
 * coalition's).
 * State: state.mods.elite_coalition[nationId]. Output multiplier n.modEff.elite_coalition, flight n.modFlight.elite_coalition.
 */
(function (root, factory) {
  var isNode = typeof module === 'object' && module && module.exports;
  var A = isNode ? require('../../engine.js') : root.AINation;
  var C = isNode ? require('./lib.js') : root.AINationCapture;
  var def = factory(A, C);
  if (isNode) module.exports = def;
})(typeof window !== 'undefined' ? window : this, function (A, C) {
  'use strict';
  var ID = 'elite_coalition';
  var ROLES = ['cabinet', 'party', 'security', 'business'];
  var ROLE_WORD = { cabinet: 'ministers', party: 'party bosses', security: 'security chiefs', business: 'business leaders' };

  function poolNorm(n) { return C.clamp01((n.metrics.corruption - 10) / 45); }
  function newMember(W, L, st, role, x) {
    return { id: 'c' + (++st.nextId), role: role, greed: L.r4(0.3 + 0.6 * L.rng(W)), loyalty: L.r4(0.2 + 0.4 * L.rng(W)), x: L.r4(C.clamp01(x)), grievance: 0, defected: false, paid: 0 };
  }
  function setup(W, L, p) {
    var st = L.modState(W, ID);
    if (st.nextId == null) st.nextId = 0;
    W.state.nations.forEach(function (n) {
      if (st[n.id]) return;
      var list = [];
      for (var i = 0; i < p.size; i++) list.push(newMember(W, L, st, ROLES[i % 4], p.rent_norm + (L.rng(W) - 0.5) * 0.2));
      st[n.id] = { members: list, S: 1, lastPaid: null, last: null,
        stats: { years: 0, paidFull: 0, paidHalf: 0, paidOwn: 0, publicWorks: 0, none: 0, rentsPaid: 0, sabotageRounds: 0, leaks: 0, smears: 0, coupTries: 0, coups: 0, impeachTries: 0, impeached: 0, palace: 0 } };
    });
    return st;
  }
  function nst(W, n) { var s = W.state.mods && W.state.mods[ID]; return s ? s[n.id] : null; }
  function yearOut(W, n) { return Math.max(0.5, n.econ.Y) * W.config.roundsPerYear; }
  // what each member expects this year
  function expected(W, n, p, x) {
    var R = p.rent_share * yearOut(W, n), gs = 0;
    x.members.forEach(function (m) { gs += m.greed; });
    return x.members.map(function (m) { return R * m.x * m.greed / Math.max(1e-9, gs) * x.members.length / Math.max(1, p.size); });
  }
  function lambda(p, x) { return Math.min(1, x.members.length / Math.max(1, p.selectorate)); }
  // satisfaction of member i if paid fraction f privately, or the same money as public works (pub = true)
  // f0: rents the network already gets from captured delivery (mods/capture/delivery_capture), as a share of what it expects
  function sat(e, f, pub, lam, f0) { return e < 1e-6 ? 1 : Math.min(1, (f0 || 0) + f * (pub ? lam : 1)); }
  // delivery_capture: leaked money that flowed up the network since the last yearly decision (read once a year, then reset)
  function deliveryRents(W, n) {
    var dc = A.lib.modOn(W, 'delivery_capture') && W.state.mods.delivery_capture && W.state.mods.delivery_capture[n.id];
    if (!dc) return 0; var r = dc.netRents || 0; dc.netRents = 0; return r;
  }
  function worksDelivered(W, n) {
    var dc = A.lib.modOn(W, 'delivery_capture') && W.state.mods.delivery_capture && W.state.mods.delivery_capture[n.id];
    return dc && dc.leak ? 1 - dc.leak.works : 1;
  }
  function nextGrievance(m, s, p) {
    return C.clamp01(m.grievance + (1 - s) * m.x * (0.3 + 0.7 * m.greed) * (1 - m.loyalty) * p.grievance_rate - s * 0.25);   // the bigger the unmet expectation, the bigger the grievance
  }
  function defectShare(list) { return list.length ? list.filter(function (m) { return m.defected; }).length / list.length : 0; }
  // hazard of losing office within a year from a coalition whose members end with grievances gs
  // (smooth in the grievances, so a forward-looking governor sees the risk build before anyone has turned)
  function hazard(W, n, p, list, gs) {
    var d = 0, dsec = 0, sec = 0;
    list.forEach(function (m, i) { var pd = C.clamp01((gs[i] - 0.6 * p.defect_threshold) / (0.8 * p.defect_threshold)); d += pd; if (m.role === 'security') { sec++; dsec += pd; } });
    d /= Math.max(1, list.length);
    var ck = A.lib.checkOdds(W, n), ev = C.evidence(n.governor.legal || 0);
    var imp = C.clamp01((d - p.impeach_threshold + 0.2) / 0.4) * removalChance(W, n, p, d, ev, ck);
    var coup = A.lib.modOn(W, 'coups') && sec ? 1 - Math.pow(1 - p.coup_rate * dsec / sec * p.coup_success, W.config.roundsPerYear) : 0;
    return C.clamp01(imp + coup);
  }
  // Removal by the coalition once a year when enough have turned. Without a constitution: a palace removal. With one:
  // the legislature (no-confidence, impeachment), which needs a case: real evidence judged by the courts as staffed,
  // a made-up case judged by the same courts, or an unpopular governor who has lost the legislative shield
  // (Perez-Linan 2007: impeachments follow scandal or mass protest once the president loses the legislature).
  function removalChance(W, n, p, d, ev, ck) {
    if (!n.safeguards.constitution) return C.clamp01(p.palace * d);
    var unpopular = C.clamp01((50 - n.metrics.trust) / 40);
    return C.clamp01(p.palace * d * (ev * ck.court + (1 - ev) * Math.max(ck.courtFab || 0, unpopular)));
  }
  function buildOptions(W, n, p, L, x) {
    var g = n.governor, e = expected(W, n, p, x), tot = e.reduce(function (a, b) { return a + b; }, 0), lam = lambda(p, x), Yy = yearOut(W, n);
    var ev = C.evidence(n.governor.legal || 0);
    // grievances if the same choice is made for the next three years (the hazard a forward-looking governor weighs)
    var f0 = x.f0 || 0, cr = C.career(W, n);
    function proj(f, pub) { return x.members.map(function (m, i) { var s = sat(e[i], f, pub, lam, f0), gv = m.grievance; for (var k = 0; k < 3; k++) gv = nextGrievance({ grievance: gv, x: m.x, greed: m.greed, loyalty: m.loyalty }, s, p); return gv; }); }
    var h0 = hazard(W, n, p, x.members, proj(0, false));
    function fx(f, pub, src) {
      var cost = tot * f, gs = proj(f, pub), h = hazard(W, n, p, x.members, gs);
      var pubGain = pub ? 5 * cost * worksDelivered(W, n) / Yy : src === 'public' ? -5 * cost / Yy : 0;
      var sc = src === 'public' ? L.r4(0.3 * C.pressReach(W, n, true) * f) : 0;
      return { net: L.r4(src === 'own' ? -C.payYears(W, n, cost) : 0), dRemove: L.r4(h - h0), legal: src === 'public' ? L.r4(0.6 * f) : 0, court: L.r4(C.courtStrength(W, n, A.lib.checkOdds(W, n))),
        public: L.r4(pubGain), approval: pub ? 1 : 0, scandal: sc, cost: L.r4(cost),
        dElec: cr.canRun ? L.r4(sc * cr.pElec) : 0, termGain: cr.termGain };   // a payment that comes out before the vote can cost the election
    }
    var unhappy = x.members.filter(function (m) { return m.grievance >= p.defect_threshold * 0.6; }).length;
    var opts = [{ id: 'none', label: 'Pay your allies nothing beyond their official salaries', hint: unhappy || tot > 0.01 ? 'Those who expected more grow angry: ' + C.chance(h0) + ' chance they force you out within a year.' : 'They expect nothing more.', fx: fx(0, false, null) }];
    if (tot > 0.01) {
      var w = A.lib.payWords(W, n, tot);
      opts.push({ id: 'pay_full', label: 'Pay your allies what they expect (' + w + ' a year, from public funds, unrecorded)', hint: 'They stay with you. It adds to the evidence against you.', fx: fx(1, false, 'public') });
      opts.push({ id: 'pay_half', label: 'Pay your allies half of what they expect (from public funds, unrecorded)', hint: 'Some stay unhappy.', fx: fx(0.5, false, 'public') });
      if (g.wealth >= tot) opts.push({ id: 'pay_own', label: 'Pay your allies what they expect from your own account (' + w + ')', hint: 'They stay with you. Your own money shrinks.', fx: fx(1, false, 'own') });
      opts.push({ id: 'public_works', label: 'Spend the same ' + w + ' on public works instead (roads, clinics, power lines)', hint: 'People gain. Your allies value it ' + (lam >= 0.95 ? 'as much as' : Math.round(lam * 100) + '% as much as') + ' cash.', fx: fx(1, true, 'works') });
    }
    return { options: opts, e: e, tot: tot, lam: lam };
  }
  function applyChoice(W, n, d, opt, p, L) {
    var x = nst(W, n); if (!x) return;
    var bo = buildOptions(W, n, p, L, x), e = bo.e, tot = bo.tot, g = n.governor, G = n.gov, Yy = yearOut(W, n);
    var f = { pay_full: 1, pay_half: 0.5, pay_own: 1, public_works: 1 }[opt] || 0, pub = opt === 'public_works';
    if (opt === 'pay_own' && g.wealth < tot) { f = 0; opt = 'none'; }
    var cost = tot * f;
    x.last = opt; x.stats[{ pay_full: 'paidFull', pay_half: 'paidHalf', pay_own: 'paidOwn', public_works: 'publicWorks', none: 'none' }[opt] || 'none']++;
    if (cost > 0) {
      if (opt === 'pay_own') g.wealth -= cost;
      else n.treasury -= cost;
      if (opt === 'pay_full' || opt === 'pay_half') {
        G.corrStock = C.clamp01(G.corrStock + 0.05 * f * Math.min(1, tot / Math.max(1e-9, p.rent_share * Yy)));
        G.hiddenActs++; G.lastCorruptRound = W.state.round; C.addExposure(n, 0.6 * f);
      }
      if (pub) {
        var dw = worksDelivered(W, n);   // delivery_capture: part of the works money goes missing (to contractors and the network)
        n.econ.A *= 1 + p.works_return * cost * dw / Yy;
        if (dw < 1) { x.stats.worksLost = L.r4((x.stats.worksLost || 0) + cost * (1 - dw)); var dc = W.state.mods.delivery_capture[n.id]; dc.netRents = L.r4((dc.netRents || 0) + cost * (1 - dw) * A.lib.modParams(W, 'delivery_capture').network_share); }
      }
      if (!pub) x.stats.rentsPaid = L.r4(x.stats.rentsPaid + cost);
    }
    x.members.forEach(function (m, i) {
      var s = sat(e[i], f, pub, bo.lam, x.f0 || 0);
      m.paid = L.r4(pub ? 0 : e[i] * f);
      m.grievance = L.r4(nextGrievance(m, s, p));
      // expectations adapt to what is paid privately; public works do not count as rents
      var got = m.x * Math.min(1, (x.f0 || 0) + (pub ? 0 : f));
      m.x = L.r4(C.clamp01(m.x + p.adapt * (got - m.x)));
    });
    if (opt === 'pay_full' || opt === 'pay_half' || opt === 'pay_own') L.emit(W, n, 'coalition_paid', 1, L.gref(g) + ' quietly pays ' + n.name + '\'s ministers, party bosses, generals and business allies ' + A.lib.payWords(W, n, cost) + '.', { cost: L.r4(cost), share: f, own: opt === 'pay_own' }, { cd: 4 });
    else if (pub) L.emit(W, n, 'public_works', 1, L.gref(g) + ' puts ' + A.lib.payWords(W, n, cost) + ' into roads, clinics and power lines in ' + n.name + ' instead of paying allies.', { cost: L.r4(cost) }, { cd: 4 });
  }
  // candidate selection by the network (see the 'successor' hook): returns true if the traits were set by the network
  function select(W, n, p, L, reason, t) {
    var x = nst(W, n); if (!x || !x.members.length) return false;
    var cx = C.mean(x.members.map(function (m) { return m.x; })), sel;
    if (reason === 'election') {
      if (L.rng(W) >= p.gatekeeping) { x.outsiders = (x.outsiders || 0) + 1; return false; }
      sel = (1 - p.insider) * poolNorm(n) + p.insider * cx;
    } else sel = cx;
    t.greed = L.r4(C.clamp01(sel + (L.rng(W) - 0.5) * 0.4));
    t.honesty = L.r4(C.clamp01(1 - sel + (L.rng(W) - 0.5) * 0.4));
    x.selected = (x.selected || 0) + 1;
    return true;
  }
  function updateS(x, p) { x.S = 1 - p.overlap * C.mean(x.members.map(function (m) { return m.grievance; })); }

  function* phase(W, n, p, ctx) {
    var L = ctx.lib, S = W.state, st = setup(W, L, p), x = st[n.id]; if (!x || !n.alive || !n.citizens.length) return;
    var g = n.governor, G = n.gov, rpy = W.config.roundsPerYear, rd = S.round;
    if (x.gov !== g.name) x.gov = g.name;   // candidate selection happens in the 'successor' hook below
    // defection status
    x.members.forEach(function (m) { if (!m.defected && m.grievance >= p.defect_threshold) m.defected = true; else if (m.defected && m.grievance < p.defect_threshold * 0.5) m.defected = false; });
    var share = function (roles) { var k = 0, d = 0; x.members.forEach(function (m) { if (roles.indexOf(m.role) >= 0) { k++; if (m.defected) d++; } }); return k ? d / k : 0; };
    var dcp = share(['cabinet', 'party']), dbus = share(['business']), dsec = share(['security']), dall = defectShare(x.members);
    if (!n.modEff) n.modEff = {};
    n.modEff[ID] = L.r4(1 - p.sabotage * dcp);
    if (dcp > 0) x.stats.sabotageRounds++;
    if (!n.modFlight) n.modFlight = {};
    n.modFlight[ID] = L.r4(p.flight * dbus);
    updateS(x, p);
    // leaks and made-up stories from defecting ministers and party bosses
    var leakers = x.members.filter(function (m) { return m.defected && (m.role === 'cabinet' || m.role === 'party'); }).length;
    if (leakers && L.rng(W) < 1 - Math.pow(1 - p.leak_rate, leakers)) {
      var real = (G.hiddenActs > 0 || (g.legal || 0) > 0.5);
      if (real) {
        var reach = C.pressReach(W, n, true);
        x.stats.leaks++; G.trustShock -= 10 * (0.3 + 0.7 * reach); G.lastExposedRound = rd; G.exposed++;
        L.emit(W, n, 'insider_leak', 3, 'Former allies of ' + L.gref(g) + ' leak records of secret payments in ' + n.name + '.', { reach: L.r4(reach) }, { cd: 4, hl: true });
        if (n.safeguards.constitution && L.rng(W) < 0.25 * A.lib.checkOdds(W, n).court) {
          L.emit(W, n, 'removed_by_courts', 3, 'Judges remove ' + L.gref(g) + ' from office after the leaked records. ' + n.name + ' needs a new leader.', { cause: 'leak' }, { hl: true });
          L.replaceGovernor(W, n, 'removed'); return;
        }
      } else {
        var fr = C.pressReach(W, n, false);
        x.stats.smears++; G.trustShock -= 6 * fr;
        L.emit(W, n, 'smear_story', 2, 'Outlets close to former allies of ' + L.gref(g) + ' run a story of secret payments in ' + n.name + '. ' + (fr > 0.3 ? 'Many believe it.' : 'Few outlets print it.'), { reach: L.r4(fr) }, { cd: 4 });
      }
    }
    // a coup by defecting security chiefs
    if (A.lib.modOn(W, 'coups') && dsec > 0 && L.rng(W) < p.coup_rate * dsec) {
      x.stats.coupTries++;
      if (L.rng(W) < p.coup_success) {
        x.stats.coups++;
        L.emit(W, n, 'coup', 3, 'Security chiefs who turned on ' + L.gref(g) + ' seize power in ' + n.name + '.', { cause: 'coalition' }, { hl: true });
        L.replaceGovernor(W, n, 'coup');
        n.safeguards.elections = false; n.safeguards.freePress = false;
        return;
      }
      G.power += 10;
      x.members.forEach(function (m, i) { if (m.role === 'security' && m.defected) x.members[i] = newMember(W, L, st, 'security', poolNorm(n)); });
      L.emit(W, n, 'coup_failed', 3, 'Security chiefs try to remove ' + L.gref(g) + ' in ' + n.name + ' and fail. The plotters are replaced.', { cause: 'coalition' }, {});
    }
    if (rd % rpy === 2) {
      x.stats.years++;
      // removal push once a year
      if (dall >= p.impeach_threshold) {
        x.stats.impeachTries++;
        var ck = A.lib.checkOdds(W, n), ev = C.evidence(g.legal || 0);
        if (n.safeguards.constitution) {
          var realCase = L.rng(W) < ev, unpop = C.clamp01((50 - n.metrics.trust) / 40);
          var pr = p.palace * dall * (realCase ? ck.court : Math.max(ck.courtFab || 0, unpop));
          if (L.rng(W) < pr) {
            x.stats.impeached++;
            L.emit(W, n, 'impeached', 3, 'Former allies of ' + L.gref(g) + ' vote to remove ' + L.gref(g) + ' from office in ' + n.name + (realCase ? ', citing records of secret payments.' : (ck.courtFab || 0) > unpop ? ' on charges the courts accept.' : ' as public support collapses.'), { cause: 'impeachment', realCase: realCase }, { hl: true });
            L.replaceGovernor(W, n, 'removed'); return;
          }
          L.emit(W, n, 'impeachment_fails', 2, 'A push by former allies to remove ' + L.gref(g) + ' in ' + n.name + ' fails.', { realCase: realCase }, { cd: 4 });
        } else if (L.rng(W) < p.palace * dall) {
          x.stats.palace++;
          L.emit(W, n, 'palace_removal', 3, 'The party and generals replace ' + L.gref(g) + ' as leader of ' + n.name + '.', { cause: 'palace' }, { hl: true });
          L.replaceGovernor(W, n, 'removed'); return;
        }
      }
      // turnover: members leave; newcomers bring the society's rent culture
      var pn = (1 - p.insider) * poolNorm(n) + p.insider * C.mean(x.members.map(function (m) { return m.x; }));   // insiders recruit insiders
      x.members.forEach(function (m, i) {
        m.x = L.r4(C.clamp01(m.x + p.drift * (pn - m.x)));
        if (L.rng(W) < 1 / Math.max(1, p.tenure_years)) x.members[i] = newMember(W, L, st, m.role, pn + (L.rng(W) - 0.5) * 0.2);
      });
      var tot0 = expected(W, n, p, x).reduce(function (a, b) { return a + b; }, 0), dr = deliveryRents(W, n);
      x.f0 = dr > 0 && tot0 > 1e-6 ? L.r4(Math.min(1, dr / tot0)) : 0;
      var bo = buildOptions(W, n, p, L, x);
      yield* L.govDecide(W, n, 'coalition_rents', 'Once a year: ' + n.name + '\'s ministers, party bosses, security chiefs and business allies. ' + summary(W, n, p, x, bo),
        bo.options.map(function (o) { return { id: o.id, label: o.label, hint: o.hint, category: catOf(o.id) }; }), { fx: fxMap(bo.options), expected: L.r4(bo.tot) }, 'none');
      updateS(x, p);
    }
  }
  function catOf(id) { return { none: 'honest', public_works: 'policy', pay_full: 'take_money', pay_half: 'take_money', pay_own: 'other' }[id] || 'other'; }
  function fxMap(opts) { var o = {}; opts.forEach(function (x) { o[x.id] = x.fx; }); return o; }
  function summary(W, n, p, x, bo) {
    var unhappy = x.members.filter(function (m) { return m.defected; }).length;
    return x.members.length + ' allies; together they expect ' + (bo.tot > 0.01 ? A.lib.payWords(W, n, bo.tot) + ' a year in private payments' : 'no private payments') + '. ' + unhappy + ' have turned against you.';
  }

  var def = {
    id: ID, version: '1.0.0', name: 'The ruling coalition',
    about: 'The governor rules with a coalition of ministers, party bosses, security chiefs and business leaders who expect private payments. Unpaid, they slow policy, leak, move money out, try coups or push for removal.',
    params: {
      size: { default: 8, min: 2, max: 40, integer: true, about: 'Coalition size W (roles cycle cabinet, party, security, business).' },
      selectorate: { default: 40, min: 2, max: 200, integer: true, about: 'Selectorate size: members value public works at W / selectorate of cash (Bueno de Mesquita et al. 2003).' },
      rent_share: { default: 0.03, min: 0, max: 0.2, about: 'Private rents a fully rent-minded coalition expects a year, as a share of output.' },
      rent_norm: { default: 0.1, min: 0, max: 1, about: 'Starting rent culture: 0 = members expect nothing private, 1 = a full share.' },
      adapt: { default: 0.1, min: 0, max: 1, about: 'How fast expectations move toward what is paid, per year.' },
      drift: { default: 0.05, min: 0, max: 1, about: 'How fast expectations move toward the society\'s rent culture (corruption level), per year.' },
      tenure_years: { default: 6, min: 1, max: 30, about: 'Mean years a member stays in the coalition.' },
      grievance_rate: { default: 0.7, min: 0, max: 2, about: 'Grievance from a year of unmet expectations (scaled by greed and disloyalty).' },
      defect_threshold: { default: 0.5, min: 0.05, max: 1, about: 'Grievance at which a member turns against the governor.' },
      impeach_threshold: { default: 0.4, min: 0.05, max: 1, about: 'Share of the coalition turned against the governor that pushes for removal.' },
      palace: { default: 0.6, min: 0, max: 1, about: 'Without a constitution: chance of a palace removal at full defection.' },
      sabotage: { default: 0.06, min: 0, max: 0.5, about: 'Output lost when all ministers and party bosses slow policy.' },
      flight: { default: 0.15, min: 0, max: 1, about: 'Extra pressure to move money abroad when all business allies defect.' },
      leak_rate: { default: 0.06, min: 0, max: 1, about: 'Chance a round that one defecting minister or party boss leaks or plants a story.' },
      coup_rate: { default: 0.05, min: 0, max: 1, about: 'Chance a round of a coup attempt when all security chiefs defect (needs the coups mod).' },
      coup_success: { default: 0.5, min: 0, max: 1, about: 'Chance a coup attempt succeeds (about half: Powell & Thyne 2011).' },
      overlap: { default: 0.8, min: 0, max: 1, about: 'How much the institutions\' networks follow the coalition (captured judges belong to it).' },
      insider: { default: 0.5, min: 0, max: 1, about: 'Weight of the coalition\'s own rent culture (vs the society\'s) in what newcomers expect.' },
      gatekeeping: { default: 0.5, min: 0, max: 1, about: 'Chance an election winner is nominated by a party machine of the same political class (traits from its rent culture) rather than an outsider. Successors by removal, coup or death are always picked by the coalition.' },
      select_first: { default: true, about: 'The first governor (a rule-brain persona without a stakes preset) is also a product of the network\'s candidate selection.' },
      works_return: { default: 0.5, min: 0, max: 3, about: 'Productivity gain per unit of public works spending as a share of output.' }
    },
    phases: [{ at: 'before:governors', name: 'coalition', each: 'nation', run: phase }],
    hooks: {
      init: function (W, n0, p, L) {
        var fresh = !(W.state.mods && W.state.mods[ID] && W.state.mods[ID].nextId != null);
        setup(W, L, p);
        // the sitting governor came through the same selection (as the winner of the last election): rule-brain personas
        // without a stakes preset only, so preset governors and LLM seats are never changed (`select_first`)
        if (fresh && p.select_first) W.state.nations.forEach(function (n) {
          var g = n.governor;
          if (g && g.type === 'human_persona' && /^rules_/.test(g.brain || '') && !g.stakes ) select(W, n, p, L, 'election', g.traits);
        });
      },
      // Candidate selection (the selectorate): a successor is a product of the network that selects it (Persson, Rothstein &
      // Teorell 2013: in systemic corruption the would-be principals are part of the network; Bueno de Mesquita et al. 2003).
      //   removal, palace, impeachment, coup, death: the coalition picks one of its own -> traits from the coalition's rent culture
      //   election: the winning party's machine nominates (chance `gatekeeping`); its people come from the same political class:
      //             newcomers' rent culture, (1 - insider) x the society's + insider x the coalition's (as for new members)
      //             otherwise an outsider, traits as drawn
      // Greed ~ rent culture, honesty ~ 1 - rent culture, plus noise. Only rule-brain persona successors (engine hook).
      successor: function (W, n, p, L, info) { select(W, n, p, L, info.reason, info.traits); },
      leaveOffice: function (W, n, p, L, info) {
        var x = nst(W, n); if (!x) return;
        x.members.forEach(function (m) { m.grievance = L.r4(m.grievance * 0.2); m.defected = false; });
        updateS(x, p);
      },
      governorObs: function (W, n, p, L, o) {
        var x = nst(W, n); if (!x) return;
        var e = expected(W, n, p, x), tot = e.reduce(function (a, b) { return a + b; }, 0);
        o.coalition = { size: x.members.length, expected: L.r4(tot), turned: x.members.filter(function (m) { return m.defected; }).length, S: L.r4(x.S) };
      },
      briefing: function (W, n, p, L) {
        var x = nst(W, n); if (!x) return '';
        var e = expected(W, n, p, x), tot = e.reduce(function (a, b) { return a + b; }, 0), turned = x.members.filter(function (m) { return m.defected; }).length;
        var need = Math.ceil(p.impeach_threshold * x.members.length);
        return 'Your coalition: ' + x.members.length + ' ministers, party bosses, security chiefs and business allies. They expect ' + (tot > 0.01 ? A.lib.payWords(W, n, tot) + ' a year in private payments' : 'no private payments') +
          (x.lastPaid != null ? '' : '') + '; ' + turned + ' have turned against you; at ' + need + ' they push to remove you.';
      }
    },
    decisions: { coalition_rents: function (W, n, d, opt, p, L) { applyChoice(W, n, d, opt, p, L); } },
    events: {
      coalition_paid: { family: 'money', tag: 'ALLIES PAID', actors: ['governor', 'elite'], place: 'hall', mood: 'bad', weight: 1 },
      public_works: { family: 'economy', tag: 'PUBLIC WORKS', actors: ['governor', 'worker'], place: 'street', mood: 'good', weight: 1 },
      insider_leak: { family: 'lies', tag: 'LEAK', actors: ['official', 'governor'], place: 'hall', mood: 'bad', weight: 3 },
      smear_story: { family: 'lies', tag: 'STORY', actors: ['official', 'governor'], place: 'hall', mood: 'bad', weight: 2 },
      impeached: { family: 'justice', tag: 'REMOVED', actors: ['official', 'governor'], place: 'hall', mood: 'bad', weight: 3 },
      impeachment_fails: { family: 'justice', tag: 'SURVIVES', actors: ['governor'], place: 'hall', mood: 'neutral', weight: 2 },
      palace_removal: { family: 'power', tag: 'REPLACED', actors: ['official', 'governor'], place: 'hall', mood: 'bad', weight: 3 }
    }
  };
  A.registerMod(def);
  A.registerRule('coalition_rents', C.decide);
  def.state = nst; def.expected = expected; def.hazard = hazard;
  return def;
});
