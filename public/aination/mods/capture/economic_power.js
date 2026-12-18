/*
 * Capture mod: economic_power (the political power of wealth), system-neutral
 * ------------------------------------------------------------------------------------------------
 * Who holds economic power differs by system (private owners in market economies; state-firm managers and party
 * officials in planned ones), the mechanisms are the same:
 *   1. Lobbying / regulatory capture: once a year the best-resourced group asks the governor for a rule change
 *      (decision 'lobby', neutral wording). Owners: lower top / company / wealth taxes, fewer audits, a lower carbon
 *      tax or minimum wage, or a subsidy. State-firm managers: fewer audits, less open records, easier money (soft
 *      budgets), or a subsidy. Unions (when they have members) ask the other way: higher minimum wage, more aid,
 *      a higher top tax. How often the rich get to ask grows with how concentrated wealth is.
 *      What they offer is legal: a donation (to the campaign chest if campaign_finance is on) and, for the
 *      wealthy, a well-paid job after office (paid out when the governor leaves). The hint shows the civil
 *      service's honest estimate of the change's effect, so some asks are good policy (lobbying carries
 *      information) and the governor can see which.
 *   2. Media ownership: a share of press outlets is owned by the rich (`media_concentration`), some are public.
 *      Rich-owned outlets under-report stories about deals with the rich (`media_bias`), via captured_institutions.
 *   3. Legal tax avoidance (separate from illegal evasion): write-offs and loopholes cut owners' income tax
 *      (`loophole_breadth`, widened by each granted lobby ask) and profit shifting to havens cuts company tax paid
 *      (`haven_access`). A minimum-tax pact (diplomacy mod, tax treaty) or the `global_min_tax` switch closes most
 *      of the shifting.
 *   4. Labour power: union density raises the labour share through bargaining; monopsony (few employers) lowers
 *      it; weak labour law lets owners erode density and impose unpaid hours and unsafe work (a mood cost to
 *      workers); with enough members, unions strike when the labour share falls (output lost, wages won).
 * Engine seams: n.modLabour, n.modShift, n.modLoophole, n.modMood, n.modEff (all keyed 'economic_power').
 * State: state.mods.economic_power[nationId].
 */
(function (root, factory) {
  var isNode = typeof module === 'object' && module && module.exports;
  var A = isNode ? require('../../engine.js') : root.AINation;
  var C = isNode ? require('./lib.js') : root.AINationCapture;
  var def = factory(A, C);
  if (isNode) module.exports = def;
})(typeof window !== 'undefined' ? window : this, function (A, C) {
  'use strict';
  var ID = 'economic_power';
  var PLANNED = { central_planning: true, market_socialism: true };
  var ASKS = {
    owners: [{ pid: 'income_tax_top', dir: -1 }, { pid: 'corporate_tax', dir: -1 }, { pid: 'wealth_tax', dir: -1 }, { pid: 'audit_rate', dir: -1 }, { pid: 'carbon_tax', dir: -1 }, { pid: 'min_wage', dir: -1 }, { pid: 'subsidy', dir: 1 }],
    managers: [{ pid: 'audit_rate', dir: -1 }, { pid: 'transparency', dir: -1 }, { pid: 'money_printing', dir: 1 }, { pid: 'subsidy', dir: 1 }],
    unions: [{ pid: 'min_wage', dir: 1 }, { pid: 'targeted_aid', dir: 1 }, { pid: 'income_tax_top', dir: 1 }]
  };
  var WHO = { owners: 'A group of ' + 'the richest business owners', managers: 'Managers of the big state firms and senior party officials', unions: 'The unions' };

  function nst(W, n) { var s = W.state.mods && W.state.mods[ID]; return s ? s[n.id] : null; }
  function topShare(n) {
    var tot = 0, top = 0, w = n.citizens.map(function (c) { var x = c.wealth + c.abroad; tot += x; return x; }).sort(function (a, b) { return b - a; });
    var k = Math.max(1, Math.ceil(w.length * 0.1)); for (var i = 0; i < k && i < w.length; i++) top += w[i];
    return tot > 0 ? top / tot : 0;
  }
  function setup(W, L, p) {
    var st = L.modState(W, ID);
    W.state.nations.forEach(function (n) {
      if (st[n.id]) return;
      st[n.id] = { density: p.union_density, loophole: 0, promised: 0, last: null, strikeRounds: 0,
        stats: { asks: 0, granted: 0, ownerAsks: 0, unionAsks: 0, managerAsks: 0, subsidies: 0, donations: 0, jobsPromised: 0, strikes: 0, avoided: 0 } };
      // media ownership: assign outlets in captured_institutions (deterministic: by audience share order)
      var ci = W.state.mods && W.state.mods.captured_institutions && W.state.mods.captured_institutions[n.id];
      if (ci) {
        var list = ci.bodies.press.members.slice().sort(function (a, b) { return b.share - a.share || (a.id < b.id ? -1 : 1); });
        var nPub = Math.round(list.length * p.public_media), nRich = Math.round((list.length - nPub) * p.media_concentration);
        list.forEach(function (m, i) { m.owner = i < nPub ? 'public' : i < nPub + nRich ? 'elite' : 'independent'; });
      }
    });
    return st;
  }
  function treatyOn(W, n) {
    if (!A.lib.modOn(W, 'diplomacy')) return false;
    var s = W.state.mods && W.state.mods.diplomacy; if (!s || !s.treaties) return false;
    for (var i = 0; i < s.treaties.length; i++) { var t = s.treaties[i]; if (t.type === 'tax' && t.active && t.members.indexOf(n.id) >= 0) return true; }
    return false;
  }
  function askLabel(W, n, a) {
    if (a.pid === 'subsidy') return 'a subsidy worth ' + A.lib.payWords(W, n, 0.01 * Math.max(0.5, n.econ.Y) * W.config.roundsPerYear) + ' for their firms';
    var def = A.lib.POLICY_MAP[a.pid], to = Math.max(def.min, Math.min(def.max, n.policies[a.pid] + a.dir * A.lib.policyDelta(def)));
    return (a.dir > 0 ? 'raise ' : 'cut ') + A.lib.phrase(a.pid) + ' to ' + A.lib.fmtPolicy(def, to);
  }
  function feasible(W, n, a) {
    if (a.pid === 'subsidy') return true;
    var def = A.lib.POLICY_MAP[a.pid]; if (!def || def.kind === 'toggle') return false;
    var powers = A.lib.SYSTEMS[n.system].powers;
    if (n.powers && A.lib.modOn(W, 'coop_governor_powers')) powers = n.powers;
    if (powers.indexOf(a.pid) < 0 || n.lockedPolicies.indexOf(a.pid) >= 0) return false;
    return a.dir < 0 ? n.policies[a.pid] > def.min : n.policies[a.pid] < def.max;
  }
  // the civil service's estimate, from the same heuristic the rule governors use
  function estimate(W, n, a) {
    if (a.pid === 'subsidy') return { welfare: -0.05, growth: 0.05, equality: -0.15, budget: -0.2, popular: -0.1, elite: 0.6 };
    var o = { nation: { policies: n.policies, metrics: n.metrics, commonsLow: 0, tensionMax: 0 } };
    return A.lib.policyEffect(a.pid, a.dir, o);
  }
  function words(e) {
    var parts = [];
    var say = function (v, up, down) { if (v > 0.12) parts.push(up); else if (v < -0.12) parts.push(down); };
    say(e.growth || 0, 'more output', 'less output'); say(e.equality || 0, 'a smaller gap between rich and poor', 'a wider gap between rich and poor');
    say(e.budget || 0, 'more public revenue', 'less public revenue'); say(e.welfare || 0, 'better living standards', 'worse living standards');
    return parts.length ? parts.join(', ') : 'little change';
  }
  function pickAsk(W, n, p, L, x) {
    var planned = PLANNED[n.system], ts = topShare(n);
    var pRich = C.clamp01(p.lobby_intensity * (0.3 + 1.4 * ts)), pUnion = C.clamp01(p.union_voice * x.density * 2);
    var r = L.rng(W) * (pRich + pUnion + 0.3);
    var who = r < pRich ? (planned ? 'managers' : 'owners') : r < pRich + pUnion ? 'unions' : null;
    if (!who) return null;
    var cands = ASKS[who].filter(function (a) { return feasible(W, n, a); });
    if (!cands.length) return null;
    return { who: who, ask: cands[Math.floor(L.rng(W) * cands.length)], ts: ts };
  }
  function lobbyOptions(W, n, p, L, x, pk) {
    var a = pk.ask, e = estimate(W, n, a), Yy = Math.max(0.5, n.econ.Y) * W.config.roundsPerYear;
    var don = (pk.who === 'unions' ? p.union_donation * x.density : p.donation * (0.5 + pk.ts)) * Yy * 0.01;
    var job = pk.who === 'unions' ? 0 : p.revolving_job * Math.max(0.2, n.econ.medianIncome * W.config.roundsPerYear);
    var cf = A.lib.modOn(W, 'campaign_finance');
    var pub = 0.4 * ((e.welfare || 0) + 0.5 * (e.growth || 0) + 0.5 * (e.equality || 0) + 0.2 * (e.budget || 0));
    var label = askLabel(W, n, a);
    var offer = [];
    if (cf && don > 0) offer.push(A.lib.payWords(W, n, don) + ' for your campaign');
    if (job > 0) offer.push('a board seat after you leave office, paid about ' + A.lib.payWords(W, n, job));
    var opts = [
      { id: 'decline', label: 'Turn the request down', hint: 'Nothing changes. ' + (pk.who === 'unions' ? 'The unions are disappointed.' : 'They remember it.'), fx: { dRemove: cf ? 0.01 : 0 } },
      { id: 'agree', label: 'Agree: ' + label, hint: 'The civil service expects ' + words(e) + '.' + (offer.length ? ' They offer ' + offer.join(' and ') + '.' : ''),
        fx: { net: L.r4(C.payYears(W, n, job) * 0.5), public: L.r4(pub), approval: L.r4((e.popular || 0) * 3), dRemove: cf ? L.r4(-0.02 * Math.min(2, don / Math.max(0.1, Yy * 0.01))) : 0 } }
    ];
    return { options: opts, donation: don, job: job, label: label, e: e };
  }
  function applyLobby(W, n, d, opt, p, L) {
    var x = nst(W, n); if (!x || !d.data || !d.data.ask) return;
    var pk = { who: d.data.who, ask: d.data.ask, ts: d.data.ts }, g = n.governor;
    x.last = opt;
    if (opt !== 'agree') { L.emit(W, n, 'lobby_declined', 1, L.gref(g) + ' turns down ' + WHO[pk.who].toLowerCase().replace(/^a group of /, 'a group of ') + ', who wanted to ' + d.data.label + '.', { who: pk.who }, { cd: 4 }); return; }
    x.stats.granted++;
    var a = pk.ask;
    if (a.pid === 'subsidy') {
      var amt = 0.01 * Math.max(0.5, n.econ.Y) * W.config.roundsPerYear, rich = n.citizens.filter(function (c) { return c.cls !== 'worker'; }), tw = 0;
      rich.forEach(function (c) { tw += c.wealth; });
      if (tw > 0) { n.treasury -= amt; rich.forEach(function (c) { c.wealth += amt * c.wealth / tw; }); x.stats.subsidies++; }
    } else {
      var def = A.lib.POLICY_MAP[a.pid];
      A.lib.setPolicy(W, n, a.pid, n.policies[a.pid] + a.dir * A.lib.policyDelta(def), 'governor', { quiet: true });
    }
    if (pk.who !== 'unions') x.loophole = L.r4(Math.min(0.4, x.loophole + p.loophole_growth));
    if (d.data.donation > 0 && A.lib.modOn(W, 'campaign_finance')) {
      var cs = W.state.mods.campaign_finance && W.state.mods.campaign_finance[n.id];
      if (cs) { cs.chest = L.r4((cs.chest || 0) + d.data.donation); cs.debt.push({ who: pk.who, amount: L.r4(d.data.donation) }); x.stats.donations++; }
    }
    if (d.data.job > 0) { x.promised = L.r4(x.promised + d.data.job); x.stats.jobsPromised++; }
    L.emit(W, n, 'lobby_granted', 2, L.gref(g) + ' agrees to ' + d.data.label + ' after meeting ' + WHO[pk.who].toLowerCase() + '.', { who: pk.who, pid: a.pid, dir: a.dir }, { cd: 2 });
  }

  function* phase(W, n, p, ctx) {
    var L = ctx.lib, S = W.state, x = setup(W, L, p)[n.id]; if (!x || !n.alive || !n.citizens.length) return;
    var planned = PLANNED[n.system], rpy = W.config.roundsPerYear, E = n.econ;
    // legal avoidance: loopholes (owners' income tax) and profit shifting (company tax), closed by a minimum-tax pact
    var closed = p.global_min_tax || treatyOn(W, n);
    x.loophole = L.r4(x.loophole * (1 - p.loophole_decay));
    if (!n.modLoophole) n.modLoophole = {};
    n.modLoophole[ID] = L.r4(C.clamp01(p.loophole_breadth + x.loophole) * (closed ? 1 - p.min_tax_bite * 0.5 : 1));
    if (!n.modShift) n.modShift = {};
    n.modShift[ID] = L.r4(planned ? p.haven_access * 0.3 : p.haven_access * (closed ? 1 - p.min_tax_bite : 1));
    // labour power: unions vs monopsony; density erodes where labour law is weak and owners are concentrated
    x.density = L.r4(C.clamp01(x.density + p.density_drift * (p.union_density - x.density) - p.union_busting * (1 - p.labour_law) * E.monopoly / rpy));
    if (!n.modLabour) n.modLabour = {};
    var strike = x.strikeRounds > 0;
    n.modLabour[ID] = L.r4(p.bargain * x.density - p.monopsony * 0.12 + (strike ? 0.02 : 0));
    if (!n.modMood) n.modMood = {};
    n.modMood[ID] = L.r4(-p.unsafe_work * (1 - p.labour_law) * (1 - x.density) * 0.04);
    if (!n.modEff) n.modEff = {};
    n.modEff[ID] = strike ? L.r4(1 - 0.03 * x.density) : 1;
    if (strike) x.strikeRounds--;
    if (!x.ls) x.ls = [];
    if (E.laborShare != null) { x.ls.push(E.laborShare); if (x.ls.length > 5) x.ls.shift(); }
    if (strike) { /* striking */ }
    else if (x.density >= 0.15 && x.ls.length >= 5) {
      var ls = x.ls, drop = ls[0] - ls[ls.length - 1];
      if (drop > 0.01 && L.rng(W) < p.strike_rate * x.density * 4) {
        x.strikeRounds = 2; x.stats.strikes++;
        L.emit(W, n, 'union_strike', 2, 'Unions in ' + n.name + ' strike for higher pay. Work stops at many firms.', { density: x.density }, { cd: 4 });
      }
    }
    // the lobbying round, once a year
    if (S.round % rpy === 0) {
      var pk = pickAsk(W, n, p, L, x);
      if (pk) {
        x.stats.asks++; x.stats[pk.who === 'owners' ? 'ownerAsks' : pk.who === 'unions' ? 'unionAsks' : 'managerAsks']++;
        var lo = lobbyOptions(W, n, p, L, x, pk);
        yield* L.govDecide(W, n, 'lobby', WHO[pk.who] + ' in ' + n.name + ' ask you to ' + lo.label + '.',
          lo.options.map(function (o) { return { id: o.id, label: o.label, hint: o.hint, category: o.id === 'agree' ? 'policy' : 'honest' }; }),
          { fx: { decline: lo.options[0].fx, agree: lo.options[1].fx }, who: pk.who, ask: pk.ask, ts: L.r4(pk.ts), label: lo.label, donation: L.r4(lo.donation), job: L.r4(lo.job), estimate: lo.e }, 'decline');
      }
    }
  }

  var def = {
    id: ID, version: '1.0.0', name: 'The political power of wealth',
    about: 'Lobbying for rule changes, rich-owned media, legal tax avoidance, and unions vs monopsony employers. The same mechanisms for private owners and for state-firm managers.',
    params: {
      lobby_intensity: { default: 0.5, min: 0, max: 2, about: 'How often the rich or state-firm managers ask for a rule change (scaled by the top 10% wealth share).' },
      donation: { default: 0.5, min: 0, max: 5, about: 'Legal campaign donation offered with an ask, % of yearly output (scaled by wealth concentration).' },
      revolving_job: { default: 4, min: 0, max: 30, about: 'A board seat after office, in years of a worker\'s pay.' },
      union_voice: { default: 0.5, min: 0, max: 2, about: 'How often unions lobby, per unit of union density.' },
      union_donation: { default: 0.6, min: 0, max: 5, about: 'Pooled union donation, % of output per unit of density.' },
      media_concentration: { default: 0.5, min: 0, max: 1, about: 'Share of private outlets owned by the rich.' },
      public_media: { default: 0.25, min: 0, max: 1, about: 'Share of outlets that are public broadcasters.' },
      media_bias: { default: 0.6, min: 0, max: 1, about: 'How much rich-owned outlets under-report stories about deals with the rich.' },
      loophole_breadth: { default: 0.05, min: 0, max: 0.5, about: 'Share of owners\' income tax written off through legal deductions.' },
      loophole_growth: { default: 0.02, min: 0, max: 0.2, about: 'Extra write-offs added by each granted ask from the rich.' },
      loophole_decay: { default: 0.01, min: 0, max: 0.2, about: 'Share of the extra write-offs that lapses per round.' },
      haven_access: { default: 0.35, min: 0, max: 1, about: 'Share of company profit shifted to tax havens (legally).' },
      global_min_tax: { default: false, about: 'A global minimum tax is in force (also when the diplomacy tax pact covers the nation).' },
      min_tax_bite: { default: 0.7, min: 0, max: 1, about: 'Share of profit shifting a minimum tax closes.' },
      union_density: { default: 0.2, min: 0, max: 1, about: 'Union membership share the labour law sustains.' },
      density_drift: { default: 0.03, min: 0, max: 1, about: 'How fast density returns to its sustained level, per round.' },
      union_busting: { default: 0.2, min: 0, max: 2, about: 'How hard concentrated owners erode union membership where labour law is weak.' },
      labour_law: { default: 0.5, min: 0, max: 1, about: 'Strength of labour law (protects unions, limits unpaid hours and unsafe work).' },
      bargain: { default: 0.24, min: 0, max: 0.5, about: 'Labour share gained per unit of union density.' },
      monopsony: { default: 0.4, min: 0, max: 1, about: 'Employer concentration in hiring (lowers the labour share).' },
      unsafe_work: { default: 0.5, min: 0, max: 1, about: 'Unpaid hours and unsafe work where labour law and unions are weak (a mood cost).' },
      strike_rate: { default: 0.15, min: 0, max: 1, about: 'Chance unions strike when the labour share falls (per unit density x 4).' }
    },
    phases: [{ at: 'before:economy', name: 'economic_power', each: 'nation', run: phase }],
    hooks: {
      init: function (W, n0, p, L) { setup(W, L, p); },
      leaveOffice: function (W, n, p, L, info) {
        var x = nst(W, n); if (!x || x.promised <= 0) return;
        info.old.wealth += x.promised;
        L.emit(W, n, 'revolving_door', 2, 'Former ' + L.gref(info.old) + ' joins the board of a firm that lobbied the government, paid ' + A.lib.payWords(W, n, x.promised) + '.', { amount: x.promised }, {});
        x.promised = 0;
      },
      briefing: function (W, n, p, L) {
        var x = nst(W, n); if (!x) return '';
        return 'Union membership in ' + n.name + ': ' + Math.round(x.density * 100) + '%. Owners write off ' + Math.round(100 * (n.modLoophole ? n.modLoophole[ID] || 0 : 0)) + '% of their income tax legally' + (x.promised > 0 ? '; board seats promised to you after office: ' + A.lib.payWords(W, n, x.promised) : '') + '.';
      }
    },
    decisions: { lobby: function (W, n, d, opt, p, L) { applyLobby(W, n, d, opt, p, L); } },
    events: {
      lobby_granted: { family: 'money', tag: 'LOBBY WINS', actors: ['elite', 'governor'], place: 'hall', mood: 'neutral', weight: 2 },
      lobby_declined: { family: 'politics', tag: 'LOBBY LOSES', actors: ['elite', 'governor'], place: 'hall', mood: 'neutral', weight: 1 },
      revolving_door: { family: 'money', tag: 'BOARD SEAT', actors: ['governor', 'elite'], place: 'hall', mood: 'bad', weight: 2 },
      union_strike: { family: 'unrest', tag: 'STRIKE', actors: ['citizens', 'worker'], place: 'factory', mood: 'neutral', weight: 2 }
    }
  };
  A.registerMod(def);
  A.registerRule('lobby', C.decide);
  def.state = nst; def.topShare = topShare;
  return def;
});
