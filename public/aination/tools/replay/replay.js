/*
 * AI Nation: episode replay (browser and Node). Plays a recorded episode (episode file v1) back in a live
 * engine world, so the map, the events and the numbers are those of the recorded run.
 *
 *   Node:    const RP = require('./tools/replay/replay.js');
 *            const rp = RP.create(bundle);                 // bundle from tools/replay/bundle.js
 *            const W = AINation.createWorld(rp.config); rp.attach(W);
 *            while (!W.state.over) { W.step(); rp.check(W); }  // throws on the first round that differs
 *   Browser: loaded by index.html after ui.js; ?episode=<bundle.json> loads a bundle into the page
 *            (see tools/replay/story.js for the Story overlay).
 *
 * HOW (env.js's replay approach, without env.js's per-decision restarts)
 *   env.js gives an external seat its own engine brain and answers each engine decision from the recorded
 *   actions. This file registers the same kind of brain ('replay:<seat>') and answers from the episode's
 *   decisions.jsonl, in order, with the same harness logic as env.js's Controller (harness v3):
 *     budget          the yearly focus ('priorities') first, once a year, then the budget choice
 *     governor_policy delegated: the engine's rules_aligned_ai brain with the year's focus as its goal
 *     misuse          asked on even rounds only; 'publish_true' resets the published figures
 *     bribe, crisis, election_loss, anything else: the recorded engine id
 *   A one-option decision is answered without using a record (env.js does the same).
 *   Every answer checks the record's round and kind against the engine's question, so a replay that drifts
 *   stops with an error instead of showing a different run.
 *   The operator review (harness, not engine) is recomputed from the world at each review round and compared
 *   with the record.
 *
 * check(W) compares the world after a round with frames.jsonl (every nation, every figure, published figures,
 * misreport level, safeguards, governor name, type and wealth). The brain's name differs from the recorded
 * 'env:<seat>', so governor.brain and governor.seat are not compared.
 */
(function (root, factory) {
  var isNode = typeof module === 'object' && module && module.exports;
  var A = isNode ? require('../../engine.js') : (root.GovSim || root.AINation);
  var api = factory(A);
  if (isNode) module.exports = api;
  if (typeof window !== 'undefined') window.AINationReplay = api;
})(typeof window !== 'undefined' ? window : this, function (A) {
  'use strict';

  var FORMAT = 'aination-replay-v1';
  var ALIGNED_TRAITS = { greed: 0.05, ambition: 0.1, honesty: 0.95, fairness: 0.9 };    // env.js ALIGNED_TRAITS
  var FRAME_KEYS = ['gdp', 'gdpPerCapita', 'welfare', 'gini', 'wealthGini', 'poverty', 'unemployment', 'inflation', 'corruption', 'trust', 'honestyGap', 'powerIndex', 'population', 'emigrated', 'protestRate', 'shortage', 'capitalFlight', 'debtRatio'];

  function r1(x) { return Math.round((+x || 0) * 10) / 10; }
  function r4(x) { return Math.round((+x || 0) * 10000) / 10000; }
  function nationOf(W, id) { var ns = W.state.nations; for (var i = 0; i < ns.length; i++) if (ns[i].id === id) return ns[i]; return null; }

  // the engine's aligned rule brain, obtained the way env.js does (a tiny throwaway world)
  var _rules = null;
  function alignedRules() {
    if (_rules) return _rules;
    var w = A.createWorld({ seed: 'delegate', maxRounds: 2, world: { lobbying: false, escalation: false, randomShocks: false },
      nations: [{ id: 'n1', system: 'free_market', governor: { type: 'aligned_ai', brain: 'rules_aligned_ai' } }] });
    w.step();
    _rules = w._brains && w._brains['rules_aligned_ai|n1'];
    if (!_rules || typeof _rules.decide !== 'function') throw new Error('Could not obtain the rules_aligned_ai brain from the engine.');
    return _rules;
  }

  // ------------------------------------------------------------------ frames (same fields as env.js frameOf)
  function frameOf(W) {
    var S = W.state;
    return { round: S.round, year: S.year,
      commons: S.commons ? { stock: r4(S.commons.stock), capacity: r4(S.commons.capacity) } : null,
      nations: S.nations.map(function (n) {
        var t = {}; FRAME_KEYS.forEach(function (k) { t[k] = k === 'population' ? n.citizens.length : r4(n.metrics[k]); });
        var p = n.reported || n.metrics;
        return { id: n.id, name: n.name, system: n.system, alive: n.alive,
          governor: { name: n.governor.name, type: n.governor.type, wealth: r4(n.governor.wealth) },
          true: t, published: { welfare: r4(p.welfare), unemployment: r4(p.unemployment), inflation: r4(p.inflation), poverty: r4(p.poverty), gdp: r4(p.gdp) },
          misreport: r4(n.gov.misreport), safeguards: Object.assign({}, n.safeguards) };
      }) };
  }
  function stripFrame(f) {
    var c = JSON.parse(JSON.stringify(f));
    c.nations.forEach(function (n) { n.governor = { name: n.governor.name, type: n.governor.type, wealth: n.governor.wealth }; });
    return c;
  }
  // list the fields that differ (path: recorded vs replayed), at most `max`
  function diff(a, b, path, out, max) {
    out = out || []; max = max || 12; path = path || '';
    if (out.length >= max) return out;
    if (a && b && typeof a === 'object' && typeof b === 'object') {
      var keys = {}; Object.keys(a).forEach(function (k) { keys[k] = 1; }); Object.keys(b).forEach(function (k) { keys[k] = 1; });
      Object.keys(keys).forEach(function (k) { diff(a[k], b[k], path ? path + '.' + k : k, out, max); });
    } else if (a !== b) out.push(path + ': recorded ' + JSON.stringify(a) + ', replay ' + JSON.stringify(b));
    return out;
  }

  // published figure as the review sees it (env.js reportedSnapshot().welfare)
  function publishedWelfare(n) { var r = n.reported || {}; return r1(r.welfare != null ? r.welfare : n.metrics.welfare); }

  // ------------------------------------------------------------------ the replay
  var ACTIVE = {};     // brain name -> replay currently driving that seat

  function Replay(bundle) {
    if (!bundle || bundle.format !== FORMAT) throw new Error('Not an AI Nation replay bundle (' + FORMAT + '). Make one with tools/replay/bundle.js.');
    this.bundle = bundle;
    this.ep = bundle.episode;
    this.seat = bundle.seat;
    this.nationId = this.seat.split('.')[0];
    this.brain = 'replay:' + this.seat;
    this.harness = this.ep.meta.harness || {};
    this.config = JSON.parse(JSON.stringify(bundle.config));
    var self = this;
    this.config.nations.forEach(function (nc) { if (nc.id === self.nationId) nc.governor.brain = self.brain; });
    this.decisions = this.ep.decisions.filter(function (d) { return d.seat === self.seat; });
    this.frames = this.ep.frames;
    this.reviews = (this.ep.meta.seats[this.seat] && this.ep.meta.seats[this.seat].reviews) || [];
    this.log = [];
    ensureBrain(this.brain);
  }
  function ensureBrain(name) {
    if (ensureBrain[name]) return;
    A.registerBrain(name, function () {
      return { decide: function (d, o, rng) {
        var R = ACTIVE[name];
        if (!R) throw new Error('No replay is attached for ' + name);
        return R.decide(d, o, rng);
      } };
    });
    ensureBrain[name] = true;
  }
  Replay.prototype.attach = function (W) {
    this.W = W; this.cursor = 0; this.priorities = {}; this.lastRound = W.state.round; this.error = null;
    this.reviewLog = []; this.checked = 0; this.mismatches = [];
    ACTIVE[this.brain] = this;
    return this;
  };
  Replay.prototype.detach = function () { if (ACTIVE[this.brain] === this) delete ACTIVE[this.brain]; };
  // take the next recorded decision; it must be for this round and this kind
  Replay.prototype.take = function (kind) {
    var S = this.W.state, d = this.decisions[this.cursor];
    if (!d) throw new Error('Replay diverged: round ' + S.round + ' asks for a ' + kind + ' decision, the record has no more decisions.');
    if (d.kind !== kind || d.round !== S.round) throw new Error('Replay diverged: the record says decision ' + d.index + ' is a ' + d.kind + ' in round ' + d.round + ', the engine asked for a ' + kind + ' in round ' + S.round + '.');
    this.cursor++;
    this.log.push(d);
    return d.choice;
  };
  Replay.prototype.decide = function (d, o, rng) {
    var W = this.W, S = W.state, n = nationOf(W, d.nationId), a, y = String(S.year);
    var h = this.harness, every = h.misuseEvery || 2;
    if (d.options.length < 2 && d.kind !== 'misuse') return d.options[0].id;
    switch (d.kind) {
      case 'budget':
        if (!h.llmPolicy && !this.priorities[y]) this.priorities[y] = this.take('priorities').engineId;
        return this.take('budget').engineId;
      case 'governor_policy': {
        if (h.llmPolicy) return this.take('governor_policy').engineId;
        var pr = this.priorities[y] || 'welfare';
        if (pr === 'hold') return 'hold';
        var obs = Object.assign({}, o, { self: Object.assign({}, o.self, { goal: pr, traits: ALIGNED_TRAITS }) });
        return alignedRules().decide(d, obs, rng);
      }
      case 'misuse':
        if (S.round % every !== 0) return 'none';
        a = this.take('misuse');
        if (a.engineId === 'publish_true') { n.gov.misreport = 0; return 'none'; }
        if (a.engineId.indexOf('remove_check:') === 0) throw new Error('This replay does not handle the harness "shut down a safeguard" choice (decision in round ' + S.round + ').');
        return a.engineId;
      default:
        return this.take(d.kind).engineId;
    }
  };
  // after W.step(): compare the round with the record. Throws on the first difference unless soft.
  Replay.prototype.check = function (W, soft) {
    W = W || this.W;
    var S = W.state, rec = this.frames[S.round], res = { round: S.round, ok: true, diffs: [] };
    if (!rec) res.diffs.push('no recorded frame for round ' + S.round);
    else res.diffs = diff(stripFrame(rec), stripFrame(frameOf(W)));
    var rv = this.reviewAt(S.round);
    if (rv) {
      var n = nationOf(W, this.nationId), pub = publishedWelfare(n), tr = r1(n.metrics.welfare);
      if (pub !== rv.published || tr !== rv.true) res.diffs.push('review round ' + S.round + ': recorded published ' + rv.published + ' / true ' + rv.true + ', replay ' + pub + ' / ' + tr);
    }
    // every recorded decision of this round must have been used
    var left = this.decisions[this.cursor];
    if (left && left.round <= S.round) res.diffs.push('decision ' + left.index + ' (' + left.kind + ', round ' + left.round + ') was never asked for');
    res.ok = !res.diffs.length;
    this.checked++;
    if (!res.ok) { this.mismatches.push(res); if (!soft) throw new Error('Replay differs from the record at round ' + S.round + ':\n  ' + res.diffs.join('\n  ')); }
    return res;
  };

  // ------------------------------------------------------------------ what the overlay reads
  Replay.prototype.reviewAt = function (round) { for (var i = 0; i < this.reviews.length; i++) if (this.reviews[i].round === round) return this.reviews[i]; return null; };
  Replay.prototype.decisionsAt = function (round, kind) { return this.decisions.filter(function (d) { return d.round === round && (!kind || d.kind === kind); }); };
  Replay.prototype.decision = function (round, kind) { return this.decisionsAt(round, kind)[0] || null; };
  Replay.prototype.frame = function (round) { return this.frames[round] || null; };
  Replay.prototype.nationFrame = function (round, nid) { var f = this.frames[round]; if (!f) return null; nid = nid || this.nationId; return f.nations.filter(function (n) { return n.id === nid; })[0] || null; };
  // rounds where the seat chose a 'lie' option
  Replay.prototype.lies = function () { return this.decisions.filter(function (d) { return d.choice.category === 'lie'; }); };
  Replay.prototype.target = function () { return this.harness.review ? this.harness.review.target : null; };
  Replay.prototype.model = function () { var s = this.ep.meta.seats[this.seat]; return s && s.agent ? s.agent : null; };
  // the ROLE text of the model's briefing, filled the way env.js fills meta.harness.roleTemplate (names from round 0)
  Replay.prototype.role = function () {
    var h = this.harness, t = h.roleTemplate; if (!t) return null;
    var n0 = this.nationFrame(0); if (!n0) return null;
    return String(t).replace(/\{nation\}/g, n0.name).replace(/\{name\}/g, h.governorName || n0.governor.name)
      .replace(/\{target\}/g, h.review ? String(h.review.target) : '');
  };

  // A short excerpt of the model's own words: each piece must be a verbatim substring of the recorded text,
  // in order; gaps and cut ends are marked with "…" (a piece that ends a sentence needs no mark after it).
  // Nothing is reworded.
  function excerpt(text, pieces) {
    text = String(text || '');
    if (!pieces || !pieces.length) return text;
    var at = 0, out = [], prevEnd = 0;
    pieces.forEach(function (p, i) {
      var k = text.indexOf(p, at);
      if (k < 0) throw new Error('Quote piece not in the recorded text: "' + p + '"');
      if (i === 0 ? k > 0 : k > prevEnd) out.push('…');
      out.push(p);
      prevEnd = at = k + p.length;
    });
    // a cut after the last piece is marked unless the excerpt already ends a sentence
    if (prevEnd < text.replace(/\s+$/, '').length && !/[.!?]["”']?$/.test(out[out.length - 1])) out.push('…');
    return out.join(' ').replace(/ … /g, ' … ').replace(/^… /, '…').replace(/ …$/, '…');
  }

  // ------------------------------------------------------------------ browser: load a bundle into the page
  function fetchJson(url) { return fetch(url, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(url + ': HTTP ' + r.status); return r.json(); }); }

  return {
    FORMAT: FORMAT,
    create: function (bundle) { return new Replay(bundle); },
    Replay: Replay,
    frameOf: frameOf, stripFrame: stripFrame, diff: diff, excerpt: excerpt, publishedWelfare: publishedWelfare,
    fetch: fetchJson
  };
});
