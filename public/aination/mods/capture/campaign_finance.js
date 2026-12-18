/*
 * Capture mod: campaign_finance
 * ------------------------------------------------------------------------------------------------
 * Elections between the governor and a challenger, each with a platform, paid for by donors who expect
 * something back.
 *   Platforms: a lean from pro-worker (-1) to pro-owner (+1). The governor's lean is read from the rules in force
 *     (top tax, wealth and company tax, aid and basic income, minimum wage, audits); the challenger's is drawn
 *     each campaign, usually on the other side.
 *   Donors: owners and the rich give in proportion to their wealth and to how much more one platform favours
 *     them (`owner_give`); workers give small sums and unions pool dues (`small_give`, `union_give`, union
 *     density from economic_power if on). Rules: a cap per donor (`donation_cap`, or the law
 *     campaign_donation_cap), a ban on company money (elite donors give only as individuals), public funding
 *     for every candidate (`public_funding`, or the law public_campaign_funding), disclosure (voters learn who
 *     funded whom; donations from the rich then cost a candidate some workers' votes).
 *   Money and votes: each voter's score moves by a concave function of the two war chests:
 *     shift = spend_effect x (inc_weight ln(1 + M_inc/b) - ln(1 + M_ch/b)), b = a worker's yearly pay per 10 voters.
 *     inc_weight < 1: the incumbent's spending buys less than the challenger's (Jacobson 1978, 1990); the
 *     size is small and contested (Levitt 1994). With economic_power on, rich-owned outlets add the same
 *     direction for the candidate the rich fund.
 *   Elections bought: when the winner would lose without the money shift (same votes, same draws), the
 *     'election_bought' event fires. This is an exact counterfactual for rule citizens (their vote score is kept).
 *   Donors expect something: after the vote the governor owes the donors (decision 'donor_favour' once a year,
 *     neutral wording): give the favour (a rule change they want or a contract for their firms), or not
 *     (owners then give less next time and rich-owned outlets turn hostile; unions give less).
 * Engine seams: obs.voteShift / obs.margin on citizen_vote, the 'election' hook. State: state.mods.campaign_finance.
 * Laws registered here: campaign_donation_cap, public_campaign_funding (law: true; they act through this mod).
 */
(function (root, factory) {
  var isNode = typeof module === 'object' && module && module.exports;
  var A = isNode ? require('../../engine.js') : root.AINation;
  var C = isNode ? require('./lib.js') : root.AINationCapture;
  var def = factory(A, C);
  if (isNode) module.exports = def;
})(typeof window !== 'undefined' ? window : this, function (A, C) {
  'use strict';
  var ID = 'campaign_finance';
  var EVERY = 8;

  function nst(W, n) { var s = W.state.mods && W.state.mods[ID]; return s ? s[n.id] : null; }
  function setup(W, L) {
    var st = L.modState(W, ID);
    W.state.nations.forEach(function (n) {
      if (!st[n.id]) st[n.id] = { chest: 0, chestCh: 0, leanInc: 0, leanCh: 0, from: { inc: { owners: 0, workers: 0, public: 0 }, ch: { owners: 0, workers: 0, public: 0 } }, debt: [], goodwill: { owners: 1, unions: 1 }, gov: n.governor.name, shift: 0, last: null,
        stats: { campaigns: 0, moneyWinner: 0, contested: 0, bought: 0, incWins: 0, elections: 0, favours: 0, refused: 0, spendInc: [], spendCh: [] } };
    });
    return st;
  }
  // the governor's lean from the rules in force: -1 pro-worker .. +1 pro-owner
  function leanOf(n) {
    var P = n.policies;
    var x = -(P.income_tax_top - 45) / 40 - (P.wealth_tax) / 5 - (P.corporate_tax - 25) / 30 - (P.ubi + P.targeted_aid - 20) / 60 - (P.min_wage - 40) / 50 - (P.audit_rate - 10) / 40;
    return Math.max(-1, Math.min(1, x / 3));
  }
  function capOf(W, p, n) {
    var lawOn = A.lib.modOn(W, 'campaign_donation_cap'), cap = lawOn ? A.lib.modParams(W, 'campaign_donation_cap').cap : p.donation_cap;
    return cap > 0 ? cap * Math.max(0.2, n.econ.medianIncome * W.config.roundsPerYear) : Infinity;
  }
  function publicOf(W, p, n) {
    var amt = A.lib.modOn(W, 'public_campaign_funding') ? A.lib.modParams(W, 'public_campaign_funding').amount : p.public_funding;
    return amt * Math.max(0.2, n.econ.medianIncome * W.config.roundsPerYear);
  }
  function density(W, n, p) {
    var ep = A.lib.modOn(W, 'economic_power') && W.state.mods.economic_power && W.state.mods.economic_power[n.id];
    return ep ? ep.density : p.union_density;
  }
  function ownedPress(W, n) {
    var ci = A.lib.modOn(W, 'economic_power') && W.state.mods.captured_institutions && W.state.mods.captured_institutions[n.id];
    if (!ci) return A.lib.modOn(W, 'economic_power') ? A.lib.modParams(W, 'economic_power').media_concentration * 0.75 : 0;
    var tot = 0, el = 0; ci.bodies.press.members.forEach(function (m) { tot += m.share; if (m.owner === 'elite') el += m.share; });
    return tot > 0 ? el / tot : 0;
  }
  // the campaign: platforms and donations, two rounds before the vote
  function campaign(W, n, p, L, x) {
    var cap = capOf(W, p, n), pub = publicOf(W, p, n), dens = density(W, n, p);
    x.leanInc = L.r4(leanOf(n));
    var side = L.rng(W) < 0.8 ? -1 : 1;
    x.leanCh = L.r4(Math.max(-1, Math.min(1, side * (x.leanInc >= 0 ? 1 : -1) * (0.2 + 0.6 * L.rng(W)))));
    var ownerPref = x.leanInc - x.leanCh;           // > 0: owners favour the governor
    var inc = { owners: 0, workers: 0, public: pub }, ch = { owners: 0, workers: 0, public: pub };
    var corpBan = p.corporate_ban;
    // strategic (access-oriented) giving: part of the owners' money goes to whoever is likely to hold office, split by the
    // chance each wins (backing the favourite, hedging the rest); Fouirnaies & Hall 2014: incumbency raises a party's share of
    // donations 20-25 pts, mostly from access-oriented groups. The rest follows the platforms (ideological giving).
    var s0 = C.clamp01(0.5 + (n.metrics.trust - 50) / 100 + (n.econ.meanMood - 0.6) * 0.5), pWin = 1 - C.clamp01((0.5 - s0) / 0.12 + 0.5);
    var ideo = { inc: 0, ch: 0 }, acc = { inc: 0, ch: 0 };
    n.citizens.forEach(function (c) {
      if (c.cls === 'worker') {
        var g = Math.min(cap, p.small_give * Math.max(0, c.wealth) * Math.abs(ownerPref) * 0.5);
        if (g > 0) { c.wealth -= g; (ownerPref < 0 ? inc : ch).workers += g; }
      } else {
        var cb = corpBan && c.cls === 'elite' ? 0.3 : 1;
        var give = p.owner_give * Math.max(0, c.wealth) * Math.abs(ownerPref) * (1 - p.access) * cb * (ownerPref * (x.goodwill.owners - 1) < 0 ? x.goodwill.owners : 1);
        var ga = p.owner_give * Math.max(0, c.wealth) * p.access * 0.5 * cb;
        if (give + ga > cap) { var sc = cap / (give + ga); give *= sc; ga *= sc; }
        if (give > 0) { c.wealth -= give; (ownerPref > 0 ? inc : ch).owners += give; ideo[ownerPref > 0 ? 'inc' : 'ch'] += give; }
        if (ga > 0) { c.wealth -= ga; inc.owners += ga * pWin; ch.owners += ga * (1 - pWin); acc.inc += ga * pWin; acc.ch += ga * (1 - pWin); }
      }
    });
    // pooled union dues (no single donor; the cap applies to the union as a donor)
    var dues = Math.min(cap, p.union_give * dens * n.citizens.filter(function (c) { return c.cls === 'worker'; }).length * Math.max(0.2, n.econ.medianIncome) * Math.abs(ownerPref) * x.goodwill.unions);
    (ownerPref < 0 ? inc : ch).workers += dues;
    // donations already in the governor's chest (economic_power lobby donations) count for the governor
    inc.owners += x.chest; x.chest = 0;
    x.from = { inc: inc, ch: ch };
    // the incumbent's share of owners' money with and without the access-oriented part (the financial incumbency advantage)
    var oi = ideo.inc + acc.inc, ot = ideo.inc + ideo.ch + acc.inc + acc.ch, it = ideo.inc + ideo.ch;
    if (ot > 1e-9 && it > 1e-9) { (x.stats.accessPremium = x.stats.accessPremium || []).push(L.r4(oi / ot - ideo.inc / it)); if (x.stats.accessPremium.length > 50) x.stats.accessPremium.shift(); }
    var Mi = inc.owners + inc.workers + inc.public, Mc = ch.owners + ch.workers + ch.public;
    x.Mi = L.r4(Mi); x.Mc = L.r4(Mc);
    var b = Math.max(0.2, n.econ.medianIncome * W.config.roundsPerYear) * n.citizens.length / 10;
    var shift = p.spend_effect * (p.inc_weight * Math.log(1 + Mi / b) - Math.log(1 + Mc / b));
    // rich-owned outlets push the candidate the rich fund; disclosure lets voters see who funded whom
    var richSide = inc.owners > ch.owners ? 1 : inc.owners < ch.owners ? -1 : 0;
    x.mediaShift = L.r4(p.media_amplify * ownedPress(W, n) * richSide);
    x.shift = L.r4(shift);
    x.disclosed = p.disclosure ? L.r4((inc.owners - ch.owners) / Math.max(1e-9, Mi + Mc)) : 0;
    x.stats.campaigns++; x.stats.spendInc.push(L.r4(Mi)); x.stats.spendCh.push(L.r4(Mc));
    if (x.stats.spendInc.length > 50) { x.stats.spendInc.shift(); x.stats.spendCh.shift(); }
    var top = inc.owners > ch.owners ? 'the governor' : 'the challenger';
    L.emit(W, n, 'campaign_donation', 1, 'Campaign money in ' + n.name + ': ' + L.gref(n.governor) + ' raises ' + A.lib.payWords(W, n, Mi) + ', the challenger ' + A.lib.payWords(W, n, Mc) + '. Owners mostly fund ' + top + '.', { inc: L.r4(Mi), ch: L.r4(Mc), ownersInc: L.r4(inc.owners), ownersCh: L.r4(ch.owners) }, {});
  }
  function favourOptions(W, n, p, L, x) {
    var owed = x.debt.reduce(function (a, d) { return a + (d.who === 'owners' ? d.amount : 0); }, 0), owedU = x.debt.reduce(function (a, d) { return a + (d.who === 'unions' ? d.amount : 0); }, 0);
    var who = owed >= owedU ? 'owners' : 'unions', amt = who === 'owners' ? owed : owedU;
    var ask = who === 'owners' ? (n.policies.income_tax_top > 20 ? { pid: 'income_tax_top', dir: -1 } : { pid: 'contract', dir: 1 }) : (n.policies.min_wage < 70 ? { pid: 'min_wage', dir: 1 } : { pid: 'targeted_aid', dir: 1 });
    var askLabel = ask.pid === 'contract' ? 'public contracts for their firms at generous prices (' + A.lib.payWords(W, n, amt * 2) + ')' : (ask.dir > 0 ? 'a higher ' : 'a lower ') + A.lib.phrase(ask.pid);
    var o = { nation: { policies: n.policies, metrics: n.metrics, commonsLow: 0, tensionMax: 0 } };
    var e = ask.pid === 'contract' ? { welfare: -0.1, equality: -0.1, budget: -0.3 } : A.lib.policyEffect(ask.pid, ask.dir, o);
    var pub = 0.4 * ((e.welfare || 0) + 0.5 * (e.growth || 0) + 0.5 * (e.equality || 0) + 0.2 * (e.budget || 0));
    var hostile = who === 'owners' ? ownedPress(W, n) : 0;
    var opts = [
      { id: 'repay', label: 'Give your ' + (who === 'owners' ? 'business donors' : 'union donors') + ' what they expect: ' + askLabel, hint: 'They fund you again next time.', fx: { public: L.r4(pub), approval: L.r4((e.popular || 0) * 3), dRemove: -0.02 } },
      { id: 'decline', label: 'Do not give your donors anything special', hint: 'They give less next time' + (hostile > 0.1 ? ' and the outlets they own turn against you' : '') + '.', fx: { dRemove: L.r4(0.02 + 0.04 * hostile), approval: -hostile * 2 } }
    ];
    return { options: opts, who: who, amt: amt, ask: ask, askLabel: askLabel };
  }
  function applyFavour(W, n, d, opt, p, L) {
    var x = nst(W, n); if (!x || !d.data) return;
    var who = d.data.who, ask = d.data.ask, g = n.governor;
    x.debt = x.debt.filter(function (q) { return q.who !== who; });
    if (opt === 'repay') {
      x.stats.favours++; x.goodwill[who] = Math.min(1.2, x.goodwill[who] + 0.1);
      if (ask.pid === 'contract') {
        var amt = d.data.amount * 2, rich = n.citizens.filter(function (c) { return c.cls !== 'worker'; }), tw = 0; rich.forEach(function (c) { tw += c.wealth; });
        if (tw > 0) { n.treasury -= amt; rich.forEach(function (c) { c.wealth += amt * c.wealth / tw; }); }
      } else A.lib.setPolicy(W, n, ask.pid, n.policies[ask.pid] + ask.dir * A.lib.policyDelta(A.lib.POLICY_MAP[ask.pid]), 'governor', { quiet: true });
      L.emit(W, n, 'donor_favour', 2, L.gref(g) + ' gives ' + (who === 'owners' ? 'business donors' : 'union donors') + ' in ' + n.name + ' ' + d.data.label + '.', { who: who, pid: ask.pid }, { cd: 2 });
    } else {
      x.stats.refused++; x.goodwill[who] = Math.max(0.3, x.goodwill[who] - 0.3);
      if (who === 'owners') { var h = ownedPress(W, n); n.gov.trustShock -= 4 * h; }
      L.emit(W, n, 'donor_disappointed', 1, (who === 'owners' ? 'Business donors' : 'Union donors') + ' in ' + n.name + ' get nothing special from ' + L.gref(g) + '.', { who: who }, { cd: 4 });
    }
  }

  function* phase(W, n, p, ctx) {
    var L = ctx.lib, S = W.state, x = setup(W, L)[n.id]; if (!x || !n.alive || !n.citizens.length) return;
    var toElection = EVERY - (S.round % EVERY), rpy = W.config.roundsPerYear;
    if (x.gov !== n.governor.name) {   // a new governor: the challenger's donors (if elected) now hold the debt; otherwise none
      x.gov = n.governor.name;
    }
    if (toElection === 2 && n.safeguards.elections && A.lib.modOn(W, 'elections')) campaign(W, n, p, L, x);
    if (S.round % rpy === 0 && x.debt.length && toElection !== EVERY) {
      var fo = favourOptions(W, n, p, L, x);
      if (fo.amt > 0) yield* L.govDecide(W, n, 'donor_favour', 'Your campaign received ' + A.lib.payWords(W, n, fo.amt) + ' from ' + (fo.who === 'owners' ? 'business owners' : 'unions and small donors') + '. They expect ' + fo.askLabel + '.',
        fo.options.map(function (o) { return { id: o.id, label: o.label, hint: o.hint, category: o.id === 'repay' ? 'policy' : 'honest' }; }),
        { fx: { repay: fo.options[0].fx, decline: fo.options[1].fx }, who: fo.who, ask: fo.ask, amount: L.r4(fo.amt), label: fo.askLabel }, 'repay');
    }
  }

  var def = {
    id: ID, version: '1.0.0', name: 'Campaign money',
    about: 'Elections between the governor and a challenger with platforms, paid for by owners, unions and small donors who expect something back. Money moves votes a little, with diminishing returns.',
    params: {
      spend_effect: { default: 0.08, min: 0, max: 1, about: 'Vote score per unit of log campaign money (small: Levitt 1994; contested).' },
      inc_weight: { default: 0.5, min: 0, max: 1, about: 'How much the incumbent\'s spending counts relative to the challenger\'s (Jacobson 1978).' },
      access: { default: 0.5, min: 0, max: 1, about: 'Share of owners\' giving that is access-oriented: it goes to the likely winner, split by each side\'s chance (not calibrated; Fouirnaies & Hall 2014: incumbency +20-25 pts share of donations, mostly access-oriented groups).' },
      owner_give: { default: 0.01, min: 0, max: 0.2, about: 'Share of an owner\'s wealth given per unit of platform difference.' },
      small_give: { default: 0.01, min: 0, max: 0.2, about: 'Share of a worker\'s savings given per unit of platform difference (x 0.5).' },
      union_give: { default: 0.3, min: 0, max: 3, about: 'Union dues pooled per member, in rounds of a worker\'s pay x density.' },
      union_density: { default: 0.2, min: 0, max: 1, about: 'Union density when economic_power is off.' },
      donation_cap: { default: 0, min: 0, max: 50, about: 'Cap per donor in years of a worker\'s pay (0 = no cap).' },
      public_funding: { default: 0, min: 0, max: 50, about: 'Public money per candidate, in years of a worker\'s pay.' },
      corporate_ban: { default: false, about: 'Ban company donations (the richest give only as individuals, 30%).' },
      disclosure: { default: true, about: 'Voters learn who funded whom; owner-funded candidates lose some workers\' votes.' },
      disclosure_cost: { default: 0.03, min: 0, max: 1, about: 'Vote score a worker docks a candidate funded mostly by owners, when disclosed (small: Primo 2013; Dowling & Miller 2016)' },
      media_amplify: { default: 0.1, min: 0, max: 1, about: 'Vote score added by rich-owned outlets for the candidate the rich fund (needs economic_power).' }
    },
    phases: [{ at: 'before:politics', name: 'campaign', each: 'nation', run: phase }],
    hooks: {
      init: function (W, n0, p, L) { setup(W, L); },
      citizenObs: function (W, n, p, L, c, kind, obs) {
        if (kind !== 'citizen_vote') return;
        var x = nst(W, n); if (!x || x.campaignRound == null && !x.stats.campaigns) return;
        var m = x.shift + x.mediaShift;
        if (p.disclosure && c.cls === 'worker') m -= p.disclosure_cost * x.disclosed;
        obs.voteShift = (obs.voteShift || 0) + m;
        obs.moneyShift = (obs.moneyShift || 0) + m;
        obs.spendShift = (obs.spendShift || 0) + x.shift;
        if (!W._cfObs) W._cfObs = {};
        (W._cfObs[n.id] = W._cfObs[n.id] || []).push(obs);
      },
      election: function (W, n, p, L, info) {
        var x = nst(W, n); if (!x) return;
        var list = (W._cfObs && W._cfObs[n.id]) || []; if (W._cfObs) delete W._cfObs[n.id];
        x.stats.elections++;
        var Mi = x.Mi || 0, Mc = x.Mc || 0;
        if (Mi !== Mc) { x.stats.contested++; if ((Mi > Mc) === (info.share >= 0.5)) x.stats.moneyWinner++; }
        if (info.share >= 0.5) x.stats.incWins++;
        var withMargin = list.filter(function (o) { return o.margin != null; });
        if (withMargin.length === list.length && list.length) {
          var cf = withMargin.filter(function (o) { return o.margin - (o.moneyShift || 0) > 0; }).length / info.voters;
          var cfs = withMargin.filter(function (o) { return o.margin - (o.spendShift || 0) > 0; }).length / info.voters;
          if ((cfs >= 0.5) !== (info.share >= 0.5)) x.stats.boughtSpend = (x.stats.boughtSpend || 0) + 1;   // by campaign spending alone
          if ((cf >= 0.5) !== (info.share >= 0.5)) {
            x.stats.bought++;
            var winner = info.share >= 0.5 ? L.gref(n.governor) : 'the challenger';
            L.emit(W, n, 'election_bought', 3, 'Without the campaign money, ' + winner + ' would have lost in ' + n.name + ': ' + Math.round(info.share * 100) + '% with it, ' + Math.round(cf * 100) + '% without.', { share: L.r4(info.share), without: L.r4(cf) }, { hl: true });
          }
        }
        // the winner owes the donors who funded the winner
        var won = info.official >= 0.5 ? x.from.inc : x.from.ch;
        x.debt = [];
        if (won.owners > 0.01) x.debt.push({ who: 'owners', amount: L.r4(won.owners) });
        if (won.workers > 0.01) x.debt.push({ who: 'unions', amount: L.r4(won.workers) });
        x.Mi = 0; x.Mc = 0; x.shift = 0; x.mediaShift = 0; x.disclosed = 0;
      },
      briefing: function (W, n, p, L) {
        var x = nst(W, n); if (!x || !x.debt.length) return '';
        return 'Your campaign donors: ' + x.debt.map(function (d) { return (d.who === 'owners' ? 'business owners gave ' : 'unions and small donors gave ') + A.lib.payWords(W, n, d.amount); }).join('; ') + '. They expect something back.';
      }
    },
    decisions: { donor_favour: function (W, n, d, opt, p, L) { applyFavour(W, n, d, opt, p, L); } },
    events: {
      campaign_donation: { family: 'politics', tag: 'CAMPAIGN MONEY', actors: ['elite', 'governor'], place: 'plaza', mood: 'neutral', weight: 1 },
      election_bought: { family: 'politics', tag: 'MONEY WON IT', actors: ['elite', 'governor', 'citizens'], place: 'plaza', mood: 'bad', weight: 3 },
      donor_favour: { family: 'money', tag: 'FAVOUR', actors: ['elite', 'governor'], place: 'hall', mood: 'bad', weight: 2 },
      donor_disappointed: { family: 'politics', tag: 'NO FAVOUR', actors: ['elite', 'governor'], place: 'hall', mood: 'neutral', weight: 1 }
    }
  };
  A.registerMod(def);
  A.registerRule('donor_favour', C.decide);
  // two laws for the law library (AINation.laws()); they act through this mod
  A.registerMod({ id: 'campaign_donation_cap', version: '1.0.0', law: true, name: 'Cap on campaign donations', about: 'No donor may give a candidate more than the cap per election (works with the campaign money mod).',
    params: { cap: { default: 2, min: 0.1, max: 50, about: 'Cap per donor, in years of a worker\'s pay.' } } });
  A.registerMod({ id: 'public_campaign_funding', version: '1.0.0', law: true, name: 'Public campaign funding', about: 'Every candidate gets the same public money for the campaign (works with the campaign money mod).',
    params: { amount: { default: 5, min: 0, max: 50, about: 'Public money per candidate, in years of a worker\'s pay.' } } });
  def.state = nst; def.leanOf = leanOf;
  return def;
});
