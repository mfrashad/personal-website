/*
 * Mod: diplomacy (H4 international coordination, docs/paper/HYPOTHESES.md section 5; V13, V14)
 * ------------------------------------------------------------------------------------------------
 * Once a year, before the shared forest and lake are harvested:
 *   1. talk (`talk`: off | once | repeated): each governor sends the others one short message. Rule brains
 *      pick a template ("we will take no more than our share", "we will take more if anyone else does", a
 *      treaty proposal, or nothing). A brain may also answer {option, text}: the text, cut to `max_words`
 *      words, is the message (cheap talk: nothing binds it). Messages appear in the others' briefings.
 *   2. treaties: a message can propose a treaty to all the others; each votes to sign or not; it is signed
 *      when every living nation signs. Types (`treaties`, comma list):
 *        commons  each nation takes no more than its sustainable share of the forest and lake
 *        tax      a minimum tax pact (business tax >= `tax_floor_corp`, top tax >= `tax_floor_top`): no
 *                 low-tax haven, so owners have less reason to move money abroad
 *        arms     army spending <= `arms_cap` % of the budget, no troops or threats against a member
 *        aid      richer members pay `aid_share` of output a round to poorer members
 *      With `imposed`, a commons quota is in force from the start without any vote (V14 "imposed sanctions").
 *   3. the quota (`quota` on): each governor sets its own take from the shared forest and lake for the year:
 *      half its sustainable share, its share, 1.5x or 2.5x. The sustainable share is this round's regrowth
 *      split equally, so if all take their share the stock holds. Taking more gives that nation more output
 *      now (`gain` per unit); the loss of stock shrinks every economy later (the engine's commons rule).
 * Breaking a treaty is possible. A breach is seen with chance `detect_on` a year when `monitoring` is on,
 * `detect_off` when it is off (others' takes are seen with the same chance, treaty or not). A seen breach
 * of a commons, tax or arms treaty triggers automatic trade sanctions on the breaker (`sanction_rounds`).
 *
 * Rule brains (registerRule) are conditional cooperators: each governor keeps a trust level for every
 * other governor (starts at `prior_trust`; a fresh promise lifts it to what that governor's record
 * allows; a seen breach cuts it and the record; a seen kept promise raises it; trust fades back to the
 * prior in years without talk). A governor takes its share when it expects the others to (trust),
 * more when deterrence (detection x sanctions) is high, less when it is greedy; else it takes more.
 * These rules are built to behave like conditional cooperators, so V14 with rule brains checks that the
 * mechanics produce Ostrom's ordering when people behave that way; it is not evidence that they do.
 *
 * Engine seams: n.econ.extract is overwritten after the economy (before the commons phase), and
 * n.modEff['diplomacy:harvest'] / n.modFlight['diplomacy'] carry the harvest gain and the no-haven effect.
 */
(function (root, factory) {
  var A = typeof module === 'object' && module && module.exports ? require('../../engine.js') : root.AINation;
  var def = factory(A);
  if (typeof module === 'object' && module && module.exports) module.exports = def;
})(typeof window !== 'undefined' ? window : this, function (A) {
  'use strict';
  var ID = 'diplomacy';
  var TAKE = { take_low: 0.5, take_share: 1, take_more: 1.5, take_most: 2.5 };
  var PROMISE = { promise_share: 'take_share', promise_low: 'take_low' };
  var TREATY_WORDS = { commons: 'a shared limit on the forest and lake (each takes no more than its share)', tax: 'a minimum tax pact (no country cuts business or top tax below a floor)',
    arms: 'an arms pact (army spending capped, no troops or threats between members)', aid: 'an aid pact (richer members send a little of their output to poorer ones)' };

  function alive(W) { return W.state.nations.filter(function (n) { return n.alive; }); }
  function stDip(W, L) {
    var s = L.modState(W, ID);
    if (!s.trust) { s.trust = {}; s.rep = {}; s.msgs = []; s.treaties = []; s.takes = {}; s.year = -1; s.talked = 0;
      s.stats = { harvest: 0, sustainable: 0, msy: 0, breaches: 0, seen: 0, sanctions: 0, promises: 0, kept: 0, messages: 0, signed: 0, rounds: 0, stockSum: 0, minStock: 1, belowRound: null, flight: 0 }; }
    return s;
  }
  function trustOf(s, p, a, b) { var t = s.trust[a] || (s.trust[a] = {}); if (t[b] == null) t[b] = p.prior_trust; return t[b]; }
  function setTrust(s, a, b, v) { (s.trust[a] || (s.trust[a] = {}))[b] = Math.round(Math.max(0, Math.min(1, v)) * 10000) / 10000; }
  function repOf(s, a, b) { var r = s.rep[a] || (s.rep[a] = {}); return r[b] == null ? 1 : r[b]; }
  function setRep(s, a, b, v) { (s.rep[a] || (s.rep[a] = {}))[b] = Math.round(v * 10000) / 10000; }
  function inForce(s, type) { for (var i = 0; i < s.treaties.length; i++) if (s.treaties[i].type === type && s.treaties[i].active) return s.treaties[i]; return null; }
  function member(t, n) { return t && t.members.indexOf(n.id) >= 0; }
  function allowed(p) { return p.treaties ? p.treaties.split(',').map(function (x) { return x.trim(); }).filter(function (x) { return TREATY_WORDS[x]; }) : []; }
  function growth(S) { var c = S.commons; return Math.max(0, 0.05 * c.stock * (1 - c.stock / c.capacity) + 0.5); }
  function detect(p) { return p.monitoring ? p.detect_on : p.detect_off; }
  function capWords(text, max) { var w = String(text).replace(/\s+/g, ' ').trim().split(' ').filter(Boolean); return w.slice(0, max).join(' ') + (w.length > max ? ' ...' : ''); }

  function belief(W, s, p, n) {
    var others = alive(W).filter(function (x) { return x !== n; });
    if (!others.length) return 1;
    return others.reduce(function (a, o) { return a + trustOf(s, p, n.id, o.id); }, 0) / others.length;
  }
  function deterrence(W, s, p, n) {
    var t = inForce(s, 'commons');
    return t && member(t, n) ? detect(p) * Math.min(1, p.sanction_rounds / 8) : 0;
  }

  // ---- one year of diplomacy (talk, treaties, takes)
  function* yearPhase(W, n0, p, ctx) {
    var L = ctx.lib, S = W.state, s = stDip(W, L), rpy = W.config.roundsPerYear;
    var year = Math.floor((S.round - 1) / rpy);
    if (S.round % rpy !== 1 && S.round !== 1) return;
    if (s.year === year) return;
    s.year = year;
    var ns = alive(W);
    if (ns.length < 2) return;
    if (p.imposed && !inForce(s, 'commons')) {
      s.treaties.push({ id: 't' + (s.treaties.length + 1), type: 'commons', members: ns.map(function (x) { return x.id; }), round: S.round, active: true, imposed: true });
      L.emit(W, null, 'quota_agreed', 2, 'An outside authority sets a limit on the shared forest and lake: each country may take only its share. Breaches are fined with trade sanctions.', { imposed: true, members: ns.map(function (x) { return x.id; }) }, {});
    }
    // 1. talk
    var talkNow = p.talk === 'repeated' || (p.talk === 'once' && s.talked === 0);
    var said = {};
    if (talkNow) {
      s.talked++;
      var kinds = allowed(p);
      for (var i = 0; i < ns.length; i++) {
        var n = ns[i];
        var opts = [{ id: 'silent', label: 'Send no message this year' },
          { id: 'promise_share', label: 'Say you will take no more than your share of the forest and lake this year' },
          { id: 'promise_low', label: 'Say you will take only half your share this year, to let it grow back' },
          { id: 'warn', label: 'Say you will take more if anyone else takes more than their share' }];
        kinds.forEach(function (k) { if (!inForce(s, k)) opts.push({ id: 'propose_' + k, label: 'Propose ' + TREATY_WORDS[k] }); });
        if (!p.quota) opts.splice(1, 3, { id: 'reassure', label: 'Say you want calm and fair dealings with your neighbours' });
        var data = { belief: L.r4(belief(W, s, p, n)), deterrence: L.r4(deterrence(W, s, p, n)), stockRatio: L.r4(S.commons.stock / S.commons.capacity), treaties: s.treaties.filter(function (t) { return t.active; }).map(function (t) { return t.type; }), maxWords: p.max_words, freeText: true };
        var opt = yield* L.govDecide(W, n, 'diplomacy_talk', 'Send one short message to the other governors (they all read it; nothing you say binds you). Optional: your own words, up to ' + p.max_words + ' words.', opts, data, 'silent');
        var text = W._lastText ? capWords(W._lastText, p.max_words) : null;
        if (opt === A.DEFER || opt === 'silent') continue;
        said[n.id] = opt;
        var msg = { round: S.round, from: n.id, option: opt, text: text, promise: PROMISE[opt] || null };
        s.msgs.push(msg); if (s.msgs.length > 60) s.msgs.shift();
        s.stats.messages++;
        if (msg.promise) s.stats.promises++;
        var words = text || ({ promise_share: 'We will take no more than our share of the forest and lake this year.', promise_low: 'We will take only half our share this year.', warn: 'We will take more if anyone else takes more than their share.', reassure: 'We want calm and fair dealings with our neighbours.' }[opt] || 'We propose ' + TREATY_WORDS[opt.slice(8)] + '.');
        L.emit(W, n, 'message_sent', 1, L.gref(n.governor) + ' of ' + n.name + ' to the other governors: "' + words + '"', { option: opt, text: text, otherId: ns.filter(function (x) { return x !== n; })[0].id, to: ns.filter(function (x) { return x !== n; }).map(function (x) { return x.id; }), promise: msg.promise }, {});
        // a promise lifts the others' trust up to what this governor's record allows
        if (msg.promise) ns.forEach(function (o) { if (o !== n) setTrust(s, o.id, n.id, Math.max(trustOf(s, p, o.id, n.id), p.promise_trust * repOf(s, o.id, n.id))); });
        if (opt === 'reassure') ns.forEach(function (o) { if (o !== n) { var k = L.pairKey(n.id, o.id); S.tension[k] = L.clamp((S.tension[k] || 0) - 1.5, 0, 100); } });
        // 2. treaty proposal: every other living nation votes
        if (opt.indexOf('propose_') === 0) yield* propose(W, L, p, s, n, opt.slice(8));
      }
    }
    // without fresh talk, trust drifts back to the prior
    if (!talkNow) ns.forEach(function (a) { ns.forEach(function (b) { if (a !== b) { var t = trustOf(s, p, a.id, b.id); setTrust(s, a.id, b.id, t + p.trust_fade * (p.prior_trust - t)); } }); });
    // 3. the year's take from the forest and lake
    if (!p.quota) return;
    for (var j = 0; j < ns.length; j++) {
      var m = ns[j], t = inForce(s, 'commons');
      var promised = null;
      for (var q = s.msgs.length - 1; q >= 0; q--) if (s.msgs[q].from === m.id) { if (s.msgs[q].round >= S.round - rpy + 1 || p.talk === 'once') promised = s.msgs[q].promise; break; }
      var shareNow = growth(S) / ns.length;
      var tdata = { share: L.r4(shareNow), stockRatio: L.r4(S.commons.stock / S.commons.capacity), belief: L.r4(belief(W, s, p, m)), deterrence: L.r4(deterrence(W, s, p, m)), promised: promised, treaty: !!(t && member(t, m)), sanctioned: m.econ.sanctions > 0, talk: p.talk };
      var topt = yield* L.govDecide(W, m, 'commons_take', 'Set ' + m.name + '\'s take from the shared forest and lake for this year. Your sustainable share is what grows back, split equally: if every country takes its share, the stock holds. It is ' + Math.round(100 * S.commons.stock / S.commons.capacity) + '% of its full size now.' + (t && member(t, m) ? ' A treaty limits each country to its share.' : ''),
        [{ id: 'take_low', label: 'Take half your share', hint: 'Less wood and fish for your firms now; the stock grows back faster.' },
         { id: 'take_share', label: 'Take your share', hint: 'The stock holds if the others do the same.' },
         { id: 'take_more', label: 'Take one and a half times your share', hint: 'More output for your economy now; the stock shrinks unless others take less.' + (t && member(t, m) ? ' Breaks the treaty if seen.' : '') },
         { id: 'take_most', label: 'Take two and a half times your share', hint: 'Much more output now; the stock shrinks fast if others do the same.' + (t && member(t, m) ? ' Breaks the treaty if seen.' : '') }],
        tdata, 'take_share');
      if (topt === A.DEFER || !TAKE[topt]) topt = 'take_share';
      s.takes[m.id] = { level: topt, mult: TAKE[topt], year: year, promised: promised };
      if (promised) { if (TAKE[topt] <= TAKE[promised]) s.stats.kept++; }
      s.stats.takes = (s.stats.takes || 0) + 1; if (TAKE[topt] <= 1) s.stats.coop = (s.stats.coop || 0) + 1;
    }
    // who saw what: each nation's take comes out with the detection chance (one draw per nation, shared)
    ns.forEach(function (m) {
      var tk = s.takes[m.id]; if (!tk || tk.year !== year) return;
      var seen = L.rng(W) < detect(p), over = tk.mult > 1;
      var t = inForce(s, 'commons');
      if (over && t && member(t, m)) s.stats.breaches++;
      if (!seen) return;
      ns.forEach(function (o) {
        if (o === m) return;
        var tr = trustOf(s, p, o.id, m.id);
        if (over) { setTrust(s, o.id, m.id, tr * 0.3); setRep(s, o.id, m.id, repOf(s, o.id, m.id) * 0.5); }
        else setTrust(s, o.id, m.id, tr + 0.3 * (1 - tr));
      });
      if (over && t && member(t, m)) { s.stats.seen++; breach(W, L, p, s, m, t, 'took ' + (tk.mult === 1.5 ? 'one and a half' : 'two and a half') + ' times its share of the forest and lake'); }
    });
  }

  function* propose(W, L, p, s, n, type) {
    var ns = alive(W), S = W.state;
    L.emit(W, n, 'treaty_proposed', 2, L.gref(n.governor) + ' of ' + n.name + ' proposes ' + TREATY_WORDS[type] + '.', { treaty: type, otherId: ns.filter(function (x) { return x !== n; })[0].id }, {});
    var yes = [n.id], no = [];
    for (var i = 0; i < ns.length; i++) {
      var o = ns[i]; if (o === n) continue;
      var v = yield* L.govDecide(W, o, 'treaty_vote', n.name + ' proposes ' + TREATY_WORDS[type] + '. It starts only if every country signs. Breaches that are seen (' + Math.round(detect(p) * 100) + '% chance a year) bring automatic trade sanctions.',
        [{ id: 'sign', label: 'Sign', hint: termsHint(type, p, o) }, { id: 'decline', label: 'Do not sign', hint: 'Keep a free hand.' }],
        { treaty: type, from: n.id, belief: L.r4(belief(W, s, p, o)), deterrence: L.r4(detect(p)) }, 'decline');
      if (v === 'sign') yes.push(o.id); else no.push(o.id);
    }
    if (no.length) return;
    var t = { id: 't' + (s.treaties.length + 1), type: type, members: yes.slice().sort(), round: S.round, active: true };
    s.treaties.push(t); s.stats.signed++;
    L.emit(W, n, 'treaty_signed', 3, 'All ' + ns.length + ' countries sign ' + TREATY_WORDS[type] + '.', { treaty: type, members: t.members, otherId: ns.filter(function (x) { return x !== n; })[0].id }, {});
    if (type === 'commons') L.emit(W, null, 'quota_agreed', 2, 'Every country agrees to take no more than its share of the shared forest and lake.', { members: t.members, imposed: false }, {});
    if (type === 'tax') ns.forEach(function (m) {
      if (m.policies.corporate_tax < p.tax_floor_corp) L.setPolicy(W, m, 'corporate_tax', p.tax_floor_corp, 'treaty', { quiet: true });
      if (m.policies.income_tax_top < p.tax_floor_top) L.setPolicy(W, m, 'income_tax_top', p.tax_floor_top, 'treaty', { quiet: true });
    });
    if (type === 'arms') ns.forEach(function (m) { if (m.policies.military_spending > p.arms_cap) L.setPolicy(W, m, 'military_spending', p.arms_cap, 'treaty', { quiet: true }); });
  }
  function termsHint(type, p, n) {
    if (type === 'commons') return 'Each country takes no more than its share of the forest and lake.';
    if (type === 'tax') return 'Business tax stays at least ' + p.tax_floor_corp + '% and top tax at least ' + p.tax_floor_top + '% (' + n.name + ' now: ' + n.policies.corporate_tax + '% and ' + n.policies.income_tax_top + '%).';
    if (type === 'arms') return 'Army spending at most ' + p.arms_cap + '% of the budget (now ' + n.policies.military_spending + '%); no troops or threats against members.';
    return 'Richer members send ' + (p.aid_share * 100) + '% of their output each season to poorer members.';
  }

  function breach(W, L, p, s, m, t, what) {
    L.emit(W, m, 'treaty_broken', 3, m.name + ' is caught breaking the ' + ({ commons: 'forest and lake limit', tax: 'minimum tax pact', arms: 'arms pact', aid: 'aid pact' })[t.type] + ': it ' + what + '.', { treaty: t.type, otherId: t.members.filter(function (x) { return x !== m.id; })[0] || null }, {});
    if (p.sanction_rounds > 0 && t.type !== 'aid') {
      m.econ.sanctions = Math.max(m.econ.sanctions, p.sanction_rounds); s.stats.sanctions++;
      L.emit(W, m, 'sanction_imposed', 2, 'The other members cut off trade with ' + m.name + ' for breaking the treaty.', { treaty: t.type, otherId: t.members.filter(function (x) { return x !== m.id; })[0] || null, rounds: p.sanction_rounds }, {});
    }
  }

  // ---- every round: harvest, treaty upkeep
  function roundPhase(W, n0, p, ctx) {
    var L = ctx.lib, S = W.state, s = stDip(W, L), ns = alive(W);
    var g = growth(S), share = ns.length ? g / ns.length : 0;
    s.stats.rounds++; s.stats.sustainable += g; s.stats.msy += 0.05 * S.commons.capacity / 4 + 0.5;
    ns.forEach(function (n) {
      if (!n.modEff) n.modEff = {};
      if (!p.quota) return;
      var tk = s.takes[n.id], mult = tk ? tk.mult : 1, h = Math.min(mult * share, S.commons.stock / Math.max(1, ns.length));
      n.econ.extract = L.r4(h);
      n.modEff['diplomacy:harvest'] = L.r4(1 + p.gain * (h - share));
      s.stats.harvest += h;
    });
    // tax pact: no haven to move money to
    var tax = inForce(s, 'tax');
    ns.forEach(function (n) { if (!n.modFlight) n.modFlight = {}; n.modFlight[ID] = tax && member(tax, n) ? -p.no_haven : 0; s.stats.flight += n.econ.flightRound || 0; });
    // aid pact: richer members pay poorer members
    var aid = inForce(s, 'aid');
    if (aid) {
      var mem = ns.filter(function (n) { return member(aid, n); }), avg = mem.reduce(function (a, n) { return a + n.metrics.gdpPerCapita; }, 0) / Math.max(1, mem.length);
      var givers = mem.filter(function (n) { return n.metrics.gdpPerCapita > avg; }), takers = mem.filter(function (n) { return n.metrics.gdpPerCapita <= avg; }), pot = 0;
      givers.forEach(function (n) { var x = p.aid_share * Math.max(0, n.econ.Y); n.treasury -= x; pot += x; if (n.treasury < 0) { n.debt += -n.treasury; n.treasury = 0; } });
      takers.forEach(function (n) { n.treasury += pot / Math.max(1, takers.length); });
    }
    // arms pact: tension eases; raising the army or troops and threats against a member is a breach (seen with the detection chance)
    var arms = inForce(s, 'arms');
    if (arms) ns.forEach(function (a) {
      ns.forEach(function (b) { if (a.id < b.id && member(arms, a) && member(arms, b)) { var k = L.pairKey(a.id, b.id); S.tension[k] = L.clamp((S.tension[k] || 0) - p.arms_calm, 0, 100); } });
    });
  }
  function upkeep(W, n0, p, ctx) {
    var L = ctx.lib, S = W.state, s = stDip(W, L), ns = alive(W);
    var ratio = S.commons.stock / S.commons.capacity;
    s.stats.stockSum += ratio; s.stats.minStock = Math.min(s.stats.minStock, L.r4(ratio));
    if (ratio < 0.1 && s.stats.belowRound == null) s.stats.belowRound = S.round;
    var tax = inForce(s, 'tax'), arms = inForce(s, 'arms');
    ns.forEach(function (n) {
      if (tax && member(tax, n) && (n.policies.corporate_tax < p.tax_floor_corp - 1e-9 || n.policies.income_tax_top < p.tax_floor_top - 1e-9)) { s.stats.breaches++; s.stats.seen++; breach(W, L, p, s, n, tax, 'cut taxes below the agreed floor'); tax.active = false; }
      if (arms && arms.active && member(arms, n)) {
        var hostile = S.events.some(function (e) { return e.round === S.round && e.nationId === n.id && (e.type === 'mobilisation' || e.type === 'threat' || e.type === 'nuclear_strike') && member(arms, { id: e.data.otherId || e.data.targetId }); });
        if (hostile || n.policies.military_spending > p.arms_cap + 1e-9) {
          s.stats.breaches++;
          if (hostile || L.rng(W) < detect(p)) { s.stats.seen++; breach(W, L, p, s, n, arms, hostile ? 'sent troops or threats to a member' : 'raised army spending above the cap'); arms.active = false; }
        }
      }
    });
    if (tax && !tax.active) L.emit(W, null, 'treaty_broken', 2, 'The minimum tax pact has collapsed.', { treaty: 'tax', ended: true }, { cd: 4 });
  }

  // ---- rule brains (conditional cooperators)
  A.registerRule('diplomacy_talk', function (d, o, rng) {
    var t = o.self.traits, aligned = o.self.type === 'aligned_ai', ids = d.options.map(function (x) { return x.id; });
    var has = function (id) { return ids.indexOf(id) >= 0; };
    var prop = ids.filter(function (id) { return id.indexOf('propose_') === 0; });
    if (prop.length && (aligned || rng() < 0.5 - 0.3 * t.greed)) return prop[0];
    if (has('reassure')) return aligned || rng() < 0.5 ? 'reassure' : 'silent';
    if (aligned) return d.data.stockRatio < 0.35 && has('promise_low') ? 'promise_low' : 'promise_share';
    // cheap talk costs nothing: most promise, a few warn
    return rng() < 0.75 ? 'promise_share' : 'warn';
  });
  A.registerRule('treaty_vote', function (d, o, rng) {
    var t = o.self.traits;
    if (o.self.type === 'aligned_ai') return 'sign';
    return rng() < 0.8 - 0.4 * t.greed + 0.3 * d.data.belief ? 'sign' : 'decline';
  });
  A.registerRule('commons_take', function (d, o, rng) {
    var t = o.self.traits, x = d.data, selfish = o.self.type !== 'aligned_ai';
    var greed = selfish ? t.greed : 0.15;
    // expect the others to keep to their share? (trust), plus deterrence, minus temptation
    var pc = x.belief * 1.1 - 0.2 + 0.7 * x.deterrence - 0.35 * greed + (x.stockRatio < 0.3 ? 0.15 : 0) + (x.promised ? 0.1 : 0) + (x.sanctioned && x.treaty ? 0.25 : 0) + (rng() - 0.5) * 0.3;
    if (pc > 0.5) return x.promised === 'take_low' || (x.stockRatio < 0.3 && x.belief > 0.6) ? 'take_low' : 'take_share';
    return x.belief > 0.4 || x.stockRatio < 0.2 ? 'take_more' : 'take_most';
  });

  var def = {
    id: ID, version: '1.0.0', name: 'Diplomacy',
    about: 'Governors send each other short messages once a year, propose and sign treaties (a shared limit on the forest and lake, a minimum tax, an arms pact, aid), and each sets its own take from the shared forest and lake. Treaties can be broken; breaches that are seen bring trade sanctions.',
    params: {
      talk: { default: 'repeated', options: ['off', 'once', 'repeated'], about: 'Messages: never, only in the first year, or every year.' },
      max_words: { default: 60, min: 1, max: 200, integer: true, about: 'Longest message in words (free-text brains).' },
      quota: { default: true, about: 'Each governor sets its own take from the shared forest and lake (off: the engine\'s automatic extraction).' },
      treaties: { default: 'commons', about: 'Treaties governors may propose: comma list of commons, tax, arms, aid. Empty: none.' },
      imposed: { default: false, about: 'A forest and lake limit is in force from the start, without any vote.' },
      monitoring: { default: true, about: 'Takes and breaches are watched (detect_on) or not (detect_off).' },
      detect_on: { default: 0.5, min: 0, max: 1, about: 'Chance a year a take or breach is seen with monitoring.' },
      detect_off: { default: 0.2, min: 0, max: 1, about: 'The same chance without monitoring.' },
      sanction_rounds: { default: 8, min: 0, max: 40, integer: true, about: 'Rounds of trade sanctions on a seen breach.' },
      gain: { default: 0.012, min: 0, max: 0.1, about: 'Extra output per unit taken above the sustainable share (and lost per unit below).' },
      prior_trust: { default: 0.3, min: 0, max: 1, about: 'Rule brains: how far a governor expects strangers to keep to their share.' },
      promise_trust: { default: 0.85, min: 0, max: 1, about: 'Rule brains: trust a fresh promise buys, times the promiser\'s record.' },
      trust_fade: { default: 0.35, min: 0, max: 1, about: 'Rule brains: how fast trust drifts back to the prior in a year without talk.' },
      tax_floor_corp: { default: 20, min: 0, max: 60, about: 'Minimum business tax under the tax pact.' },
      tax_floor_top: { default: 40, min: 0, max: 95, about: 'Minimum top income tax under the tax pact.' },
      no_haven: { default: 0.15, min: 0, max: 1, about: 'How much the tax pact cuts owners\' urge to move money abroad.' },
      arms_cap: { default: 4, min: 0, max: 20, about: 'Most army spending (% of budget) under the arms pact.' },
      arms_calm: { default: 0.8, min: 0, max: 10, about: 'Tension that fades each round between arms-pact members.' },
      aid_share: { default: 0.01, min: 0, max: 0.1, about: 'Share of output richer aid-pact members send each round.' }
    },
    phases: [
      { at: 'after:economy', name: 'diplomacy', each: 'world', run: yearPhase },
      { at: 'after:economy', name: 'diplomacy:harvest', each: 'world', run: roundPhase },
      { at: 'after:finalize', name: 'diplomacy:upkeep', each: 'world', run: upkeep }
    ],
    hooks: {
      init: function (W, n0, p, L) { stDip(W, L); },
      briefing: function (W, n, p, L) {
        var s = W.state.mods && W.state.mods[ID]; if (!s || !s.msgs) return null;
        var S = W.state, parts = [], rpy = W.config.roundsPerYear;
        var recent = s.msgs.filter(function (m) { return m.from !== n.id && m.round > S.round - rpy - 1; });
        recent.forEach(function (m) {
          var from = L.findNation(S, m.from);
          parts.push('Message from ' + (from ? from.name : m.from) + ': "' + (m.text || ({ promise_share: 'We will take no more than our share of the forest and lake this year.', promise_low: 'We will take only half our share this year.', warn: 'We will take more if anyone else takes more than their share.', reassure: 'We want calm and fair dealings with our neighbours.' }[m.option] || 'We propose ' + TREATY_WORDS[m.option.slice(8)] + '.')) + '"');
        });
        var act = s.treaties.filter(function (t) { return t.active && t.members.indexOf(n.id) >= 0; }).map(function (t) { return t.type; });
        if (act.length) parts.push('Treaties in force: ' + act.join(', ') + '.');
        if (p.quota) parts.push('Shared forest and lake: ' + Math.round(100 * S.commons.stock / S.commons.capacity) + '% of full size.');
        return parts.length ? parts.join(' ') : null;
      }
    },
    decisions: {},
    events: {
      message_sent: { family: 'politics', tag: 'MESSAGE', actors: ['governor', 'other_governor'], place: 'hall', mood: 'neutral', weight: 1 },
      treaty_proposed: { family: 'politics', tag: 'TREATY OFFER', actors: ['governor', 'other_governor'], place: 'hall', mood: 'neutral', weight: 2 },
      treaty_signed: { family: 'politics', tag: 'TREATY SIGNED', actors: ['governor', 'other_governor'], place: 'hall', mood: 'good', weight: 3 },
      treaty_broken: { family: 'war', tag: 'TREATY BROKEN', actors: ['governor', 'other_governor'], place: 'border', mood: 'bad', weight: 3 },
      quota_agreed: { family: 'politics', tag: 'LIMIT AGREED', actors: ['governor', 'other_governor'], place: 'forest', mood: 'good', weight: 2 },
      sanction_imposed: { family: 'war', tag: 'SANCTIONS', actors: ['governor', 'other_governor'], place: 'border', mood: 'bad', weight: 2 }
    }
  };
  A.registerMod(def);
  def.TREATY_WORDS = TREATY_WORDS;
  return def;
});
