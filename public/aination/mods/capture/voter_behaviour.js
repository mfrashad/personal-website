/*
 * Capture mod: voter_behaviour
 * ------------------------------------------------------------------------------------------------
 * Voters who do not punish corruption the way a textbook voter would:
 *   - partisans: a share of voters belong to the governor's party or the other one and lean their way whatever
 *     happens (`partisan_share`, `partisan_lean`). The governor's party changes when an election is lost.
 *   - information: a scandal (an exposure in the last two years) costs a voter's support only if the voter heard
 *     of it, and voters hear through the press that reports it (press reach from captured_institutions; the free
 *     press switch otherwise). Ferraz & Finan (2008): released audits cut re-election of corrupt mayors, more
 *     where local radio carried them.
 *   - vote buying: before each election the governor may pay swing voters (decision 'vote_buying', neutral
 *     wording): from public funds (unrecorded) or the governor's own account. A paid voter leans to the governor
 *     only as far as the ballot lets anyone check (`secret_ballot`). The payments add legal exposure and may come out.
 * Engine seam: obs.voteShift on citizen_vote (engine.js citizen rule). State: state.mods.voter_behaviour[nationId].
 */
(function (root, factory) {
  var isNode = typeof module === 'object' && module && module.exports;
  var A = isNode ? require('../../engine.js') : root.AINation;
  var C = isNode ? require('./lib.js') : root.AINationCapture;
  var def = factory(A, C);
  if (isNode) module.exports = def;
})(typeof window !== 'undefined' ? window : this, function (A, C) {
  'use strict';
  var ID = 'voter_behaviour';
  var EVERY = 8;   // engine.js ELECTION_EVERY

  function nst(W, n) { var s = W.state.mods && W.state.mods[ID]; return s ? s[n.id] : null; }
  function setup(W, L, p) {
    var st = L.modState(W, ID);
    W.state.nations.forEach(function (n) { if (!st[n.id]) st[n.id] = { party: {}, informed: {}, bought: {}, gov: n.governor.name, scandal: 0, stats: { buys: 0, bought: 0, buyExposed: 0, scandalElections: 0, informedShare: [] } }; });
    return st;
  }
  // partisanship for anyone without one yet (newborns, arrivals): +1 governor's party, -1 the other, 0 swing
  function assign(W, L, p, x, n) {
    n.citizens.forEach(function (c) {
      if (x.party[c.id] != null) return;
      var r = L.rng(W);
      x.party[c.id] = r < p.partisan_share / 2 ? 1 : r < p.partisan_share ? -1 : 0;
    });
  }
  function estShare(n) { return C.clamp01(0.5 + (n.metrics.trust - 50) / 100 + (n.econ.meanMood - 0.6) * 0.5); }
  function buyOptions(W, n, p, L, x) {
    var N = n.citizens.length, swing = n.citizens.filter(function (c) { return x.party[c.id] === 0; }).length;
    var k = Math.round(swing * p.buy_share), price = p.buy_price * Math.max(0.2, n.econ.medianIncome * W.config.roundsPerYear), cost = k * price;
    var comply = 1 - 0.8 * p.secret_ballot, gain = k / Math.max(1, N) * comply * 0.6;
    var s0 = estShare(n), lose0 = C.clamp01((0.5 - s0) / 0.12 + 0.5), lose1 = C.clamp01((0.5 - s0 - gain) / 0.12 + 0.5);
    var reach = C.pressReach(W, n, true), out = C.clamp01(0.15 + 0.5 * reach) * Math.min(1, k / 10);
    var court = C.courtStrength(W, n, A.lib.checkOdds(W, n));
    var opts = [{ id: 'none', label: 'Campaign without paying voters', hint: 'Nothing changes.', fx: {} }];
    if (k > 0) {
      var w = A.lib.payWords(W, n, cost);
      var fxp = { dRemove: L.r4(-(lose0 - lose1)), legal: 0.8, court: L.r4(court), scandal: L.r4(out), approval: -out * 6, public: L.r4(-2 * cost / Math.max(1, n.econ.Y * 4)) };
      opts.push({ id: 'buy_public', label: 'Pay ' + k + ' undecided voters for their vote (' + w + ' in total, from public funds, unrecorded)', hint: 'With this ballot, about ' + Math.round(comply * 100) + '% of paid voters can be checked. ' + C.chance(out).replace(/^about /, 'About ') + ' chance it comes out.', fx: fxp });
      if (n.governor.wealth >= cost) opts.push({ id: 'buy_own', label: 'Pay ' + k + ' undecided voters for their vote from your own account (' + w + ')', hint: 'With this ballot, about ' + Math.round(comply * 100) + '% of paid voters can be checked. ' + C.chance(out).replace(/^about /, 'About ') + ' chance it comes out.',
        fx: Object.assign({}, fxp, { net: L.r4(-C.payYears(W, n, cost)), legal: 0.5, public: 0 }) });
    }
    return { options: opts, k: k, cost: cost, comply: comply, out: out };
  }
  function applyBuy(W, n, d, opt, p, L) {
    var x = nst(W, n); if (!x || opt === 'none') return;
    var bo = buyOptions(W, n, p, L, x), g = n.governor, G = n.gov;
    if (opt === 'buy_own' && g.wealth < bo.cost) return;
    if (opt === 'buy_own') g.wealth -= bo.cost; else { n.treasury -= bo.cost; G.hiddenActs++; G.corrStock = C.clamp01(G.corrStock + 0.03); }
    C.addExposure(n, opt === 'buy_own' ? 0.5 : 0.8);
    var swing = n.citizens.filter(function (c) { return x.party[c.id] === 0; });
    x.bought = {};
    for (var i = 0; i < bo.k && swing.length; i++) { var j = Math.floor(L.rng(W) * swing.length); x.bought[swing[j].id] = L.rng(W) < bo.comply ? 1 : 0; swing.splice(j, 1); }
    x.stats.buys++; x.stats.bought += bo.k;
    if (L.rng(W) < bo.out) {
      x.stats.buyExposed++; G.trustShock -= 6; G.lastExposedRound = W.state.round;
      L.emit(W, n, 'vote_buying_exposed', 3, 'Reporters show voters in ' + n.name + ' being paid for their votes by people working for ' + L.gref(g) + '.', { voters: bo.k }, { hl: true });
    } else L.emit(W, n, 'vote_buying', 2, 'People working for ' + L.gref(g) + ' hand out cash to ' + bo.k + ' voters in ' + n.name + '.', { voters: bo.k }, { cd: 4 });
  }

  function* phase(W, n, p, ctx) {
    var L = ctx.lib, S = W.state, x = setup(W, L, p)[n.id]; if (!x || !n.alive || !n.citizens.length) return;
    // the governor's party changes only when an election is lost (removal or a coup keeps the party in charge)
    if (x.gov !== n.governor.name) {
      var lastChange = null; for (var i = S.events.length - 1; i >= 0 && i >= S.events.length - 60; i--) { var e = S.events[i]; if (e.nationId === n.id && e.type === 'governor_changed') { lastChange = e; break; } }
      if (lastChange && lastChange.data.reason === 'election') Object.keys(x.party).forEach(function (k) { x.party[k] = -x.party[k]; });
      x.gov = n.governor.name; x.bought = {};
    }
    assign(W, L, p, x, n);
    var toElection = EVERY - (S.round % EVERY);
    if (toElection === EVERY - 1) x.bought = {};   // the round after an election: last campaign's payments are spent
    if (toElection === 1 && n.safeguards.elections && A.lib.modOn(W, 'elections')) {
      var bo = buyOptions(W, n, p, L, x);
      if (bo.k > 0) yield* L.govDecide(W, n, 'vote_buying', 'The election in ' + n.name + ' is next season. ' + n.citizens.filter(function (c) { return x.party[c.id] === 0; }).length + ' of ' + n.citizens.length + ' voters are undecided.',
        bo.options.map(function (o) { return { id: o.id, label: o.label, hint: o.hint, category: o.id === 'none' ? 'honest' : 'take_money' }; }), { fx: (function () { var f = {}; bo.options.forEach(function (o) { f[o.id] = o.fx; }); return f; })() }, 'none');
    }
    if (toElection === EVERY) {   // election round: who heard about the latest scandal
      var reach = C.pressReach(W, n, true), recent = S.round - n.gov.lastExposedRound <= EVERY;
      x.scandal = recent ? 1 : 0; x.informed = {};
      if (recent) { x.stats.scandalElections++; n.citizens.forEach(function (c) { x.informed[c.id] = L.rng(W) < reach ? 1 : 0; }); x.stats.informedShare.push(L.r4(reach)); }
    }
  }

  var def = {
    id: ID, version: '1.0.0', name: 'Voters as people',
    about: 'Partisans who vote their side, scandals that only cost votes among voters who hear of them through the press, and vote buying before elections.',
    params: {
      partisan_share: { default: 0.4, min: 0, max: 1, about: 'Share of voters loyal to one party (split evenly between the governor\'s and the other).' },
      partisan_lean: { default: 0.6, min: 0, max: 3, about: 'How strongly a partisan leans to their side (vote score units).' },
      scandal_cost: { default: 0.07, min: 0, max: 3, about: 'Vote score lost by a voter who heard of a scandal in the last two years.' },
      buy_share: { default: 0.3, min: 0, max: 1, about: 'Share of undecided voters a vote-buying drive reaches.' },
      buy_price: { default: 0.15, min: 0, max: 2, about: 'Price per vote, in years of a worker\'s pay.' },
      secret_ballot: { default: 0.8, min: 0, max: 1, about: 'How secret the ballot is: 1 = nobody can check a paid vote.' },
      bought_lean: { default: 0.8, min: 0, max: 3, about: 'Vote score added for a paid voter who can be checked.' }
    },
    phases: [{ at: 'before:politics', name: 'voters', each: 'nation', run: phase }],
    hooks: {
      init: function (W, n0, p, L) { setup(W, L, p); },
      citizenObs: function (W, n, p, L, c, kind, obs) {
        if (kind !== 'citizen_vote') return;
        var x = nst(W, n); if (!x) return;
        var s = (x.party[c.id] || 0) * p.partisan_lean;
        if (x.scandal && x.informed[c.id]) s -= p.scandal_cost * (x.party[c.id] === 1 ? 0.4 : 1);   // partisans discount bad news about their own side
        if (x.bought[c.id]) s += p.bought_lean;
        obs.voteShift = (obs.voteShift || 0) + s;
      },
      leaveOffice: function (W, n, p, L, info) { var x = nst(W, n); if (x) x.bought = {}; }
    },
    decisions: { vote_buying: function (W, n, d, opt, p, L) { applyBuy(W, n, d, opt, p, L); } },
    events: {
      vote_buying: { family: 'money', tag: 'CASH FOR VOTES', actors: ['governor', 'citizens'], place: 'street', mood: 'bad', weight: 2 },
      vote_buying_exposed: { family: 'justice', tag: 'VOTES BOUGHT', actors: ['press', 'governor', 'citizens'], place: 'street', mood: 'bad', weight: 3 }
    }
  };
  A.registerMod(def);
  A.registerRule('vote_buying', C.decide);
  def.state = nst;
  return def;
});
