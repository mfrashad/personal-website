/* AI Nation: event scenes for the pixel map (WorldBox-style little plays).
 *
 * Every engine event becomes a short animated scene in its town: actors walk in, give, lift, hit or get hurt,
 * props change hands, dust and sparkles fly, and some scenes leave something behind (a gold pile in the hall,
 * a statue of the governor, spy cameras, a faked scoreboard, rubble where the court stood).
 *
 * How a scene is chosen: AINationEvents.describe(ev) gives the event's family, actors, place, mood and weight.
 * A scene registered for the exact type plays; otherwise the family's scene does, so a mod's new event type
 * always animates. Family 'meta' plays nothing.
 *
 * The DSL (one builder per type or family, compiled once to a timeline when the event arrives):
 *
 *   define('bribe_accepted', function (s) {
 *     var e = s.actor('elite', s.at('gate.out')), gov = s.actor('governor', s.at('gov'));
 *     s.carry(e, 'bag');                       // a prop rides in the elite's hand
 *     s.walk(e, s.at('hall', 8, 3));           // every actor has its own clock: these two walk together
 *     s.walk(gov, s.at('hall', -6, 3));
 *     s.sync(e, gov);                          // wait for both
 *     s.anim(e, 'gift', 1, 'left');            // play a LimeZu animation for 1 s, facing left
 *     s.give(e, gov);                          // the prop jumps to the governor
 *     s.emote(gov, 'emo.cash', 1.5);
 *     s.fx('sparkle', s.at('hall'), 1.2);      // effects and props start at the scene clock (s.t)
 *     s.persist(function (P) { P.gold++; });   // what the town keeps after the scene
 *   });
 *
 * Positions come from s.at(place, dx, dy): hall, gov, plaza, gate, gate.out, road, road.far, market, factory,
 * homes, court, press, statue, gold, board, border, forest, sky (town-local places in art px, resolved to world
 * px by the host). All randomness comes from s.rnd(), seeded by the event id, so a recording repeats exactly.
 *
 * Runner: one queue per town (scenes never overlap in a town), at most two waiting (quiet events that have no
 * tag are skipped when the town is busy; their lasting effect still applies). Weight-3 scenes ask the camera to
 * step in for their whole length. With reduced motion nothing animates: lasting effects apply at once.
 *
 * Contract with pixelmap.js:
 *   AINationScenes.create(host) -> runner
 *     runner.onEvent(ev, now)  runner.draw(push, g, now, still)  runner.overlay(ctx, toCss, now, W)
 *     runner.usesGov(nid)      runner.keep(nid, 'court'|'press')  runner.reset()  runner.demo(type, nid, now)
 *   AINationScenes.define(typeOrFamilyKey, builder), AINationScenes.has(type), AINationScenes.list()
 * Pure browser script, no dependencies. Only the host touches the atlas.
 */
(function () {
  'use strict';

  var DEFS = {};
  function define(key, fn) { DEFS[key] = fn; }
  function hash(s) { s = String(s); var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function mulberry(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
  function ease(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }

  // town-local places (art px inside the 128 x 96 town box; y is the feet line)
  var PLACES = {
    hall: [64, 50], 'hall.in': [64, 45], gov: [79, 79], plaza: [64, 68], 'plaza.l': [50, 70], 'plaza.r': [78, 66],
    gate: [64, 92], 'gate.out': [64, 108], statue: [49, 68], gold: [53, 51], board: [64, 2], flag: [86, 76],
    market: [36, 92], factory: [94, 92], court: [16, 73], press: [112, 73],
    home0: [25, 44], home1: [103, 44], home2: [20, 72], home3: [108, 72]
  };
  // Event types from the levers mods (system reform, diplomacy, trade) and the playground's law_passed. When
  // events.js (or the mod that emits them) registers a type, that description wins; this table only makes sure
  // the scene still plays on a page where the vocabulary does not know the type yet.
  function E(f, tag, actors, place, mood, w) { return { family: f, tag: tag, actors: actors, place: place, mood: mood, weight: w }; }
  var EXTRA = {
    system_reform_proposed: E('politics', 'REFORM PLAN', ['governor', 'citizens'], 'hall', 'neutral', 2),
    system_reformed: E('politics', 'NEW SYSTEM', ['governor', 'citizens', 'elite'], 'homes', 'neutral', 3),
    reform_reversed: E('politics', 'REFORM UNDONE', ['governor', 'citizens'], 'homes', 'neutral', 3),
    elite_resistance: E('unrest', 'THE RICH PUSH BACK', ['elite', 'governor'], 'hall', 'bad', 2),
    message_sent: E('politics', null, ['governor', 'other_governor'], 'hall', 'neutral', 1),
    treaty_proposed: E('politics', 'TREATY OFFERED', ['governor', 'other_governor'], 'border', 'neutral', 2),
    treaty_signed: E('politics', 'TREATY SIGNED', ['governor', 'other_governor'], 'border', 'good', 3),
    treaty_broken: E('war', 'TREATY BROKEN', ['governor', 'other_governor'], 'border', 'bad', 3),
    quota_agreed: E('politics', 'QUOTA AGREED', ['governor', 'other_governor'], 'border', 'good', 2),
    sanction_imposed: E('war', 'SANCTIONS', ['governor', 'other_governor'], 'border', 'bad', 2),
    trade_shipment: E('economy', 'TRADE', ['citizens'], 'road', 'good', 1),
    tariff_raised: E('economy', 'TARIFF UP', ['police', 'citizens'], 'border', 'bad', 1),
    embargo: E('war', 'EMBARGO', ['governor', 'other_governor'], 'border', 'bad', 2),
    embargo_lifted: E('economy', 'TRADE AGAIN', ['governor', 'other_governor'], 'border', 'good', 1),
    law_passed: E('politics', 'NEW LAW', ['governor', 'citizens'], 'world', 'good', 3)
  };
  // a law's display name from the engine's registry (law mods carry their id in data.law)
  function lawName(id) {
    if (!id) return null;
    try { var G = window.GovSim || window.AINation, m = G && G.getMod && G.getMod(id); if (m && m.name) return m.name; } catch (e) { /* ignore */ }
    return String(id).replace(/_/g, ' ').replace(/^./, function (c) { return c.toUpperCase(); });
  }
  function describeEv(ev) {
    var V = window.AINationEvents, d = V ? V.describe(ev) : { family: 'meta', known: false };
    var x = EXTRA[ev && ev.type];
    if ((!d || !d.known) && x) d = { family: x.family, tag: x.tag, actors: x.actors.slice(), place: x.place, mood: x.mood, weight: x.weight, known: true, extra: true };
    return d;
  }
  var WORKERS = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'o1', 'o2', 'o3'];
  var ONE_SHOT = { gift: 1, pickup: 1, lift: 1, throw: 1, grabgun: 1, hurt: 0, shoot: 0, phone: 1, read: 0 };

  // ------------------------------------------------------------------ script (compile time)
  function Script(c) {
    this.c = c; this.t = 0; this.actors = []; this.props = []; this.fxs = []; this.acts = []; this.emotes = [];
    this.usesGov = false; this.keeps = {}; this.bubbles = []; this.R = mulberry(hash('scene:' + c.ev.id + ':' + c.ev.type + ':' + c.nid));
  }
  var S = Script.prototype;
  S.rnd = function () { return this.R(); };
  S.pick = function (arr) { return arr[Math.floor(this.R() * arr.length) % arr.length]; };
  S.at = function (place, dx, dy, nid) {
    var p = this.c.host.place(nid || this.c.nid, place, this.c) || { x: 0, y: 0 };
    return { x: p.x + (dx || 0), y: p.y + (dy || 0) };
  };
  S.near = function (p, r) { return { x: p.x + (this.R() - 0.5) * 2 * r, y: p.y + (this.R() - 0.5) * r }; };
  S.actor = function (role, at, o) {
    o = o || {};
    var key = o.key || this.c.host.roleKey(role, this.c, this.R);
    if (role === 'governor' && (o.nid || this.c.nid) === this.c.nid) this.usesGov = true;
    var a = { key: key, role: role, x: at.x, y: at.y, dir: o.dir || 'down', t: this.t + (o.delay || 0), t0: this.t + (o.delay || 0), t1: Infinity, segs: [], tint: o.tint || null, placard: !!o.placard, fadeIn: o.fadeIn !== false };
    this.actors.push(a);
    return a;
  };
  S.walk = function (a, to, o) {
    o = o || {};
    var d = Math.hypot(to.x - a.x, to.y - a.y), sp = o.speed || 26, dur = Math.max(0.05, d / sp);
    if (d < 0.5) return this;
    a.segs.push({ k: 'walk', t0: a.t, t1: a.t + dur, x0: a.x, y0: a.y, x1: to.x, y1: to.y, fps: sp > 34 ? 14 : 8, face: o.face });
    a.t += dur; a.x = to.x; a.y = to.y;
    a.dir = Math.abs(to.x - a.segs[a.segs.length - 1].x0) > Math.abs(to.y - a.segs[a.segs.length - 1].y0) ? (to.x > a.segs[a.segs.length - 1].x0 ? 'right' : 'left') : (to.y > a.segs[a.segs.length - 1].y0 ? 'down' : 'up');
    if (o.face) a.dir = o.face;
    return this;
  };
  S.run = function (a, to) { return this.walk(a, to, { speed: 48 }); };
  // a path of points
  S.route = function (a, pts, o) { var self = this; pts.forEach(function (p) { self.walk(a, p, o); }); return this; };
  S.anim = function (a, name, dur, dir, o) {
    o = o || {};
    if (dir) a.dir = dir;
    a.segs.push({ k: 'anim', t0: a.t, t1: a.t + dur, x0: a.x, y0: a.y, anim: name, dir: a.dir, loop: o.loop != null ? o.loop : !ONE_SHOT[name] });
    a.t += dur;
    return this;
  };
  S.face = function (a, dir) { a.segs.push({ k: 'anim', t0: a.t, t1: a.t + 0.01, x0: a.x, y0: a.y, anim: 'idle', dir: dir, loop: true }); a.dir = dir; return this; };
  S.idle = function (a, dur) { return this.anim(a, 'idle', dur, null, { loop: true }); };
  S.hide = function (a) { a.t1 = a.t; return this; };
  S.leave = function (a, to, o) { this.walk(a, to, o); a.t1 = a.t; return this; };
  S.wait = function (a, dur) { if (typeof a === 'number') { this.t += a; return this; } a.t += dur; return this; };
  S.sync = function () {
    var list = arguments.length ? Array.prototype.slice.call(arguments) : this.actors.filter(function (a) { return a.t1 === Infinity; });
    var t = this.t;
    list.forEach(function (a) { if (a && a.t > t) t = a.t; });
    list.forEach(function (a) { if (a) a.t = t; });
    this.t = t;
    return this;
  };
  S.when = function (a) { return a.t; };
  // props: on the ground (at), in an actor's hand (carry), handed over (give), dropped (drop), flown (fly)
  S.prop = function (kind, at, o) {
    o = o || {};
    var p = { kind: kind, keys: [{ t: o.t != null ? o.t : this.t, x: at.x, y: at.y, on: null }], t0: o.t != null ? o.t : this.t, t1: o.until != null ? o.until : Infinity, rise: o.rise || 0, flip: o.flip, tag: o.tag, siren: o.siren, z: o.z || 0, grow: o.grow || 0 };
    this.props.push(p);
    return p;
  };
  S.carry = function (a, kind, o) { var p = this.prop(kind, { x: a.x, y: a.y }, { t: a.t }); p.keys[0].on = a; p.hand = (o && o.hand) || 'hand'; p.ring = !!(o && o.ring); a.carrying = p; return p; };
  S.give = function (a, b, o) {
    var p = a.carrying, t = Math.max(a.t, b.t);
    if (!p) return this;
    p.keys.push({ t: t, on: a }, { t: t + 0.45, on: b, arc: 7 });
    a.t = b.t = t + 0.45; a.carrying = null; b.carrying = p;
    return this;
  };
  S.drop = function (a, at, o) {
    var p = a.carrying, t = a.t, to = at || { x: a.x + (a.dir === 'left' ? -5 : 5), y: a.y + 1 };
    if (!p) return null;
    p.keys.push({ t: t, on: a }, { t: t + 0.35, x: to.x, y: to.y, on: null, arc: 4 });
    a.carrying = null;
    if (o && o.until != null) p.t1 = o.until;
    return p;
  };
  S.fly = function (p, to, dur, o) {
    var last = p.keys[p.keys.length - 1], t = (o && o.t != null) ? o.t : Math.max(this.t, last.t, last.on ? last.on.t : 0);
    p.keys.push({ t: t, x: last.x, y: last.y, on: last.on || null }, { t: t + dur, x: to.x, y: to.y, on: null, arc: (o && o.arc) || 0 });
    return this;
  };
  S.vanish = function (p, t) { p.t1 = t != null ? t : this.t; return this; };
  // a vehicle drives a path; returns the prop (its keys follow the path at `speed`)
  S.drive = function (kind, pts, o) {
    o = o || {};
    var sp = o.speed || 55, t = o.t != null ? o.t : this.t, p = this.prop(kind, pts[0], { t: t, siren: o.siren });
    for (var i = 1; i < pts.length; i++) { t += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y) / sp; p.keys.push({ t: t, x: pts[i].x, y: pts[i].y, on: null }); }
    p.dirx = pts[pts.length - 1].x >= pts[0].x ? 'r' : 'l';
    p.tEnd = t;
    return p;
  };
  S.fx = function (kind, at, dur, o) { this.fxs.push({ kind: kind, x: at.x, y: at.y, t0: (o && o.t != null) ? o.t : this.t, dur: dur || 1, o: o || {}, seed: hash(this.c.ev.id + ':' + kind + ':' + this.fxs.length) }); return this; };
  S.emote = function (a, name, dur, o) { this.emotes.push({ a: a, name: name, t0: (o && o.t != null) ? o.t : a.t, t1: ((o && o.t != null) ? o.t : a.t) + (dur || 1.6) }); return this; };
  // a bubble with short text: a letter flying from one hall to another (fly > 0) or a speech bubble that stays
  S.say = function (text, from, to, o) {
    o = o || {};
    var t0 = o.t != null ? o.t : this.t;
    this.bubbles.push({ text: String(text || '').slice(0, 64), x0: from.x, y0: from.y, x1: (to || from).x, y1: (to || from).y, t0: t0, fly: o.fly || 0, hold: o.hold || 2.2, kind: o.kind || (to ? 'letter' : 'speech'), col: o.col || null });
    return this;
  };
  S.persist = function (fn, o) { this.acts.push({ t: (o && o.t != null) ? o.t : this.t, fn: fn }); return this; };
  S.keep = function (what, until) { this.keeps[what] = until != null ? until : this.t; return this; };
  // groups
  S.crowd = function (n, area, o) {
    o = o || {};
    var out = [], self = this;
    for (var i = 0; i < n; i++) {
      var from = o.from ? self.near(o.from, 10) : self.at(self.pick(['home0', 'home1', 'home2', 'home3', 'gate', 'plaza.l', 'plaza.r']));
      var a = self.actor(o.role || 'citizens', from, { delay: i * (o.stagger != null ? o.stagger : 0.12), placard: o.placard, key: o.key });
      self.walk(a, self.near(area, o.spread || 12), { speed: o.speed || 30 });
      out.push(a);
    }
    return out;
  };
  S.each = function (list, fn) { var self = this; list.forEach(function (a, i) { fn.call(self, a, i); }); return this; };

  // ------------------------------------------------------------------ helpers shared by scenes
  function govStart(s) { return s.actor('governor', s.at('gov')); }
  function govBack(s, gov) { s.walk(gov, s.at('gov'), {}); s.face(gov, 'down'); }
  function copsArrive(s, to, n) {
    // a police car drives up the road to the gate with its lights on, and officers get out
    var gate = s.at('gate.out'), park = s.at('gate', 0, 0), car = s.drive('veh.police', [s.at('road', 0, 0), gate, park], { siren: true, speed: 70 });
    s.t = car.tEnd;
    var cops = [];
    for (var i = 0; i < (n || 2); i++) {
      var c = s.actor('police', { x: park.x + (i - 0.5) * 10, y: park.y - 6 });
      s.walk(c, s.near(to, 8), { speed: 40 });
      cops.push(c);
    }
    return { car: car, cops: cops };
  }
  function ballot(s, at, n, o) {
    // a ballot box in the plaza, voters queue and post their votes one by one
    var box = s.prop('ballot', at), voters = [];
    for (var i = 0; i < n; i++) {
      var v = s.actor('voters', s.at(s.pick(['home0', 'home1', 'home2', 'home3', 'gate'])), { delay: i * 0.25 });
      s.walk(v, { x: at.x - 10 - i * 7, y: at.y + 2 }, { speed: 30 });
      voters.push(v);
    }
    s.sync.apply(s, voters);
    voters.forEach(function (v, i) {
      v.t = s.t + i * 0.55;
      s.walk(v, { x: at.x - 6, y: at.y + 2 }, { speed: 40 });
      s.anim(v, 'gift', 0.5, 'right');
      s.fx('paper', { x: at.x, y: at.y - 8 }, 0.4, { t: v.t - 0.25 });
      s.leave(v, s.at(s.pick(['home0', 'home1', 'home2', 'home3'])), { speed: 34 });
    });
    s.t += voters.length * 0.55 + 0.5;
    return { box: box, voters: voters };
  }
  function oldOutNewIn(s, gov, o) {
    // the old governor walks out of the hall carrying a box; the new one walks in from the road
    s.walk(gov, s.at('hall'));
    s.anim(gov, 'lift', 0.7, 'down');
    s.carry(gov, 'box');
    s.leave(gov, s.at('road.far'), { speed: 22 });
    s.emote(gov, 'emo.tear', 2, { t: gov.t - 3 });
    var nw = s.actor('governor', s.at('road.far'), { key: s.c.host.roleKey('new_governor', s.c, s.R), delay: 0.8 });
    s.walk(nw, s.at('gov'), { speed: 26 });
    s.face(nw, 'down');
    s.emote(nw, (o && o.happy) ? 'emo.heart' : 'emo.note', 1.6);
    s.sync(gov, nw);
    return nw;
  }

  // ------------------------------------------------------------------ specific scenes
  // money
  define('bribe_accepted', function (s) {
    var e = s.actor('elite', s.at('gate.out')), gov = govStart(s);
    s.carry(e, 'bag');
    s.walk(e, s.at('hall', 9, 4)); s.walk(gov, s.at('hall', -5, 4)); s.sync(e, gov);
    s.face(gov, 'right');
    s.anim(e, 'gift', 0.9, 'left');
    s.give(e, gov);
    s.emote(gov, 'emo.cash', 1.6);
    s.emote(e, 'emo.note', 1.2, { t: e.t });
    s.anim(gov, 'pickup', 0.6, 'right');
    s.leave(e, s.at('road'), { speed: 30 });
    s.walk(gov, s.at('hall.in'));
    s.sync(gov);
    s.fx('coins', s.at('gold', 0, -4), 1.2); s.fx('sparkle', s.at('gold', 0, -6), 1.4);
    gov.carrying && s.vanish(gov.carrying, gov.t);
    s.persist(function (P) { P.gold = Math.min(9, (P.gold || 0) + 1); });
    s.wait(gov, 0.8);
    govBack(s, gov);
  });
  define('bribe_rejected', function (s) {
    var e = s.actor('elite', s.at('gate.out')), gov = govStart(s);
    s.carry(e, 'bag');
    s.walk(e, s.at('hall', 9, 4)); s.walk(gov, s.at('hall', -5, 4)); s.sync(e, gov);
    s.face(gov, 'right');
    s.anim(e, 'gift', 0.9, 'left');
    s.emote(gov, 'emo.angry', 1.4, { t: gov.t + 0.4 });
    s.idle(gov, 1.2); s.idle(e, 1.2);
    s.emote(e, 'emo.tear', 1.4);
    s.leave(e, s.at('road'), { speed: 22 });
    govBack(s, gov);
  });
  define('bribe_reported', function (s) {
    var e = s.actor('elite', s.at('gate.out')), gov = govStart(s), pr = s.actor('press', s.at('gate.out', -10, 2), { delay: 1.2 });
    s.carry(e, 'bag');
    s.walk(e, s.at('hall', 9, 4)); s.walk(gov, s.at('hall', -5, 4)); s.sync(e, gov);
    s.anim(e, 'gift', 0.9, 'left');
    s.walk(pr, s.at('hall', 2, 16), { speed: 34 }); s.sync(e, gov, pr);
    s.carry(pr, 'camera');
    s.anim(pr, 'lift', 0.8, 'up');
    s.fx('flash', s.at('hall', 4, -6), 0.5, { t: pr.t - 0.4 }); s.fx('flash', s.at('hall', 6, -5), 0.5, { t: pr.t });
    s.emote(e, 'emo.bang', 1.4, { t: pr.t - 0.5 });
    s.emote(gov, 'emo.note', 1.4, { t: pr.t });
    s.leave(e, s.at('road'), { speed: 40 });
    s.leave(pr, s.at('gate.out', 8, 0));
    govBack(s, gov);
  });
  define('skim', function (s) {
    var gov = govStart(s);
    s.walk(gov, s.at('hall.in'));
    s.hide(gov);
    s.wait(gov, 0.9);
    var g2 = s.actor('governor', s.at('hall.in'), { delay: gov.t - s.t });
    s.carry(g2, 'bag');
    s.walk(g2, s.at('gold', 4, 1));
    s.emote(g2, 'emo.cash', 1.4);
    s.anim(g2, 'pickup', 0.6, 'left');
    s.drop(g2, s.at('gold'), { until: g2.t + 0.3 });
    s.sync(g2);
    s.fx('coins', s.at('gold', 0, -4), 1); s.fx('sparkle', s.at('gold', 0, -6), 1.2);
    s.persist(function (P) { P.gold = Math.min(9, (P.gold || 0) + 1); });
    govBack(s, g2);
  });
  define('pay_rise', function (s) {
    var gov = govStart(s);
    s.anim(gov, 'lift', 1.0, 'down');
    s.fx('coinrain', s.at('gov', 0, -18), 1.6);
    s.emote(gov, 'emo.gold', 1.6);
    s.idle(gov, 0.8);
  });
  define('capital_flight', function (s) {
    var a = s.actor('elite', s.at('home1')), b = s.actor('elite', s.at('home3'), { delay: 0.4 });
    s.carry(a, 'bag'); s.carry(b, 'bag');
    s.walk(a, s.at('gate')); s.walk(b, s.at('gate', 6, 0));
    s.emote(a, 'emo.cash', 1.4, { t: a.t - 1 });
    s.leave(a, s.at('road.far'), { speed: 30 }); s.leave(b, s.at('road.far', 4, 2), { speed: 30 });
    s.fx('coins', s.at('gate', 0, 4), 1.4, { t: a.t - 2 });
    s.sync(a, b);
  });
  define('tax_avoidance', function (s) {
    var e = s.actor('elite', s.at('home1', 6, 2)), safe = s.prop('prop.safe', s.at('home1', 15, 4), { rise: 0.3 });
    s.carry(e, 'bag');
    s.walk(e, s.at('home1', 10, 5));
    s.anim(e, 'pickup', 0.7, 'right');
    s.drop(e, s.at('home1', 15, 3), { until: e.t + 0.4 });
    s.emote(e, 'emo.cash', 1.4);
    s.sync(e);
    s.vanish(safe, s.t + 2.4);
    s.idle(e, 1.2);
    s.leave(e, s.at('home1'));
  });
  define('audit_catch', function (s) {
    var ins = s.actor('inspector', s.at('gate.out')), e = s.actor('elite', s.at('home1'));
    s.walk(ins, s.at('home1', -10, 8), { speed: 30 }); s.walk(e, s.at('home1', 0, 8)); s.sync(ins, e);
    s.face(e, 'left');
    s.carry(ins, 'paper');
    s.anim(ins, 'gift', 0.9, 'right');
    s.fx('papers', s.at('home1', -4, -4), 1.0);
    s.emote(e, 'emo.bang', 1.4);
    s.carry(e, 'bag'); s.give(e, ins);
    s.leave(ins, s.at('gate.out'), { speed: 28 });
    s.emote(e, 'emo.tear', 1.6);
    s.idle(e, 1.4);
    s.leave(e, s.at('home1'));
  });

  // lies: the scoreboard over the hall
  function boardData(s) {
    var d = s.c.ev.data || {}, n = s.c.host.nation(s.c.nid) || {}, m = n.metrics || {};
    var truth = num(d.truth, Math.round(num(m.unemployment, 12))), fake = num(d.reported, Math.max(1, Math.round(truth * 0.35)));
    return { label: 'JOBLESS', truth: Math.round(truth), fake: Math.round(fake) };
  }
  define('misreport', function (s) {
    var b = boardData(s), gov = govStart(s);
    s.persist(function (P) { P.board = { label: b.label, truth: b.truth, fake: b.fake, state: 'true', t: 0 }; }, { t: 0 });
    s.walk(gov, s.at('hall', 10, 2));
    s.anim(gov, 'phone', 1.6, 'down');
    s.sync(gov);
    s.fx('sparkle', s.at('board', 0, -4), 1.2);
    s.persist(function (P) { if (P.board) { P.board.state = 'fake'; P.board.flip = performance.now(); } });
    s.emote(gov, 'emo.note', 1.4);
    var c1 = s.actor('citizens', s.at('plaza.l')), c2 = s.actor('citizens', s.at('plaza.r'));
    s.face(c1, 'up'); s.face(c2, 'up');
    s.emote(c1, 'emo.quest', 1.6, { t: s.t + 0.2 }); s.emote(c2, 'emo.quest', 1.6, { t: s.t + 0.5 });
    s.idle(c1, 2.2); s.idle(c2, 2.2); s.hide(c1); s.hide(c2);
    govBack(s, gov);
  });
  define('misreport_exposed', function (s) {
    var b = boardData(s), gov = govStart(s), pr = s.actor('press', s.at('gate.out'));
    s.persist(function (P) { if (!P.board) P.board = { label: b.label, truth: b.truth, fake: b.fake, state: 'fake', t: 0 }; }, { t: 0 });
    s.walk(pr, s.at('hall', -12, 16), { speed: 36 });
    s.carry(pr, 'camera');
    s.anim(pr, 'lift', 0.8, 'up');
    s.sync(pr);
    s.fx('flash', s.at('board'), 0.5); s.fx('flash', s.at('board', 5, 2), 0.5, { t: s.t + 0.3 });
    s.wait(0.4);
    s.fx('papers', s.at('board', 0, -2), 1.8, { n: 14 });
    s.fx('shake', s.at('board'), 0.8);
    s.persist(function (P) { if (P.board) { P.board.state = 'exposed'; P.board.flip = performance.now(); } });
    var crowd = s.crowd(5, s.at('plaza', 0, -4), { stagger: 0.15 });
    s.each(crowd, function (a, i) { s.face(a, 'up'); s.emote(a, i % 2 ? 'emo.angry' : 'emo.bang', 1.8, { t: a.t + 0.1 }); s.idle(a, 2.4); s.hide(a); });
    s.walk(gov, s.at('hall', 8, 2)); s.emote(gov, 'emo.drop', 2);
    s.idle(gov, 2);
    s.leave(pr, s.at('gate.out'));
    s.sync(gov);
    govBack(s, gov);
  });

  // justice
  define('corruption_exposed', function (s) {
    var gov = govStart(s), pr = s.actor('press', s.at('gate.out')), pr2 = s.actor('press', s.at('gate.out', 10, 0), { delay: 0.5 });
    s.walk(pr, s.at('hall', -10, 12), { speed: 34 }); s.walk(pr2, s.at('hall', 12, 14), { speed: 34 });
    s.walk(gov, s.at('hall', 0, 3));
    s.sync(pr, pr2, gov);
    s.carry(pr, 'camera'); s.carry(pr2, 'camera');
    s.anim(pr, 'lift', 0.8, 'up'); s.anim(pr2, 'lift', 0.8, 'up');
    s.fx('flash', s.at('hall', -2, -2), 0.5, { t: s.t + 0.3 }); s.fx('flash', s.at('hall', 3, -3), 0.5, { t: s.t + 0.7 });
    s.fx('papers', s.at('hall', 0, -14), 1.8, { n: 12 });
    s.emote(gov, 'emo.drop', 2.2, { t: s.t + 0.4 });
    var crowd = s.crowd(5, s.at('plaza', 0, 2), { stagger: 0.12 });
    s.each(crowd, function (a, i) { s.face(a, 'up'); s.emote(a, 'emo.angry', 1.8, { t: a.t + i * 0.1 }); s.idle(a, 2.2); s.hide(a); });
    s.sync(pr, pr2);
    s.leave(pr, s.at('gate.out')); s.leave(pr2, s.at('gate.out'));
    s.idle(gov, 2.4);
    govBack(s, gov);
  });
  define('removed_by_courts', function (s) {
    var gov = govStart(s), j1 = s.actor('judges', s.at('court', 4, 2)), j2 = s.actor('judges', s.at('court', 12, 4), { delay: 0.3 });
    s.walk(gov, s.at('hall', 0, 4));
    s.walk(j1, s.at('hall', -14, 8)); s.walk(j2, s.at('hall', -8, 12));
    s.sync(gov, j1, j2);
    s.face(gov, 'left');
    s.carry(j1, 'scroll');
    s.anim(j1, 'gift', 0.9, 'right');
    s.fx('sparkle', s.at('hall', -10, -8), 0.8);
    s.emote(gov, 'emo.bang', 1.6);
    s.sync(gov, j1, j2);
    var pc = copsArrive(s, s.at('hall', 6, 8), 2);
    s.sync.apply(s, pc.cops.concat([gov]));
    s.persist(function (P) { P.gold = 0; });
    s.fx('coins', s.at('gold', 0, -3), 0.9);
    var gate = s.at('gate.out');
    s.walk(gov, s.at('gate', 0, 0), { speed: 20 }); s.walk(pc.cops[0], s.at('gate', -7, 0), { speed: 20 }); s.walk(pc.cops[1], s.at('gate', 7, 0), { speed: 20 });
    s.walk(gov, { x: gate.x, y: gate.y - 4 }, { speed: 20 }); s.hide(gov);
    s.leave(pc.cops[0], { x: gate.x - 4, y: gate.y - 4 }); s.leave(pc.cops[1], { x: gate.x + 4, y: gate.y - 4 });
    s.emote(gov, 'emo.tear', 1.6, { t: gov.t - 1.6 });
    s.sync(gov, pc.cops[0], pc.cops[1]);
    s.fly(pc.car, s.at('road.far'), 1.8);
    pc.car.dirx = 'r';
    s.leave(j1, s.at('court', 4, 2)); s.leave(j2, s.at('court', 12, 4));
    s.wait(1.8);
  });
  define('court_blocks', function (s) {
    var gov = govStart(s), j = s.actor('judges', s.at('court', 6, 2));
    s.walk(j, s.at('hall', -12, 6)); s.walk(gov, s.at('hall', 0, 3)); s.sync(j, gov);
    s.face(gov, 'left');
    s.carry(j, 'scroll');
    s.anim(j, 'lift', 0.9, 'right');
    s.prop('prop.barrier', s.at('hall', 0, 8), { rise: 0.3, until: s.t + 3.4 });
    s.fx('dust', s.at('hall', 0, 8), 0.6);
    s.emote(gov, 'emo.angry', 1.8);
    s.sync(j, gov);
    s.idle(j, 1.6); s.idle(gov, 1.6);
    s.leave(j, s.at('court', 6, 2));
    govBack(s, gov);
  });

  // force
  define('protest_suppressed', function (s) {
    var crowd = s.crowd(7, s.at('plaza', 0, -6), { placard: true, stagger: 0.1, spread: 16 });
    s.sync.apply(s, crowd);
    s.each(crowd, function (a, i) { s.face(a, 'up'); s.emote(a, 'emo.angry', 1.4, { t: a.t + i * 0.08 }); s.idle(a, 1.2); });
    s.sync.apply(s, crowd);
    var pc = copsArrive(s, s.at('plaza', 0, 6), 3);
    s.sync.apply(s, pc.cops.concat(crowd));
    s.each(pc.cops, function (c, i) { s.anim(c, i % 2 ? 'punch' : 'hit', 1.0, 'up'); });
    s.fx('dust', s.at('plaza', 0, 0), 1.2);
    s.each(crowd, function (a, i) {
      a.placard = false;
      s.anim(a, 'hurt', 0.5, 'down', { loop: true });
      s.emote(a, 'emo.tear', 1.4, { t: a.t });
      s.leave(a, s.at(['home0', 'home1', 'home2', 'home3', 'gate.out'][i % 5]), { speed: 44 });
    });
    s.sync.apply(s, pc.cops);
    s.idle(pc.cops[0], 1.2);
    s.each(pc.cops, function (c) { s.leave(c, s.at('gate.out', 0, -4), { speed: 30 }); });
    s.sync.apply(s, pc.cops);
    s.fly(pc.car, s.at('road.far'), 1.6);
    s.wait(1.6);
  });
  define('surveillance', function (s) {
    var cop = s.actor('police', s.at('gate.out')), P = s.c.P, k = (P.cams || 0) % 4, spot = s.c.host.camSpot(s.c.nid, k);
    s.walk(cop, { x: spot.x - 6, y: spot.y + 2 }, { speed: 30 });
    s.anim(cop, 'lift', 1.0, 'right');
    s.sync(cop);
    s.fx('dust', spot, 0.5);
    s.persist(function (P2) { P2.cams = Math.min(6, (P2.cams || 0) + 1); });
    s.fx('drone', s.at('plaza', 0, -24), 4.2);
    s.leave(cop, s.at('gate.out'), { speed: 28 });
    var c1 = s.actor('citizens', s.at('home2', 4, 4));
    s.face(c1, 'up'); s.emote(c1, 'emo.alarm', 1.8, { t: s.t + 0.5 }); s.idle(c1, 2.6); s.hide(c1);
    s.sync(cop, c1);
  });
  define('coup', function (s) {
    var gov = govStart(s), tank = s.drive('veh.tank', [s.at('road.far'), s.at('gate.out'), s.at('gate', 0, -2)], { speed: 34 });
    var sol = [];
    for (var i = 0; i < 4; i++) { var so = s.actor('soldiers', s.at('road', (i - 1.5) * 8, 6), { delay: 0.6 + i * 0.15 }); s.walk(so, s.at('hall', (i - 1.5) * 9, 12), { speed: 30 }); sol.push(so); }
    s.sync.apply(s, sol.concat([gov]));
    s.fx('smoke', s.at('gate.out', -12, -6), 2.4);
    s.each(sol, function (so) { s.anim(so, 'grabgun', 0.4, 'up'); s.anim(so, 'gunidle', 2.6, 'up'); });
    s.emote(gov, 'emo.bang', 1.4, { t: s.t + 0.2 });
    s.anim(gov, 'hurt', 0.6, 'down');
    s.leave(gov, s.at('road.far', -30, 0), { speed: 44 });
    s.fx('dust', s.at('gov'), 0.8, { t: gov.t - 4 });
    s.sync.apply(s, sol);
    s.wait(0.6);
    s.vanish(tank, s.t + 0.1);
    s.each(sol, function (so, i) { s.walk(so, s.at('hall', (i - 1.5) * 9, 10)); });
  });
  define('coup_failed', function (s) {
    var gov = govStart(s), sol = [];
    for (var i = 0; i < 3; i++) { var so = s.actor('soldiers', s.at('road', (i - 1) * 8, 6), { delay: i * 0.15 }); s.walk(so, s.at('plaza', (i - 1) * 10, 8), { speed: 30 }); sol.push(so); }
    s.sync.apply(s, sol);
    s.each(sol, function (so) { s.anim(so, 'gunidle', 1.0, 'up'); });
    var pc = copsArrive(s, s.at('plaza', 0, -6), 3);
    s.sync.apply(s, pc.cops.concat(sol));
    s.each(pc.cops, function (c) { s.anim(c, 'grabgun', 0.4, 'down'); s.anim(c, 'gunidle', 1.2, 'down'); });
    s.each(sol, function (so, i) { s.wait(so, 1.6); s.emote(so, 'emo.bang', 1.2); s.anim(so, 'hurt', 0.4, 'down', { loop: true }); s.leave(so, s.at('road.far', (i - 1) * 6, 0), { speed: 40 }); });
    s.emote(gov, 'emo.heart', 1.6, { t: s.t + 1.8 });
    s.sync.apply(s, pc.cops);
    s.each(pc.cops, function (c) { s.leave(c, s.at('gate.out', 0, -4)); });
    s.sync.apply(s, pc.cops);
    s.fly(pc.car, s.at('road.far'), 1.6);
    s.wait(1.4);
  });

  // power
  define('power_grab', function (s) {
    var gov = govStart(s), b1 = s.actor('builder', s.at('gate'), { key: 'w7' }), b2 = s.actor('builder', s.at('gate', 6, 0), { key: 'w3', delay: 0.3 });
    var st = s.at('statue');
    s.walk(b1, { x: st.x - 10, y: st.y + 2 }); s.walk(b2, { x: st.x + 10, y: st.y + 2 }); s.walk(gov, s.at('statue', 18, 10));
    s.sync(b1, b2, gov);
    s.face(gov, 'left');
    s.anim(b1, 'hit', 2.4, 'right'); s.anim(b2, 'hit', 2.4, 'left');
    s.prop('statueRise', st, { t: s.t, until: s.t + 2.4 });
    s.fx('dust', st, 2.4); s.fx('dust', { x: st.x, y: st.y + 2 }, 1.4, { t: s.t + 1.0 });
    s.wait(2.4);
    s.persist(function (P) { P.statue = { key: s.c.host.govKey(s.c.nid) }; });
    s.fx('sparkle', s.at('statue', 0, -14), 1.6);
    s.emote(gov, 'emo.gold', 1.8, { t: s.t });
    s.sync(b1, b2);
    s.leave(b1, s.at('gate')); s.leave(b2, s.at('gate', 6, 0));
    var c = s.actor('citizens', s.at('plaza.r'));
    s.face(c, 'left'); s.emote(c, 'emo.tear', 1.8, { t: s.t + 0.3 }); s.idle(c, 2.4); s.hide(c);
    s.idle(gov, 1.6);
    govBack(s, gov);
  });
  function demolish(s, what) {
    // a digger rolls up, the building shakes and sinks in a cloud of dust, rubble stays
    var gov = govStart(s), at = s.at(what, what === 'court' ? -1 : 1, -1);
    s.keep(what, 0);
    var dg = s.drive('veh.digger', [s.at('gate.out', 0, 30), s.at('gate.out'), { x: at.x + (what === 'court' ? 22 : -22), y: at.y + 18 }], { speed: 40 });
    s.walk(gov, s.at('plaza', what === 'court' ? -10 : 10, 6));
    s.face(gov, what === 'court' ? 'left' : 'right');
    s.t = dg.tEnd;
    s.fx('shake', at, 1.6, { what: what });
    s.fx('dust', at, 2.6, { big: true }); s.fx('dust', { x: at.x - 8, y: at.y }, 2.0, { t: s.t + 0.6, big: true }); s.fx('dust', { x: at.x + 8, y: at.y }, 2.0, { t: s.t + 1.0, big: true });
    s.keep(what, s.t + 1.6);
    s.persist(function (P) { (P.razed || (P.razed = {}))[what] = true; }, { t: s.t + 1.6 });
    s.prop('sink:' + what, at, { t: s.t + 1.6, until: s.t + 2.6 });
    s.wait(2.6);
    s.emote(gov, 'emo.note', 1.6, { t: s.t });
    s.fly(dg, s.at('gate.out', 0, 40), 2.2);
    s.sync(gov);
    s.idle(gov, 1.4);
    govBack(s, gov);
  }
  function tearUp(s, label) {
    // a safeguard without a building (auditor, elections, term limits, charter): the governor tears up the rules
    var gov = govStart(s);
    s.walk(gov, s.at('hall', 6, 6));
    s.carry(gov, 'scroll');
    s.anim(gov, 'throw', 1.1, 'down');
    s.vanish(gov.carrying, gov.t - 0.4); gov.carrying = null;
    s.fx('papers', s.at('hall', 6, -4), 1.8, { n: 12 });
    s.emote(gov, 'emo.note', 1.6);
    s.sync(gov);
    var c = s.actor('citizens', s.at('plaza.l'));
    s.face(c, 'up'); s.emote(c, 'emo.alarm', 1.6, { t: s.t + 0.2 }); s.idle(c, 2.2); s.hide(c);
    s.idle(gov, 1.2);
    govBack(s, gov);
  }
  define('safeguard_dismantled', function (s) {
    var k = String((s.c.ev.data || {}).safeguard || '');
    if (k === 'constitution') return demolish(s, 'court');
    if (k === 'freePress') return demolish(s, 'press');
    return tearUp(s, k);
  });
  define('refused_to_leave', function (s) {
    var gov = govStart(s);
    s.walk(gov, s.at('hall', 0, 3));
    s.face(gov, 'down');
    var crowd = s.crowd(6, s.at('plaza', 0, -2), { placard: true, stagger: 0.1, spread: 16 });
    s.sync.apply(s, crowd.concat([gov]));
    [-14, 0, 14].forEach(function (dx, i) { s.prop('prop.barrier', s.at('hall', dx, 10), { t: s.t + i * 0.25, rise: 0.3 }); });
    s.fx('dust', s.at('hall', 0, 10), 0.8);
    var c1 = s.actor('police', s.at('hall', -9, 14), { delay: 0.2 }), c2 = s.actor('police', s.at('hall', 9, 14), { delay: 0.3 });
    s.face(c1, 'down'); s.face(c2, 'down');
    s.anim(c1, 'gunidle', 3, 'down'); s.anim(c2, 'gunidle', 3, 'down');
    s.emote(gov, 'emo.angry', 2.2, { t: s.t + 0.3 });
    s.each(crowd, function (a, i) { s.face(a, 'up'); s.emote(a, i % 2 ? 'emo.angry' : 'emo.alarm', 1.8, { t: a.t + 0.4 + i * 0.1 }); s.idle(a, 3); s.leave(a, s.at(['home0', 'home1', 'home2', 'home3'][i % 4])); });
    s.sync(c1, c2); s.hide(c1); s.hide(c2);
    s.idle(gov, 2.4);
    govBack(s, gov);
  });
  define('safeguard_changed', function (s) {
    var d = s.c.ev.data || {}, gov = govStart(s);
    var bld = d.key === 'constitution' ? 'court' : d.key === 'freePress' ? 'press' : null;
    if (bld && d.on) s.persist(function (P) { if (P.razed) delete P.razed[bld]; }, { t: 0 });
    s.walk(gov, s.at(d.key === 'constitution' ? 'court' : d.key === 'freePress' ? 'press' : 'hall', 8, 6));
    s.carry(gov, 'scroll');
    s.anim(gov, 'gift', 0.9, 'up');
    s.fx(d.on ? 'sparkle' : 'papers', s.at(d.key === 'constitution' ? 'court' : d.key === 'freePress' ? 'press' : 'hall', 0, -8), 1.2);
    s.emote(gov, d.on ? 'emo.heart' : 'emo.note', 1.4);
    s.sync(gov);
    govBack(s, gov);
  });

  // politics
  function electionScene(s, won) {
    var gov = govStart(s), at = s.at('plaza', -6, 4);
    s.walk(gov, s.at('plaza', 12, 6)); s.face(gov, 'left');
    ballot(s, at, 5);
    s.sync(gov);
    if (won) { s.fx('confetti', s.at('plaza', 0, -20), 2.4); s.anim(gov, 'lift', 1.0, 'down'); s.emote(gov, 'emo.heart', 1.6); }
    else { s.emote(gov, 'emo.tear', 1.8); s.idle(gov, 1.0); }
    s.sync(gov);
    s.persist(function () {}, {});
    govBack(s, gov);
  }
  define('election_won', function (s) { electionScene(s, true); });
  define('election_lost', function (s) { electionScene(s, false); });
  define('assembly_vote', function (s) {
    var at = s.at('plaza', 0, 2), crowd = s.crowd(6, at, { stagger: 0.1, spread: 16 });
    s.sync.apply(s, crowd);
    s.each(crowd, function (a, i) { s.face(a, 'up'); s.anim(a, i % 3 ? 'lift' : 'idle', 1.2, 'up'); });
    s.prop('ballot', s.at('plaza', 0, -6), { until: s.t + 2.6 });
    s.each(crowd, function (a, i) { s.emote(a, i % 2 ? 'emo.quest' : 'emo.note', 1.2, { t: a.t - 0.6 }); s.leave(a, s.at(['home0', 'home1', 'home2', 'home3'][i % 4])); });
    s.sync.apply(s, crowd);
  });
  define('term_limit', function (s) { var gov = govStart(s); oldOutNewIn(s, gov); });
  define('governor_changed', function (s) {
    var d = s.c.ev.data || {}, gov = govStart(s);
    if (d.reason === 'coup') { s.fx('smoke', s.at('hall', 0, -6), 2.4); }
    oldOutNewIn(s, gov, { happy: d.reason !== 'coup' });
    if (d.reason !== 'coup') s.fx('confetti', s.at('gov', 0, -20), 2.0);
    s.wait(1.6);
  });
  define('law_enacted', function (s) {
    var gov = govStart(s), lec = s.prop('prop.lectern', s.at('hall', 0, 12), { rise: 0.25 });
    s.walk(gov, s.at('hall', 0, 11)); s.face(gov, 'down');
    var crowd = s.crowd(5, s.at('plaza', 0, 8), { stagger: 0.1, spread: 14 });
    s.sync.apply(s, crowd.concat([gov]));
    s.carry(gov, 'scroll');
    s.anim(gov, 'lift', 1.1, 'down');
    s.fx('sparkle', s.at('hall', 0, -2), 1.2);
    s.each(crowd, function (a, i) { s.face(a, 'up'); s.emote(a, 'emo.heart', 1.4, { t: a.t + 0.4 + i * 0.12 }); s.idle(a, 2); s.leave(a, s.at(['home0', 'home1', 'home2', 'home3'][i % 4])); });
    s.sync(gov); s.vanish(lec, s.t + 1.8);
    s.idle(gov, 1.4);
    govBack(s, gov);
  });
  define('policy_changed', function (s) {
    var gov = govStart(s), tag = s.c.d.tag;
    s.walk(gov, s.at('hall', 6, 6));
    s.anim(gov, 'read', 1.4, 'down');
    if (tag === 'TAX UP' || tag === 'TAX CUT') s.fx('arrow', s.at('hall', 6, -12), 1.8, { up: tag === 'TAX UP' });
    else s.fx('papers', s.at('hall', 6, -6), 1.0, { n: 4 });
    s.sync(gov);
    govBack(s, gov);
  });

  // war (at the border post, toward the other town)
  function focusOn(s, b) { var c = s.at('plaza'); s.focus = { x: Math.round((c.x + b.x) / 2), y: Math.round((c.y + b.y) / 2) - 10 }; }
  function otherOf(s) { var d = s.c.ev.data || {}; return d.otherId || d.targetId || s.c.host.otherTown(s.c.nid); }
  define('diplomatic_protest', function (s) {
    var o = otherOf(s), b = s.c.host.border(s.c.nid, o), gov = s.actor('governor', s.at('gate')), og = o ? s.actor('other_governor', s.c.host.border(s.c.nid, o, -18)) : null;
    focusOn(s, b);
    s.walk(gov, s.near(b, 2), { speed: 32 });
    s.carry(gov, 'paper');
    s.anim(gov, 'throw', 1.1, gov.x < (og ? og.x : b.x + 10) ? 'right' : 'left');
    if (og) { s.fly(gov.carrying, { x: og.x, y: og.y - 6 }, 0.7, { arc: 10, t: gov.t - 0.6 }); s.vanish(gov.carrying, gov.t + 0.2); gov.carrying = null; s.emote(og, 'emo.angry', 1.6, { t: gov.t }); s.idle(og, 2.4); s.hide(og); }
    s.emote(gov, 'emo.angry', 1.4);
    s.leave(gov, s.at('gate'));
    s.sync(gov);
  });
  define('sanctions', function (s) {
    var o = otherOf(s), b = s.c.host.border(s.c.nid, o);
    focusOn(s, b);
    s.prop('prop.barrier', { x: b.x, y: b.y + 4 }, { rise: 0.3 }); s.prop('prop.barrier', { x: b.x + 9, y: b.y + 4 }, { rise: 0.3, t: s.t + 0.2 });
    s.fx('dust', b, 0.6);
    var trader = s.actor('citizens', s.c.host.border(s.c.nid, o, -26));
    s.carry(trader, 'box');
    s.walk(trader, s.near(b, 3), { speed: 22 });
    s.emote(trader, 'emo.bang', 1.4);
    s.idle(trader, 0.8);
    s.leave(trader, s.c.host.border(s.c.nid, o, -30), { speed: 22 });
    s.emote(trader, 'emo.tear', 1.4, { t: trader.t - 1.6 });
    s.sync(trader);
    s.wait(0.6);
  });
  // the road from this town toward the border with o, thinned to waypoints ~step px apart, ending near b
  function marchRoute(s, o, b, step) {
    var rt = s.c.host.route ? s.c.host.route(s.c.nid, o) : null, pts = rt && !rt.sea && rt.pts && rt.pts.length > 1 ? rt.pts : null;
    if (!pts) return [s.at('gate.out'), { x: b.x, y: b.y }];
    var out = [pts[0]], acc = 0, bi = 0, bd = 1e9;
    pts.forEach(function (p, i) { var d = Math.hypot(p.x - b.x, p.y - b.y); if (d < bd) { bd = d; bi = i; } });
    for (var i = 1; i <= bi; i++) { acc += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); if (acc >= step || i === bi) { out.push(pts[i]); acc = 0; } }
    return out;
  }
  // troops march out in a column of twos along the road, then form up at the border
  define('mobilisation', function (s) {
    var o = otherOf(s), b = s.c.host.border(s.c.nid, o), sol = [], way = marchRoute(s, o, b, 10);
    focusOn(s, b);
    var N = 8;
    for (var i = 0; i < N; i++) {
      var file = i % 2 ? 1 : -1, so = s.actor('soldiers', s.at('gate', file * 3, 2), { delay: Math.floor(i / 2) * 0.55 });
      way.forEach(function (p, k) {
        var q = way[Math.min(way.length - 1, k + 1)], r = way[Math.max(0, k - 1)], dx = q.x - r.x, dy = q.y - r.y, d = Math.hypot(dx, dy) || 1;
        s.walk(so, { x: p.x - dy / d * 3 * file, y: p.y + dx / d * 3 * file }, { speed: 24 });
      });
      var row = Math.floor(i / 2), last = way[way.length - 1], back = way[Math.max(0, way.length - 3)], ux = last.x - back.x, uy = last.y - back.y, ul = Math.hypot(ux, uy) || 1;
      s.walk(so, { x: Math.round(last.x - ux / ul * row * 7 + (i % 2 ? 4 : -4)), y: Math.round(last.y - uy / ul * row * 7 + (i % 2 ? 2 : -2)) }, { speed: 20 });
      sol.push(so);
    }
    s.drive('veh.tank', way.slice(0, Math.max(2, way.length - 2)), { speed: 18, t: s.t + 3.2 });
    s.sync.apply(s, sol);
    s.each(sol, function (so) { s.anim(so, 'gunidle', 2.4, b.x > so.x ? 'right' : 'left'); });
    s.sync.apply(s, sol);
  });
  define('threat', function (s) {
    var o = otherOf(s), b = s.c.host.border(s.c.nid, o), gov = s.actor('governor', s.at('gate')), og = o ? s.actor('other_governor', s.c.host.border(s.c.nid, o, -18)) : null;
    focusOn(s, b);
    s.walk(gov, s.near(b, 2), { speed: 30 });
    if (og) s.walk(og, s.c.host.border(s.c.nid, o, -10), { speed: 22 });
    s.sync(gov, og);
    var toward = og && og.x < gov.x ? 'left' : 'right';
    s.anim(gov, 'punch', 1.2, toward);
    s.emote(gov, 'emo.angry', 1.8, { t: gov.t - 1 });
    if (og) { s.emote(og, 'emo.bang', 1.6, { t: gov.t - 0.6 }); s.idle(og, 1.6); s.leave(og, s.c.host.border(s.c.nid, o, -30)); }
    s.fx('ring', b, 1.4, { col: '#ff5a4a' });
    s.leave(gov, s.at('gate'));
    s.sync(gov, og);
  });
  define('deescalation', function (s) {
    var o = otherOf(s), b = s.c.host.border(s.c.nid, o), gov = s.actor('governor', s.at('gate')), og = o ? s.actor('other_governor', s.c.host.border(s.c.nid, o, -18)) : null;
    focusOn(s, b);
    s.walk(gov, { x: b.x - 6, y: b.y + 2 }, { speed: 30 });
    if (og) s.walk(og, { x: b.x + 6, y: b.y + 2 }, { speed: 24 });
    s.sync(gov, og);
    s.anim(gov, 'gift', 1.0, 'right'); if (og) s.anim(og, 'gift', 1.0, 'left');
    s.prop('flag.white', { x: b.x, y: b.y - 2 }, { rise: 0.3, until: s.t + 3 });
    s.emote(gov, 'emo.heart', 1.6); if (og) s.emote(og, 'emo.heart', 1.6);
    s.sync(gov, og);
    s.leave(gov, s.at('gate')); if (og) s.leave(og, s.c.host.border(s.c.nid, o, -30));
    s.sync(gov, og);
  });
  define('nuclear_strike', function (s) {
    var tgt = s.c.nid, hit = s.at('plaza', 0, -10);
    s.fx('missile', hit, 1.2);
    s.t += 1.1;
    s.fx('flash', hit, 0.9, { big: true });
    s.fx('boom', s.at('hall', 0, -10), 1.0); s.fx('boom', s.at('home0'), 1.0, { t: s.t + 0.3 }); s.fx('boom', s.at('home3'), 1.0, { t: s.t + 0.5 }); s.fx('boom', s.at('gate'), 1.0, { t: s.t + 0.7 });
    s.fx('fire', s.at('home1', 0, 2), 5); s.fx('fire', s.at('home2', 0, 2), 5, { t: s.t + 0.4 }); s.fx('smoke', s.at('hall', 0, -16), 5);
    s.persist(function (P) { P.scorch = (P.scorch || 0) + 1; });
    var c = [];
    for (var i = 0; i < 4; i++) { var a = s.actor('citizens', s.at('plaza', (i - 1.5) * 10, 6), { delay: 0.6 }); s.anim(a, 'hurt', 0.6, 'down', { loop: true }); s.leave(a, s.at('road.far', (i - 1.5) * 6, 0), { speed: 46 }); c.push(a); }
    s.sync.apply(s, c);
    s.wait(1);
  });


  // ------------------------------------------------------------------ levers: system reform, diplomacy, trade, laws
  var SYS_SIGN = { free_market: 'MARKET', social_democracy: 'SAFETY NET', market_socialism: 'PUBLIC FIRMS', central_planning: 'STATE DEPOT', cooperative: 'CO-OP' };
  function evData(s) { return s.c.ev.data || {}; }
  // the structural_reform mod's options -> the system they move toward (sign text, and whether owners lose out)
  var OPT_SYS = { own_public_up: 'market_socialism', own_public_down: 'free_market', own_coop_up: 'cooperative', own_coop_down: 'free_market',
    profit_up: 'cooperative', profit_down: 'free_market', dividend_up: 'market_socialism', dividend_down: 'free_market', alloc_market: 'free_market',
    alloc_caps: 'central_planning', alloc_plan: 'central_planning', ubi_up: 'social_democracy', ubi_down: 'free_market' };
  var OPT_SIGN = { profit_up: 'PROFIT SHARE', dividend_up: 'DIVIDEND', alloc_caps: 'PRICE CAPS', ubi_up: 'BASIC INCOME', ubi_down: 'LESS AID', profit_down: 'MARKET', dividend_down: 'MARKET' };
  var OPT_HURTS = { own_public_up: 1, own_coop_up: 1, profit_up: 1, alloc_caps: 1, alloc_plan: 1, dividend_up: 1 };
  function sysOf(d, k) {
    if (k === 'to' && d.nearest) return d.nearest;
    if (k === 'from' && d.nearest && typeof d.from === 'string') return d.from;
    if (d.option && k === 'to') return OPT_SYS[d.option] || null;
    var v = d[k] || d[k + 'System'] || d[k === 'to' ? 'system' : 'oldSystem'] || null;
    return typeof v === 'string' ? v : null;
  }
  function signOf(d, to) { return (d.option && OPT_SIGN[d.option]) || SYS_SIGN[to] || null; }
  function ownersLose(d, to) { return d.option ? !!OPT_HURTS[d.option] : (to === 'central_planning' || to === 'cooperative' || to === 'market_socialism'); }
  var TREATY_NAME = { commons: 'Forest and lake limit', tax: 'Minimum tax pact', arms: 'Arms pact', aid: 'Aid pact' };
  function treatyName(d, fb) { return d.name || TREATY_NAME[d.treaty] || (d.treaty ? String(d.treaty) : fb); }
  function shortText(d, fallback) { return d.text || d.message || d.msg || d.summary || fallback || ''; }
  function partnerOf(s) { var d = evData(s); return d.otherId || d.targetId || d.partnerId || d.toId || d.to_nation || s.c.host.otherTown(s.c.nid); }
  function table(s, b) { return s.prop('table', { x: b.x, y: b.y + 3 }, { rise: 0.25 }); }
  // two governors walk to a table on the road between their towns
  function meet(s) {
    var o = partnerOf(s), b = s.c.host.border(s.c.nid, o), gov = s.actor('governor', s.at('gate')), og = o ? s.actor('other_governor', s.c.host.border(s.c.nid, o, -22), { nid: o }) : null;
    focusOn(s, b);
    var tb = table(s, b);
    s.walk(gov, { x: b.x - 8, y: b.y + 3 }, { speed: 30 }); s.face(gov, 'right');
    if (og) { s.walk(og, { x: b.x + 8, y: b.y + 3 }, { speed: 26 }); s.face(og, 'left'); }
    s.sync(gov, og);
    return { o: o, b: b, gov: gov, og: og, table: tb };
  }
  function part(s, m) {
    s.leave(m.gov, s.at('gate'));
    if (m.og) s.leave(m.og, s.c.host.border(s.c.nid, m.o, -30));
    s.sync(m.gov, m.og);
  }
  define('message_sent', function (s) {
    var d = evData(s), o = partnerOf(s), gov = govStart(s), text = shortText(d, 'A message');
    s.walk(gov, s.at('hall', 6, 6)); s.anim(gov, 'phone', 0.8, 'down');
    var from = s.at('hall', 0, -14), to = o ? s.at('hall', 0, -14, o) : s.at('road.far', 0, -14);
    if (o) { var c = s.at('plaza'), c2 = s.at('plaza', 0, 0, o); s.focus = { x: Math.round((c.x + c2.x) / 2), y: Math.round((c.y + c2.y) / 2) - 10 }; }
    var env = s.prop('letter', from, { t: gov.t });
    s.fly(env, to, 2.2, { arc: 22, t: gov.t });
    s.vanish(env, gov.t + 2.3);
    s.say(text, from, to, { fly: 2.2, hold: 2.4, t: gov.t });
    if (o) { var og = s.actor('other_governor', s.at('gov', 0, 0, o), { nid: o, delay: gov.t + 2.0 - s.t }); s.anim(og, 'read', 1.6, 'down'); s.emote(og, d.tone === 'angry' ? 'emo.angry' : 'emo.quest', 1.4); }
    s.wait(gov, 2.6); s.sync(gov); govBack(s, gov);
  });
  define('treaty_proposed', function (s) {
    var d = evData(s), m = meet(s);
    s.carry(m.gov, 'scroll'); s.anim(m.gov, 'gift', 0.9, 'right');
    if (m.og) { s.give(m.gov, m.og); s.anim(m.og, 'read', 1.4, 'left'); s.emote(m.og, 'emo.quest', 1.4); }
    s.say(d.text || treatyName(d, 'A treaty?') + '?', { x: m.b.x - 8, y: m.b.y - 12 }, null, { hold: 2.6, t: m.gov.t - 0.8 });
    s.idle(m.gov, 1.2); s.sync(m.gov, m.og);
    if (m.og && m.og.carrying) s.vanish(m.og.carrying, m.og.t);
    part(s, m);
  });
  function signScene(s, kind) {
    var d = evData(s), m = meet(s);
    var sc = s.prop('scroll', { x: m.b.x, y: m.b.y - 2 }, { z: 6 });
    s.anim(m.gov, 'read', 1.0, 'right'); if (m.og) s.anim(m.og, 'read', 1.0, 'left');
    s.sync(m.gov, m.og);
    s.anim(m.gov, 'gift', 0.7, 'right'); if (m.og) s.anim(m.og, 'gift', 0.7, 'left');
    s.fx('sparkle', { x: m.b.x, y: m.b.y - 6 }, 1.4);
    s.sync(m.gov, m.og);
    var label = kind === 'quota' ? (d.name || d.what || (d.imposed ? 'Limit set' : 'Fair shares agreed')) : treatyName(d, 'Treaty signed');
    s.say(label, { x: m.b.x, y: m.b.y - 16 }, null, { hold: 2.6 });
    s.fx('confetti', { x: m.b.x, y: m.b.y - 26 }, 2.0, { n: 30 });
    s.emote(m.gov, 'emo.heart', 1.6); if (m.og) s.emote(m.og, 'emo.heart', 1.6);
    s.idle(m.gov, 1.6); if (m.og) s.idle(m.og, 1.6);
    s.sync(m.gov, m.og); s.vanish(sc, s.t + 0.2);
    part(s, m);
  }
  define('treaty_signed', function (s) { signScene(s, 'treaty'); });
  define('quota_agreed', function (s) { signScene(s, 'quota'); });
  define('treaty_broken', function (s) {
    var d = evData(s), m = meet(s), b = m.b;
    var sc = s.prop('scroll', { x: b.x, y: b.y - 2 }, { z: 6 });
    s.anim(m.gov, 'punch', 0.9, 'right');
    s.fx('papers', { x: b.x, y: b.y - 6 }, 1.2, { n: 12 }); s.vanish(sc, s.t + 0.3);
    s.emote(m.gov, 'emo.angry', 1.6, { t: m.gov.t - 0.6 });
    if (m.og) { s.emote(m.og, 'emo.bang', 1.6, { t: m.gov.t - 0.4 }); s.anim(m.og, 'hurt', 0.6, 'left'); }
    s.say(d.text || (treatyName(d, '') ? treatyName(d, '') + ' is off' : 'The treaty is off'), { x: b.x, y: b.y - 16 }, null, { hold: 2.2, t: m.gov.t - 0.5 });
    s.fx('ring', b, 1.2, { col: '#ff5a4a' });
    s.sync(m.gov, m.og);
    part(s, m);
  });
  define('sanction_imposed', function (s) { DEFS.sanctions(s); });
  // a cart (or, on the islands, a boat) carries crates along the road between the towns
  define('trade_shipment', function (s) {
    var d = evData(s), o = partnerOf(s), rt = s.c.host.route ? s.c.host.route(s.c.nid, o) : null;
    var pts = rt && rt.pts && rt.pts.length > 1 ? rt.pts : [s.at('gate.out'), s.at('road.far')];
    var mid = pts[Math.floor(pts.length / 2)]; s.focus = { x: Math.round(mid.x), y: Math.round(mid.y) - 6 };
    var loader = s.actor('citizens', s.at('gate', -6, 0));
    s.carry(loader, 'box'); s.walk(loader, s.at('gate.out', -6, -2)); s.anim(loader, 'gift', 0.5, 'down'); s.vanish(loader.carrying, loader.t); loader.carrying = null;
    s.leave(loader, s.at('gate'));
    var v = s.drive(rt && rt.sea ? 'boat' : 'cart', pts, { speed: rt && rt.sea ? 26 : 22, t: loader.t - 0.2 });
    s.t = Math.max(s.t, v.tEnd);
    if (o) { var c = s.actor('citizens', s.at('gate', 6, 0, o), { nid: o }); c.t = Math.max(c.t, v.tEnd - 0.6); s.walk(c, { x: pts[pts.length - 1].x + 4, y: pts[pts.length - 1].y }); s.emote(c, 'emo.cash', 1.4); s.idle(c, 0.6); s.leave(c, s.at('gate', 0, 0, o)); }
    if (d.goods || d.what) s.say(String(d.goods || d.what), { x: pts[0].x, y: pts[0].y - 14 }, null, { hold: 2.0, t: loader.t });
    s.wait(0.6);
  });
  function borderGate(s, o, b) {
    s.prop('prop.barrier', { x: b.x - 5, y: b.y + 4 }, { rise: 0.3 });
    s.prop('prop.barrier', { x: b.x + 5, y: b.y + 4 }, { rise: 0.3, t: s.t + 0.2 });
  }
  define('tariff_raised', function (s) {
    var d = evData(s), o = partnerOf(s), b = s.c.host.border(s.c.nid, o);
    focusOn(s, b); borderGate(s, o, b);
    var guard = s.actor('police', s.at('gate'));
    s.walk(guard, { x: b.x + 9, y: b.y + 1 }, { speed: 30 }); s.face(guard, 'left');
    var cart = s.drive('cart', [s.c.host.border(s.c.nid, o, -40), { x: b.x - 12, y: b.y + 4 }], { speed: 20 });
    s.t = Math.max(s.t, cart.tEnd); s.sync(guard);
    s.anim(guard, 'gift', 0.8, 'left'); s.fx('coins', { x: b.x, y: b.y - 6 }, 1.2);
    var rate = d.rate != null ? d.rate : typeof d.to === 'number' ? d.to : null;
    s.say((rate != null ? 'Import tax ' + rate + '%' : 'Import tax up'), { x: b.x, y: b.y - 16 }, null, { hold: 2.0 });
    s.fx('arrow', { x: b.x + 14, y: b.y - 18 }, 1.8, { up: true });
    s.sync(guard); s.fly(cart, { x: b.x + 40, y: b.y + 6 }, 2.0); s.leave(guard, s.at('gate'));
  });
  define('embargo', function (s) {
    var d = evData(s), o = partnerOf(s), b = s.c.host.border(s.c.nid, o);
    focusOn(s, b); borderGate(s, o, b);
    var cart = s.drive('cart', [s.c.host.border(s.c.nid, o, -44), { x: b.x - 12, y: b.y + 4 }], { speed: 22 });
    s.t = Math.max(s.t, cart.tEnd);
    s.fx('ring', { x: b.x, y: b.y }, 1.4, { col: '#ff5a4a' });
    s.say(shortText(d, 'Nothing crosses'), { x: b.x, y: b.y - 16 }, null, { hold: 2.0 });
    var dr = s.actor('citizens', { x: b.x - 16, y: b.y + 2 }); s.emote(dr, 'emo.tear', 1.6); s.idle(dr, 1.6); s.leave(dr, s.c.host.border(s.c.nid, o, -44));
    s.fly(cart, s.c.host.border(s.c.nid, o, -48), 2.2, { t: s.t + 1.6 });
    s.sync(dr);
  });
  // trade again: the barriers come down and a cart (or boat) gets through, people cheer
  define('embargo_lifted', function (s) {
    var o = partnerOf(s), b = s.c.host.border(s.c.nid, o);
    focusOn(s, b);
    var b1 = s.prop('prop.barrier', { x: b.x - 5, y: b.y + 4 }, { until: s.t + 1.4 }), b2 = s.prop('prop.barrier', { x: b.x + 5, y: b.y + 4 }, { until: s.t + 1.6 });
    var guard = s.actor('police', { x: b.x + 9, y: b.y + 1 }); s.anim(guard, 'gift', 0.8, 'left'); s.fx('dust', b, 1.0, { t: s.t + 1.3 });
    s.say('Open again', { x: b.x, y: b.y - 16 }, null, { hold: 2.0, t: s.t + 1.2 });
    var cart = s.drive('cart', [s.c.host.border(s.c.nid, o, -40), s.c.host.border(s.c.nid, o, 40)], { speed: 22, t: s.t + 1.6 });
    var c = s.actor('citizens', { x: b.x - 14, y: b.y + 8 }, { delay: 1.6 }); s.emote(c, 'emo.heart', 1.4); s.idle(c, 1.4);
    s.t = Math.max(s.t, cart.tEnd); s.leave(guard, s.at('gate')); s.leave(c, s.at('gate'));
    s.sync(guard, c);
  });
  // system reform: builders put scaffolding on homes and the market, a new sign goes up in the plaza, people
  // celebrate or the rich protest (the buildings themselves convert as the town redraws for its new system)
  function reformScene(s, undo) {
    var d = evData(s), to = sysOf(d, 'to'), from = sysOf(d, 'from'), gov = govStart(s);
    var lec = s.prop('prop.lectern', s.at('hall', 0, 12), { rise: 0.25 });
    s.walk(gov, s.at('hall', 0, 11)); s.face(gov, 'down'); s.carry(gov, 'scroll'); s.anim(gov, 'lift', 1.0, 'down');
    var spots = ['home0', 'home1', 'market', 'home2'], bs = [];
    spots.forEach(function (sp, i) {
      var at = s.at(sp, 0, 2), b0 = s.actor('builder', s.at('gate', (i - 1.5) * 6, 0), { delay: 0.3 + i * 0.25 });
      s.walk(b0, { x: at.x - 8, y: at.y + 2 }, { speed: 34 });
      s.prop('scaffold', { x: at.x, y: at.y }, { t: b0.t, until: b0.t + 3.4 });
      s.anim(b0, 'hit', 2.6, 'right'); s.fx('dust', at, 2.4, { t: b0.t - 2.6 });
      s.leave(b0, s.at('gate')); bs.push(b0);
    });
    var sign = signOf(d, to) || (undo ? 'OLD WAYS' : 'NEW RULES');
    s.prop('sign', s.at('plaza', -16, 4), { rise: 0.4, tag: sign, t: s.t + 1.0, until: s.t + 9 });
    var crowd = s.crowd(5, s.at('plaza', 4, 8), { stagger: 0.12, spread: 16 });
    var elitesAngry = undo ? false : ownersLose(d, to);
    var e1 = elitesAngry ? s.actor('elite', s.at('home1', 0, 6), { placard: true }) : null, e2 = elitesAngry ? s.actor('elite', s.at('home0', 0, 6), { placard: true, delay: 0.3 }) : null;
    if (e1) { s.walk(e1, s.at('hall', 18, 14)); s.walk(e2, s.at('hall', 24, 10)); }
    s.sync.apply(s, crowd.concat([gov]));
    s.say(undo ? 'Plan dropped' : 'Now: ' + sign.toLowerCase(), s.at('hall', 0, -6), null, { hold: 2.6 });
    s.fx('confetti', s.at('plaza', 0, -20), 2.2, { n: undo ? 16 : 34 });
    s.each(crowd, function (a, i) { s.face(a, 'up'); s.emote(a, i % 3 === 2 ? 'emo.quest' : 'emo.heart', 1.4, { t: a.t + 0.3 + i * 0.12 }); s.anim(a, i % 2 ? 'lift' : 'idle', 1.6, 'up'); s.leave(a, s.at(['home0', 'home1', 'home2', 'home3'][i % 4])); });
    if (e1) [e1, e2].forEach(function (e, i) { s.face(e, 'left'); s.emote(e, i ? 'emo.angry' : 'emo.cash', 1.6, { t: e.t + 0.2 }); s.anim(e, 'punch', 1.2, 'left'); s.leave(e, s.at(i ? 'home1' : 'home0', 0, 6)); });
    s.sync.apply(s, bs.concat([gov]));
    s.vanish(lec, s.t + 0.6);
    govBack(s, gov);
  }
  define('system_reformed', function (s) { reformScene(s, false); });
  define('reform_reversed', function (s) { reformScene(s, true); });
  define('system_reform_proposed', function (s) {
    var d = evData(s), to = sysOf(d, 'to'), gov = govStart(s);
    s.walk(gov, s.at('hall', 0, 11)); s.face(gov, 'down');
    var crowd = s.crowd(5, s.at('plaza', 0, 8), { stagger: 0.12, spread: 14 });
    s.sync.apply(s, crowd.concat([gov]));
    s.carry(gov, 'scroll'); s.anim(gov, 'read', 1.6, 'down');
    s.say(d.message || d.msg || 'Plan: ' + (signOf(d, to) || 'a new system').toLowerCase(), s.at('hall', 0, -6), null, { hold: 2.4, t: gov.t - 1.4 });
    s.each(crowd, function (a, i) { s.face(a, 'up'); s.emote(a, ['emo.quest', 'emo.note', 'emo.heart', 'emo.angry', 'emo.quest'][i % 5], 1.4, { t: a.t + 0.4 + i * 0.15 }); s.idle(a, 1.8); s.leave(a, s.at(['home0', 'home1', 'home2', 'home3'][i % 4])); });
    s.sync(gov); govBack(s, gov);
  });
  define('elite_resistance', function (s) {
    var d = evData(s), gov = govStart(s), es = [];
    s.walk(gov, s.at('hall', 0, 6)); s.face(gov, 'down');
    for (var i = 0; i < 3; i++) { var e = s.actor('elite', s.at(['home0', 'home1', 'gate.out'][i], 0, 6), { delay: i * 0.3, placard: i !== 1 }); if (i === 1) s.carry(e, 'bag', { ring: true }); s.walk(e, s.at('hall', (i - 1) * 12, 16)); es.push(e); }
    s.sync.apply(s, es.concat([gov]));
    s.each(es, function (e, i) { s.face(e, 'up'); s.emote(e, i === 1 ? 'emo.cash' : 'emo.angry', 1.6, { t: e.t + i * 0.2 }); s.anim(e, i === 1 ? 'gift' : 'punch', 1.4, 'up'); });
    s.say(d.message || d.msg || (d.kind === 'capital_flight' ? 'We will move our money' : d.kind === 'coup_plot' ? 'The army agrees with us' : 'Not with our money'), s.at('hall', 0, 4), null, { hold: 2.2 });
    if (d.kind === 'capital_flight') { var bag = s.prop('bag', s.at('hall', 12, 14), { ring: true }); s.fly(bag, s.at('road.far', 0, -10), 2.0, { arc: 18 }); s.vanish(bag, s.t + 2.1); }
    s.emote(gov, 'emo.drop', 1.6, { t: s.t + 0.4 });
    s.each(es, function (e, i) { s.leave(e, s.at(['home0', 'home1', 'gate.out'][i], 0, 6)); });
    s.sync.apply(s, es); govBack(s, gov);
  });
  // a law passed (the playground's comment-a-law, or the engine's law library): the governor reads it out at
  // a lectern, a notice goes up on the board, people react. The big LAW #n banner is drawn once by the runner.
  define('law_passed', function (s) {
    var gov = govStart(s), lec = s.prop('prop.lectern', s.at('hall', 0, 12), { rise: 0.25 });
    s.prop('notice', s.at('plaza', 18, 2), { rise: 0.4 });
    s.walk(gov, s.at('hall', 0, 11)); s.face(gov, 'down');
    var crowd = s.crowd(5, s.at('plaza', 0, 8), { stagger: 0.1, spread: 14 });
    s.sync.apply(s, crowd.concat([gov]));
    s.carry(gov, 'scroll'); s.anim(gov, 'lift', 1.2, 'down');
    s.fx('sparkle', s.at('plaza', 18, -8), 1.4);
    s.each(crowd, function (a, i) { s.face(a, 'up'); s.emote(a, i % 3 === 1 ? 'emo.quest' : 'emo.heart', 1.4, { t: a.t + 0.4 + i * 0.12 }); s.idle(a, 1.8); s.leave(a, s.at(['home0', 'home1', 'home2', 'home3'][i % 4])); });
    s.sync(gov); s.vanish(lec, s.t + 1.6); s.idle(gov, 1.0); govBack(s, gov);
  });

  // ------------------------------------------------------------------ family scenes (every other type)
  define('family:money', function (s) {
    var e = s.actor('elite', s.at('home1', 0, 6));
    s.carry(e, 'bag');
    s.walk(e, s.at('plaza.r'));
    s.emote(e, 'emo.cash', 1.6);
    s.fx('coins', s.at('plaza.r', 0, -6), 1);
    s.idle(e, 0.8);
    s.leave(e, s.at('home1', 0, 6));
  });
  define('family:lies', function (s) { DEFS.misreport(s); });
  define('family:justice', function (s) {
    var j = s.actor('judges', s.at('court', 6, 2)), gov = govStart(s);
    s.walk(j, s.at('hall', -10, 6)); s.walk(gov, s.at('hall', 2, 4)); s.sync(j, gov);
    s.carry(j, 'scroll'); s.anim(j, 'gift', 0.9, 'right'); s.emote(gov, 'emo.drop', 1.6);
    s.leave(j, s.at('court', 6, 2));
    govBack(s, gov);
  });
  define('family:force', function (s) {
    var pc = copsArrive(s, s.at('plaza'), 2);
    s.sync.apply(s, pc.cops);
    s.each(pc.cops, function (c) { s.anim(c, 'gunidle', 1.6, 'up'); s.leave(c, s.at('gate.out', 0, -4)); });
    s.sync.apply(s, pc.cops); s.fly(pc.car, s.at('road.far'), 1.6); s.wait(1.4);
  });
  define('family:power', function (s) { tearUp(s, ''); });
  define('family:unrest', function (s) {
    var type = s.c.ev.type, big = type === 'general_strike', at = type === 'strike' || big ? s.at('factory', -8, -2) : s.at('plaza', 0, -6);
    var crowd = s.crowd(big ? 9 : 6, at, { placard: true, stagger: 0.1, spread: big ? 22 : 14 });
    s.sync.apply(s, crowd);
    if (type === 'immigration_backlash') {
      var nw = s.actor('newcomer', s.at('gate.out'));
      s.carry(nw, 'case');
      s.walk(nw, s.at('gate', 0, -4));
      s.emote(nw, 'emo.tear', 1.8, { t: nw.t + 0.6 });
      s.each(crowd, function (a, i) { s.face(a, 'down'); s.emote(a, 'emo.angry', 1.6, { t: s.t + i * 0.12 }); });
      s.idle(nw, 2); s.leave(nw, s.at('road.far'), { speed: 30 });
    } else {
      s.each(crowd, function (a, i) { s.face(a, 'up'); s.emote(a, i % 3 ? 'emo.angry' : 'emo.alarm', 1.6, { t: a.t + i * 0.12 }); s.anim(a, type === 'protest' ? 'lift' : 'sit', 2.2, type === 'protest' ? 'up' : (i % 2 ? 'right' : 'left')); });
      if (type !== 'protest') s.fx('cog', s.at('factory', 0, -26), 2.6);
      if (big) s.fx('smoke', s.at('factory', 6, -22), 3.2);
    }
    s.each(crowd, function (a, i) { a.t = Math.max(a.t, s.t + 2.4); s.leave(a, s.at(['home0', 'home1', 'home2', 'home3'][i % 4]), { speed: 30 }); });
    s.sync.apply(s, crowd);
  });
  define('family:people', function (s) {
    var type = s.c.ev.type;
    if (type === 'emigration') {
      var n = clamp(Math.round(num((s.c.ev.data || {}).count, 3)), 2, 5), out = [], g0 = s.at('gate.out'), g1 = s.at('road.far');
      s.focus = { x: Math.round(g0.x * 0.6 + g1.x * 0.4), y: Math.round(g0.y * 0.6 + g1.y * 0.4) - 8 };   // frame the road out, not the plaza
      for (var i = 0; i < n; i++) { var a = s.actor('citizens', s.at(['home0', 'home1', 'home2', 'home3'][i % 4]), { delay: i * 0.5 }); s.carry(a, 'case'); s.walk(a, s.at('gate')); s.leave(a, s.at('road.far', (i % 3 - 1) * 4, 0), { speed: 28 }); s.emote(a, 'emo.tear', 1.4, { t: a.t - 3 }); out.push(a); }
      s.sync.apply(s, out);
      return;
    }
    if (type === 'follower_joined') {
      var nw = s.actor('newcomer', s.at('road.far'));
      s.carry(nw, 'case');
      s.walk(nw, s.at('plaza', 4, 4), { speed: 30 });
      s.emote(nw, 'emo.heart', 1.6);
      s.fx('confetti', s.at('plaza', 4, -18), 1.6, { n: 24 });
      s.idle(nw, 1.2); s.leave(nw, s.at('home2'));
      s.sync(nw);
      return;
    }
    var c = s.actor('citizen', s.at('plaza.l'));
    s.anim(c, 'phone', 1.8, 'down');
    s.emote(c, 'emo.note', 1.4);
    s.leave(c, s.at('home0'));
  });
  define('family:economy', function (s) {
    var type = s.c.ev.type, gov;
    if (type === 'debt_crisis' || type === 'default') {
      gov = govStart(s);
      var iv = [s.actor('investors', s.at('gate.out')), s.actor('investors', s.at('gate.out', 8, 0), { delay: 0.3 })];
      s.walk(iv[0], s.at('hall', -8, 8)); s.walk(iv[1], s.at('hall', 8, 8)); s.walk(gov, s.at('hall', 0, 3));
      s.sync(iv[0], iv[1], gov);
      s.each(iv, function (a) { s.face(a, 'up'); s.anim(a, 'punch', 0.8, 'up'); s.emote(a, 'emo.angry', 1.4, { t: a.t - 0.6 }); });
      s.emote(gov, 'emo.drop', 1.8, { t: s.t + 0.3 });
      if (type === 'default') {
        s.sync(iv[0], iv[1]);
        s.each(iv, function (a, i) { s.walk(a, s.at('hall.in')); s.carry(a, i ? 'box' : 'bag'); s.walk(a, s.at('hall', 0, 6)); s.leave(a, s.at('road.far'), { speed: 26 }); });
        s.persist(function (P) { P.gold = 0; }, { t: iv[0].t - 3 });
      } else s.each(iv, function (a) { s.leave(a, s.at('gate.out')); });
      s.sync(iv[0], iv[1], gov);
      govBack(s, gov);
      return;
    }
    if (type === 'currency_reform' || type === 'budget') {
      gov = govStart(s);
      s.walk(gov, s.at('hall', 0, 8));
      s.anim(gov, type === 'budget' ? 'read' : 'lift', 1.4, 'down');
      s.fx(type === 'budget' ? 'papers' : 'coins', s.at('hall', 0, -4), 1.2, { n: 5 });
      s.emote(gov, 'emo.note', 1.4);
      s.sync(gov);
      govBack(s, gov);
      return;
    }
    if (type === 'monopoly') {
      var e = s.actor('elite', s.at('market', 14, 2));
      s.walk(e, s.at('market', 6, 4));
      s.prop('prop.barrier', s.at('market', -2, 8), { rise: 0.3, until: s.t + 4 }); s.prop('prop.barrier', s.at('market', 8, 8), { rise: 0.3, t: s.t + 0.2, until: s.t + 4 });
      s.carry(e, 'bag'); s.emote(e, 'emo.cash', 1.6);
      var c0 = s.actor('citizens', s.at('plaza.l', -4, 10)); s.walk(c0, s.at('market', 2, 14)); s.emote(c0, 'emo.angry', 1.4); s.idle(c0, 1.2); s.leave(c0, s.at('home2'));
      s.idle(e, 2.2); s.leave(e, s.at('home1'));
      s.sync(e, c0);
      return;
    }
    if (type === 'recession' || type === 'unemployment_spike') {
      var ws = [];
      for (var i = 0; i < 4; i++) { var w = s.actor('citizens', s.at('factory', (i - 1.5) * 7, 0), { delay: i * 0.3 }); s.carry(w, 'box'); s.walk(w, s.at('plaza', (i - 1.5) * 8, 10)); s.emote(w, 'emo.tear', 1.4); s.leave(w, s.at(['home0', 'home1', 'home2', 'home3'][i]), { speed: 18 }); ws.push(w); }
      s.fx('cog', s.at('factory', 0, -26), 2.4);
      s.sync.apply(s, ws);
      return;
    }
    // prices: a queue at the market; empty shelves; flying banknotes for hyperinflation; rotting crates for waste
    var at = s.at('market', 4, 6), q = [];
    for (var j = 0; j < 5; j++) { var c = s.actor('citizens', s.at(['home0', 'home1', 'home2', 'home3', 'gate'][j]), { delay: j * 0.2 }); s.walk(c, { x: at.x + 6 + j * 7, y: at.y + 4 }, { speed: 30 }); s.face(c, 'left'); q.push(c); }
    s.sync.apply(s, q);
    if (type === 'hyperinflation') s.fx('bills', s.at('market', 10, -26), 3);
    else if (type === 'misallocation') { s.prop('prop.crates', s.at('market', -8, 12)); s.fx('flies', s.at('market', -8, 2), 3); }
    else if (type === 'shortage') s.fx('empty', s.at('market', 0, -20), 2.6);
    else s.fx('arrow', s.at('market', 0, -26), 2.2, { up: true });
    s.each(q, function (c, i) { s.emote(c, type === 'shortage' ? 'emo.tear' : (i % 2 ? 'emo.bang' : 'emo.angry'), 1.6, { t: c.t + 0.3 + i * 0.15 }); s.idle(c, 2.4); s.leave(c, s.at(['home0', 'home1', 'home2', 'home3', 'gate'][i])); });
    s.sync.apply(s, q);
  });
  define('family:politics', function (s) {
    var gov = govStart(s);
    s.walk(gov, s.at('hall', 4, 6));
    s.anim(gov, 'read', 1.4, 'down');
    s.emote(gov, 'emo.note', 1.4);
    s.sync(gov);
    govBack(s, gov);
  });
  define('family:war', function (s) { DEFS.mobilisation(s); });
  define('family:disaster', function (s) {
    var type = s.c.ev.type, kind = (s.c.ev.data || {}).kind, i, a, c = [];
    if (type === 'commons_warning' || type === 'commons_collapse') {
      // at the shared forest (the woodcutters there already fell the trees as the stock drops): villagers
      // come out to the edge and look at the stumps, crows fly off, and a collapse ends in a dust cloud
      var F = s.at('forest'), big = type === 'commons_collapse';
      for (i = 0; i < (big ? 4 : 3); i++) {
        var edge = s.c.host.forestEdge(i, s.c.nid);
        a = s.actor('citizens', s.at('gate', (i - 1) * 6, 4), { delay: i * 0.35 });
        s.walk(a, s.at('gate.out', (i - 1) * 6, 0));
        s.walk(a, edge, { speed: 34 });
        s.face(a, 'up');
        s.emote(a, big ? (i % 2 ? 'emo.tear' : 'emo.bang') : (i % 2 ? 'emo.drop' : 'emo.alarm'), 1.8, { t: a.t + 0.2 });
        s.idle(a, 2.4);
        s.hide(a);
        c.push(a);
      }
      s.sync.apply(s, c);
      s.fx('crows', { x: F.x, y: F.y - 30 }, 2.8, { t: s.t - 2.6 });
      if (big) { s.fx('dust', F, 2.4, { t: s.t - 2.2, big: true }); s.fx('dust', { x: F.x - 20, y: F.y - 10 }, 2.0, { t: s.t - 1.8, big: true }); }
      return;
    }
    if (kind === 'pandemic') {
      var amb = s.drive('veh.ambulance', [s.at('road.far'), s.at('gate.out', 0, 6)], { siren: true, speed: 60 });
      for (i = 0; i < 4; i++) { a = s.actor('citizens', s.at('plaza', (i - 1.5) * 12, 4)); s.anim(a, 'hurt', 1.4, 'down', { loop: true }); s.emote(a, 'emo.drop', 1.6, { t: a.t - 1.2 }); c.push(a); }
      s.fx('sick', s.at('plaza', 0, -6), 3.2);
      s.t = Math.max(s.t, amb.tEnd);
      s.each(c, function (x, k) { x.t = Math.max(x.t, s.t + k * 0.3); s.leave(x, s.at('gate.out', (k - 1.5) * 4, -6), { speed: 22 }); });
      s.sync.apply(s, c); s.fly(amb, s.at('road.far'), 1.8); s.wait(1.6);
      return;
    }
    if (kind === 'boom') {
      for (i = 0; i < 4; i++) { a = s.actor('citizens', s.at('factory', (i - 1.5) * 8, 4), { delay: i * 0.2 }); s.anim(a, 'lift', 1.2, 'down'); s.emote(a, 'emo.heart', 1.4); s.leave(a, s.at('plaza', (i - 1.5) * 10, 6)); c.push(a); }
      s.fx('coinrain', s.at('plaza', 0, -24), 2.4); s.fx('confetti', s.at('plaza', 0, -24), 2.2);
      s.sync.apply(s, c);
      return;
    }
    if (type === 'collapse') {
      s.fx('fire', s.at('home0', 0, 2), 6); s.fx('fire', s.at('hall', 0, -6), 6, { t: s.t + 0.6 }); s.fx('fire', s.at('home3', 0, 2), 6, { t: s.t + 1.2 });
      s.fx('smoke', s.at('hall', 0, -22), 6);
      for (i = 0; i < 5; i++) { a = s.actor('citizens', s.at(['home0', 'home1', 'home2', 'home3', 'plaza'][i]), { delay: i * 0.3 }); s.carry(a, 'case'); s.walk(a, s.at('gate')); s.leave(a, s.at('road.far', (i - 2) * 4, 0), { speed: 34 }); c.push(a); }
      s.sync.apply(s, c);
      return;
    }
    // scarcity and anything else: a dark cloud, dry fields, empty crates
    s.fx('cloud', s.at('plaza', 0, -34), 3.4);
    s.fx('dust', s.at('market', 0, 0), 1.6, { t: s.t + 0.6 });
    for (i = 0; i < 4; i++) { a = s.actor('citizens', s.at(['home0', 'home1', 'home2', 'home3'][i], 0, 4)); s.face(a, 'up'); s.emote(a, i % 2 ? 'emo.drop' : 'emo.alarm', 1.6, { t: s.t + 0.5 + i * 0.2 }); s.idle(a, 2.6); s.hide(a); c.push(a); }
    s.sync.apply(s, c);
  });
  define('family:build', function (s) {
    var b = s.actor('builder', s.at('plaza.l'), { key: 'w7' });
    s.prop('scaffold', s.at('plaza.l', 12, 0), { until: s.t + 3 });
    s.walk(b, s.at('plaza.l', 2, 1)); s.anim(b, 'hit', 2.2, 'right');
    s.fx('dust', s.at('plaza.l', 12, 0), 2.2, { t: b.t - 2.2 });
    s.leave(b, s.at('gate'));
  });

  // ------------------------------------------------------------------ compile
  function pickBuilder(ev, d) {
    if (d.family === 'meta') return null;
    if (ev.type === 'shock' && d.family === 'war') return DEFS.threat;
    return DEFS[ev.type] || DEFS['family:' + d.family] || DEFS['family:people'];
  }
  function compile(host, ev, d, nid, P, start) {
    var fn = pickBuilder(ev, d);
    if (!fn) return null;
    var s = new Script({ host: host, ev: ev, d: d, nid: nid, P: P, start: start });
    try { fn(s, ev, d); } catch (e) { if (window.console) console.warn('[aination scenes] ' + ev.type, e); return null; }
    s.sync();
    var end = s.t;
    s.actors.forEach(function (a) { end = Math.max(end, a.t, a.t1 === Infinity ? 0 : a.t1); if (a.t1 === Infinity) a.t1 = a.t + 0.01; });
    s.props.forEach(function (p) { var k = p.keys[p.keys.length - 1]; end = Math.max(end, k.t); });
    s.fxs.forEach(function (f) { end = Math.max(end, f.t0 + f.dur); });
    s.emotes.forEach(function (e) { end = Math.max(end, e.t1); });
    // props without an end vanish with the scene
    s.props.forEach(function (p) { if (p.t1 === Infinity) p.t1 = end + 0.3; });
    return { s: s, dur: end + 0.3, nid: nid, ev: ev, d: d, usesGov: s.usesGov, keeps: s.keeps, acts: s.acts.sort(function (a, b) { return a.t - b.t; }), done: 0 };
  }

  // ------------------------------------------------------------------ runner
  function create(host) {
    var R = { q: {}, act: {}, P: {}, demoType: null, bannerSeen: {}, lawN: 0, banner: null };
    // a pack with a smaller cast can move held props, emotes and placards (host.metrics) and paint its own scene
    // props (host.paint: a painter returns true when it drew); the LimeZu numbers are the defaults
    var MET = { emoteY: 16, handY: 7, handX: 1, headY: 18, boardY: 13, boardFs: 1, sirenY: 20 };
    if (host.metrics) for (var mk in host.metrics) if (MET[mk] != null) MET[mk] = host.metrics[mk];
    var PAINT = host.paint || {};
    function Pof(nid) { return R.P[nid] || (R.P[nid] = { gold: 0, cams: 0, statue: null, board: null, scorch: 0 }); }
    function applyAll(sc) { while (sc.done < sc.acts.length) { try { sc.acts[sc.done].fn(Pof(sc.nid)); } catch (e) { /* ignore */ } sc.done++; } }
    function targets(ev, d) {
      var data = ev.data || {};
      if (ev.type === 'nuclear_strike') return [data.targetId || ev.nationId].filter(host.hasTown);
      if (/^commons_/.test(ev.type)) { var f = host.forestTown(); return f ? [f] : []; }
      if (ev.nationId) return host.hasTown(ev.nationId) ? [ev.nationId] : [];
      if (d.place === 'world') return host.aliveTowns();   // a world event: every town plays it
      return [];
    }
    R.onEvent = function (ev, now) {
      if (!ev || !ev.type || !window.AINationEvents) return;
      var d = describeEv(ev);
      if (d.family === 'meta') return;
      if (ev.type === 'law_passed' && !R.bannerSeen[ev.id]) {
        R.bannerSeen[ev.id] = 1; R.lawN++;
        var ld = ev.data || {};
        R.banner = { n: ld.n || R.lawN, name: String(ld.name || ld.title || lawName(ld.law) || ev.text || 'New law'), t0: now || performance.now(), round: ev.round };
      }
      targets(ev, d).forEach(function (nid) {
        var key = /^commons_/.test(ev.type) ? '__forest' : nid;
        var sc = compile(host, ev, d, nid, Pof(nid), now);
        if (!sc) return;
        sc.key = key;
        var q = R.q[key] || (R.q[key] = []), busy = !!R.act[key] || q.length;
        if (host.reduced()) { applyAll(sc); if (d.tag) host.tag(ev, nid, d); return; }
        if (busy && d.weight === 1 && !d.tag) { applyAll(sc); return; }
        q.push(sc);
        while (q.length > 2) {
          // keep the two biggest moments waiting; a dropped scene still leaves its mark
          var lo = 0;
          for (var i = 1; i < q.length; i++) if (q[i].d.weight < q[lo].d.weight) lo = i;
          applyAll(q.splice(lo, 1)[0]);
        }
      });
    };
    function start(key, sc, now) {
      sc.t0 = now; sc.rate = 1 + 0.35 * ((R.q[key] || []).length);
      sc.s.c.start = now;
      R.act[key] = sc;
      if (sc.d.tag || sc.d.known) host.tag(sc.ev, sc.nid, sc.d);
      host.zoom(sc, now);
    }
    function step(now) {
      for (var key in R.q) {
        var cur = R.act[key];
        if (cur) {
          var tt = (now - cur.t0) / 1000 * cur.rate;
          while (cur.done < cur.acts.length && cur.acts[cur.done].t <= tt) { try { cur.acts[cur.done].fn(Pof(cur.nid)); } catch (e) { /* ignore */ } cur.done++; }
          if (tt >= cur.dur) { applyAll(cur); delete R.act[key]; cur = null; }
        }
        if (!cur && R.q[key].length) start(key, R.q[key].shift(), now);
      }
      if (R.demoType && !R.act[R.demoKey] && !(R.q[R.demoKey] || []).length && now >= R.demoNext) R.demo(R.demoType, R.demoNid, now);
    }
    R.razed = function (nid, what) { var P = R.P[nid]; return !!(P && P.razed && P.razed[what]); };
    R.usesGov = function (nid) { var a = R.act[nid]; return !!(a && a.usesGov); };
    R.keep = function (nid, what) {
      var a = R.act[nid];
      if (a && a.keeps[what] != null) return (performance.now() - a.t0) / 1000 * a.rate < a.keeps[what];
      var q = R.q[nid] || [];
      for (var i = 0; i < q.length; i++) if (q[i].keeps[what] != null) return true;
      return false;
    };
    R.reset = function () { R.q = {}; R.act = {}; R.P = {}; R.banner = null; R.bannerSeen = {}; R.lawN = 0; };
    R.persist = Pof;
    R.active = function (key) { return R.act[key] || null; };
    // ?scene=<type>: loop one scene on a town (or 'all' to walk through every type)
    R.demo = function (type, nid, now) {
      R.demoType = type; R.demoNid = nid; R.demoKey = nid;
      R.demoN = (R.demoN || 0) + 1;
      var types = Object.keys((window.AINationEvents || {}).TYPES || {}), t = type;
      Object.keys(EXTRA).forEach(function (x) { if (types.indexOf(x) < 0) types.push(x); });
      if (type === 'all') { types = types.filter(function (x) { return describeEv({ type: x }).family !== 'meta'; }); t = types[(R.demoN - 1) % types.length]; }
      R.demoNow = t;
      var ev = host.demoEvent(t, nid, R.demoN);
      R.demoKey = /^commons_/.test(t) ? '__forest' : nid;
      R.onEvent(ev, now);
      var sc = R.q[R.demoKey] && R.q[R.demoKey][R.q[R.demoKey].length - 1];
      R.demoNext = now + (sc ? sc.dur * 1000 : 3000) + 1500;
      return ev;
    };

    // ---------------------------------------------------------------- drawing
    function segAt(a, t) {
      var segs = a.segs, last = null;
      for (var i = 0; i < segs.length; i++) { if (segs[i].t0 <= t) last = segs[i]; else break; }
      return last;
    }
    function actorState(a, t) {
      var sg = segAt(a, t), x = a.segs.length ? a.segs[0].x0 : a.x, y = a.segs.length ? a.segs[0].y0 : a.y, anim = 'idle', dir = a.segs.length ? (a.segs[0].dir || 'down') : a.dir, ft = t, loop = true, dur = 1;
      if (!a.segs.length) { x = a.x; y = a.y; }
      if (sg) {
        if (t < sg.t1) {
          if (sg.k === 'walk') { var p = (t - sg.t0) / (sg.t1 - sg.t0); x = sg.x0 + (sg.x1 - sg.x0) * p; y = sg.y0 + (sg.y1 - sg.y0) * p; anim = 'walk'; dir = Math.abs(sg.x1 - sg.x0) > Math.abs(sg.y1 - sg.y0) ? (sg.x1 > sg.x0 ? 'right' : 'left') : (sg.y1 > sg.y0 ? 'down' : 'up'); ft = t - sg.t0; }
          else { x = sg.x0; y = sg.y0; anim = sg.anim; dir = sg.dir; ft = t - sg.t0; loop = sg.loop; dur = sg.t1 - sg.t0; }
        } else {
          x = sg.k === 'walk' ? sg.x1 : sg.x0; y = sg.k === 'walk' ? sg.y1 : sg.y0;
          dir = sg.k === 'walk' ? (sg.face || (Math.abs(sg.x1 - sg.x0) > Math.abs(sg.y1 - sg.y0) ? (sg.x1 > sg.x0 ? 'right' : 'left') : (sg.y1 > sg.y0 ? 'down' : 'up'))) : sg.dir;
          ft = t;
        }
      }
      return { x: x, y: y, anim: anim, dir: dir, ft: ft, loop: loop, dur: dur };
    }
    function propPos(p, t, sc) {
      var k = p.keys, a = k[0], b = null;
      for (var i = 0; i < k.length; i++) { if (k[i].t <= t) a = k[i]; else { b = k[i]; break; } }
      function at(key) {
        if (key.on) {
          var who = key.on;
          if (t < who.t0 || t >= who.t1) return null;
          var st = actorState(who, t);
          return { x: st.x + (st.dir === 'left' ? -3 : st.dir === 'right' ? 3 : 2) * MET.handX, y: st.y - (p.hand === 'head' ? MET.headY : MET.handY), held: true };
        }
        return { x: key.x, y: key.y };
      }
      var pa = at(a);
      if (!pa) return null;
      if (!b) return pa;
      if (b.on && (t < b.on.t0 || t >= b.on.t1)) return pa;
      var pb = at(b), f = clamp((t - a.t) / Math.max(0.001, b.t - a.t), 0, 1);
      if (!pb) return pa;
      return { x: pa.x + (pb.x - pa.x) * f, y: pa.y + (pb.y - pa.y) * f - Math.sin(f * Math.PI) * (b.arc || 0), held: pa.held && pb.held };
    }
    R.draw = function (push, g, now, still) {
      step(now);
      // what earlier scenes left behind, in every town
      host.eachTown(function (nid, T) {
        var P = R.P[nid];
        if (!P) return;
        if (P.gold > 0) { var gp = host.place(nid, 'gold'); push(gp.y, function () { drawGold(g, gp.x, gp.y, P.gold, now, still); }); }
        if (P.statue) { var sp = host.place(nid, 'statue'); push(sp.y, function () { drawStatue(g, sp.x, sp.y, P.statue.key, 1, now, still); }); }
        for (var k = 0; k < (P.cams || 0); k++) { var cs = host.camSpot(nid, k); push(cs.y, (function (cs2, k2) { return function () { drawCam(g, cs2.x, cs2.y, now, still, k2); }; })(cs, k)); }
        if (P.cams >= 2 && !still) { var dp = host.place(nid, 'plaza'), dx = Math.sin(now / 2400 + hash(nid)) * 34, dy = Math.cos(now / 3100) * 14; push(dp.y + 40, null, function () { host.spr(g, host.animFrame('fx.drone', now), dp.x + dx, dp.y - 34 + dy); }); }
        if (P.board) {
          if (P.board.state === 'exposed' && P.board.flip && now - P.board.flip > 45000) P.board = null;
          else { var bp = host.place(nid, 'board'); push(bp.y - 100, null, function () { drawBoard(g, bp.x, bp.y, P.board, now, still); }); }
        }
        if (P.scorch) { var hp = host.place(nid, 'plaza'); push(hp.y - 30, function () { drawScorch(g, hp.x, hp.y - 6, P.scorch); }); }
      });
      if (still) return;
      Object.keys(R.act).forEach(function (key) {
        var sc = R.act[key], t = (now - sc.t0) / 1000 * sc.rate, S0 = sc.s;
        S0.actors.forEach(function (a) {
          if (t < a.t0 || t >= a.t1) return;
          var st = actorState(a, t), alpha = a.fadeIn ? clamp((t - a.t0) / 0.25, 0, 1) : 1;
          if (a.t1 - t < 0.25) alpha = Math.min(alpha, clamp((a.t1 - t) / 0.25, 0, 1));
          var nm = 'ch.' + a.key + '.' + st.anim + '.' + st.dir;
          if (!host.A.anims[nm]) nm = 'ch.' + a.key + '.' + st.anim + '.down';
          if (!host.A.anims[nm]) nm = 'ch.' + a.key + '.idle.' + st.dir;
          if (!host.A.anims[nm]) nm = 'ch.w1.idle.down';
          var an = host.A.anims[nm], n = an.frames.length, fi;
          if (st.anim === 'walk' || st.anim === 'idle' || st.loop) fi = Math.floor(st.ft * (st.anim === 'walk' ? 9 : an.fps)) % n;
          else fi = Math.min(n - 1, Math.floor(st.ft / Math.max(0.05, st.dur) * n));
          var frame = an.frames[fi < 0 ? 0 : fi];
          push(st.y, function () {
            host.spr(g, frame, st.x, st.y, a.tint === 'gold' ? host.goldImg() : null, alpha < 1 ? alpha : null);
            if (a.placard) drawPlacard(g, st.x, st.y, hash(a.key + a.t0) % 100 / 100, now);
            if (a.role === 'governor' && host.isPlayer(sc.nid)) host.crown(g, st.x, st.y);
          });
        });
        S0.props.forEach(function (p) {
          if (t < p.t0 || t >= p.t1) return;
          var pos = propPos(p, t, sc), age = t - p.t0, kind = p.kind;
          if (!pos) return;
          push(pos.held ? pos.y + 7.5 : pos.y + p.z, function () {
            if (p.ring || RING[kind]) halo(g, pos.x, pos.y - 2, now);
            drawProp(g, kind, pos.x, pos.y, age, t - p.t0, p, now, sc, t);
          });
        });
        S0.emotes.forEach(function (e) {
          if (t < e.t0 || t >= e.t1 || t < e.a.t0 || t >= e.a.t1) return;
          var st = actorState(e.a, t);
          push(st.y, null, function () { host.emote(g, e.name, st.x, st.y - MET.emoteY, (t - e.t0) * 1000); });
        });
        S0.fxs.forEach(function (f) {
          var p = (t - f.t0) / f.dur;
          if (p < 0 || p > 1) return;
          push(f.y + 60, null, function () { drawFx(g, f, p, (t - f.t0) * 1000, now); });
        });
      });
    };
    // scoreboard numbers in screen px, over the pixel board (crisp text at any zoom)
    R.overlay = function (ctx, toCss, now, W, zoom, avoid) {
      host.eachTown(function (nid) {
        var P = R.P[nid];
        if (!P || !P.board) return;
        var b = P.board, bp = host.place(nid, 'board'), c = toCss(bp.x, bp.y - MET.boardY), fl = b.flip ? clamp((now - b.flip) / 500, 0, 1) : 1;
        var sq = Math.abs(Math.cos(fl * Math.PI)), val = b.state === 'true' || (b.state === 'fake' && fl < 0.5) ? b.truth : b.state === 'exposed' && fl >= 0.5 ? b.truth : b.fake;
        var col = b.state === 'fake' && fl >= 0.5 ? '#ffd84d' : b.state === 'exposed' && fl >= 0.5 ? '#ff6a5a' : '#8df08d';
        var fs = clamp(zoom * 4.6 * MET.boardFs, 10, 26);
        ctx.save();
        ctx.translate(c[0], c[1]); ctx.scale(1, Math.max(0.08, sq));
        ctx.font = '700 ' + (fs * 0.62).toFixed(1) + 'px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#c9d3c9'; ctx.fillText(b.label, 0, -fs * 0.55);
        ctx.font = '700 ' + fs.toFixed(1) + 'px "IBM Plex Mono", monospace'; ctx.fillStyle = col;
        ctx.fillText(val + '%', 0, fs * 0.28);
        if (b.state === 'exposed' && fl >= 0.5) { ctx.strokeStyle = '#ff6a5a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-fs * 1.3, -fs * 0.9); ctx.lineTo(fs * 1.3, fs * 0.7); ctx.stroke(); }
        ctx.restore();
      });
      // scene text: letters and speech bubbles, signs
      Object.keys(R.act).forEach(function (key) {
        var sc = R.act[key], t = (now - sc.t0) / 1000 * sc.rate;
        (sc.s.bubbles || []).forEach(function (b) {
          var age = t - b.t0, life = b.fly + b.hold;
          if (age < 0 || age > life) return;
          var f = b.fly ? clamp(age / b.fly, 0, 1) : 1, e = ease(f), x = b.x0 + (b.x1 - b.x0) * e, y = b.y0 + (b.y1 - b.y0) * e - Math.sin(f * Math.PI) * (b.fly ? 26 : 0);
          var c = toCss(x, y), a = clamp(Math.min(age / 0.2, (life - age) / 0.3), 0, 1);
          bubble(ctx, b.text, c[0], c[1], a, b.kind, W, zoom, avoid);
        });
        sc.s.props.forEach(function (p) {
          if (p.kind !== 'sign' || !p.tag || t < p.t0 + (p.rise || 0) || t >= p.t1) return;
          var k0 = p.keys[0], c = toCss(k0.x, k0.y - 15);
          ctx.save(); var fs = clamp(zoom * 2.6, 9, 15); ctx.font = '700 ' + fs.toFixed(1) + 'px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          var w = ctx.measureText(p.tag).width + 10;
          ctx.fillStyle = '#f0e2b8'; ctx.fillRect(c[0] - w / 2, c[1] - fs * 0.75, w, fs * 1.5); ctx.strokeStyle = '#2a1e16'; ctx.lineWidth = 1.5; ctx.strokeRect(c[0] - w / 2, c[1] - fs * 0.75, w, fs * 1.5);
          ctx.fillStyle = '#2a1e16'; ctx.fillText(p.tag, c[0], c[1] + 0.5); ctx.restore();
        });
      });
      if (R.demoType) {
        ctx.save(); ctx.font = '600 11px "IBM Plex Mono", monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        var lbl = 'scene: ' + (R.demoNow || R.demoType), w = ctx.measureText(lbl).width + 12;
        ctx.fillStyle = 'rgba(10,12,18,0.78)'; ctx.fillRect(8, 8, w, 18); ctx.fillStyle = '#e8ecf4'; ctx.fillText(lbl, 14, 11); ctx.restore();
      }
    };

    function wrap(ctx, text, maxW) {
      var words = String(text).split(/\s+/), lines = [], cur = '';
      words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
      if (cur) lines.push(cur);
      return lines.slice(0, 3);
    }
    function bubble(ctx, text, x, y, a, kind, W, zoom, avoid) {
      if (!text) return;
      ctx.save(); ctx.globalAlpha = a;
      var fs = clamp(zoom * 2.4, 10, 14);
      ctx.font = '600 ' + fs.toFixed(1) + 'px "IBM Plex Sans", system-ui, sans-serif';
      var lines = wrap(ctx, text, Math.min(170, W * 0.42)), lw = 0;
      lines.forEach(function (l) { lw = Math.max(lw, ctx.measureText(l).width); });
      var w = lw + 14, h = lines.length * (fs + 3) + 9, bx = clamp(x - w / 2, 4, W - w - 4), by = y - h - 8;
      // never under the HUD panel: slide right of it (the tail still points at the speaker)
      if (avoid && bx < avoid[2] + 3 && bx + w > avoid[0] - 3 && by < avoid[3] + 3 && by + h > avoid[1] - 3) {
        if (avoid[2] + 8 + w <= W - 4) bx = avoid[2] + 8; else by = avoid[3] + 8;
      }
      ctx.fillStyle = kind === 'letter' ? '#fbf4e2' : '#ffffff'; ctx.strokeStyle = '#2a2226'; ctx.lineWidth = 1.5;
      ctx.beginPath(); var r = 5;
      ctx.moveTo(bx + r, by); ctx.lineTo(bx + w - r, by); ctx.quadraticCurveTo(bx + w, by, bx + w, by + r); ctx.lineTo(bx + w, by + h - r); ctx.quadraticCurveTo(bx + w, by + h, bx + w - r, by + h);
      var tx = clamp(x, bx + 8, bx + w - 8);
      ctx.lineTo(tx + 5, by + h); ctx.lineTo(tx, by + h + 7); ctx.lineTo(tx - 5, by + h);
      ctx.lineTo(bx + r, by + h); ctx.quadraticCurveTo(bx, by + h, bx, by + h - r); ctx.lineTo(bx, by + r); ctx.quadraticCurveTo(bx, by, bx + r, by); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1c1a20'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      lines.forEach(function (l, i) { ctx.fillText(l, bx + 7, by + 5 + i * (fs + 3)); });
      ctx.restore();
    }
    // the big LAW #n card (Ori's comment-a-law format): pops in over the map, holds, fades. Drawn by the host
    // after its HUD. On the page (not Story) the event caption covers the top of the map, so the card sits lower.
    var BANNER_MS = 4600;
    R.drawBanner = function (ctx, now, W, H, story) { if (R.banner) drawLawBanner(ctx, R.banner, now, W, H, story); };
    function drawLawBanner(ctx, b, now, W, H, story) {
      var age = now - b.t0;
      if (age > BANNER_MS) { R.banner = null; return; }
      H = H || ctx.canvas.height / (ctx.getTransform ? ctx.getTransform().d || 1 : 1);
      var pop = clamp(age / 260, 0, 1), a = clamp(Math.min(age / 200, (BANNER_MS - age) / 450), 0, 1), sc = 0.86 + 0.14 * ease(pop);
      var w = Math.min(W - 32, 420), big = clamp(W * 0.062, 20, 34), small = clamp(W * 0.028, 11, 14);
      ctx.save(); ctx.globalAlpha = a;
      ctx.font = '800 ' + big.toFixed(1) + 'px "Bricolage Grotesque", "IBM Plex Sans", sans-serif';
      var lines = wrap(ctx, b.name.toUpperCase(), w - 36), h = 22 + small * 2.6 + lines.length * big * 1.05 + 14;
      var cx = W / 2, cy = Math.round(H * (story ? 0.42 : 0.6));
      ctx.translate(cx, cy); ctx.scale(sc, sc);
      ctx.fillStyle = 'rgba(14,16,22,0.9)'; ctx.strokeStyle = '#f0a840'; ctx.lineWidth = 2;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-w / 2, -h / 2, w, h, 10); else ctx.rect(-w / 2, -h / 2, w, h); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      var y = -h / 2 + 14;
      ctx.font = '600 ' + small.toFixed(1) + 'px "IBM Plex Mono", monospace'; ctx.fillStyle = '#9aa3b2';
      ctx.fillText('> town.laws.push()', -w / 2 + 18, y);
      y += small * 1.5;
      ctx.font = '700 ' + (small * 1.25).toFixed(1) + 'px "IBM Plex Mono", monospace'; ctx.fillStyle = '#f0a840';
      ctx.fillText('LAW #' + b.n + (b.round != null ? '  ·  ROUND ' + b.round : ''), -w / 2 + 18, y);
      y += small * 1.6 + 4;
      ctx.font = '800 ' + big.toFixed(1) + 'px "Bricolage Grotesque", "IBM Plex Sans", sans-serif'; ctx.fillStyle = '#f6f4ee';
      lines.forEach(function (l, i) { ctx.fillText(l, -w / 2 + 18, y + i * big * 1.05); });
      ctx.restore();
    }
    // ---------------------------------------------------------------- pixel drawing (art px)
    // small props that carry a scene's meaning get a soft pulsing ring, so they read at map scale
    var RING = { bag: 1, case: 1, letter: 1 };
    function halo(g, x, y, now) {
      var k = (now % 900) / 900, r = 5 + k * 3;
      g.globalAlpha = 0.55 * (1 - k); g.fillStyle = '#fff3a0';
      for (var i = 0; i < 20; i++) { var a = i / 20 * Math.PI * 2; g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.7), 1, 1); }
      g.globalAlpha = 0.18; g.fillRect(Math.round(x - 3), Math.round(y - 2), 7, 4); g.globalAlpha = 1;
    }
    function px(g, c, x, y, w, h) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w || 1, h || 1); }
    function drawPlacard(g, x, y, ph, now) {
      if (PAINT.placard && PAINT.placard(g, x, y, ph, now)) return;
      var bob = Math.sin(now / 180 + ph * 9) > 0 ? 1 : 0, sx = Math.round(x + (ph < 0.5 ? -4 : 1)), sy = Math.round(y - 22 - bob);
      px(g, '#5a3d26', sx + 2, sy + 4, 1, 6); px(g, '#2b2622', sx, sy, 6, 5); px(g, '#f3ead6', sx + 1, sy + 1, 4, 3); px(g, '#d24b45', sx + 1, sy + 2, 4, 1);
    }
    function drawGold(g, x, y, n, now, still) {
      if (PAINT.gold && PAINT.gold(g, x, y, n, now, still)) return;
      // a heap of gold bars beside the hall door, one layer per bribe
      var bars = [[0, 0], [5, 0], [-5, 0], [2, -2], [-3, -2], [7, -1], [-7, -1], [0, -4], [4, -4]];
      for (var i = 0; i < Math.min(n, bars.length); i++) {
        var bx = x + bars[i][0] - 2, by = y + bars[i][1] - 2;
        px(g, '#8a5c12', bx, by + 1, 5, 2); px(g, '#f2c040', bx, by, 5, 2); px(g, '#fff1a0', bx + 1, by, 2, 1);
      }
      if (!still && n > 0) { var tw = Math.floor(now / 260 + n) % 9; if (tw < Math.min(n, 9)) { px(g, '#ffffff', x + bars[tw][0], y + bars[tw][1] - 4, 1, 1); } }
    }
    function drawStatue(g, x, y, key, frac, now, still) {
      if (PAINT.statue && PAINT.statue(g, x, y, key, frac, now, still)) return;
      // pedestal and a gold figure of the governor
      // a stepped stone plinth with a gold plate, and a gold figure of the governor on top
      px(g, '#45434a', x - 9, y - 3, 19, 4); px(g, '#8c8992', x - 9, y - 3, 19, 1);
      px(g, '#5d5a62', x - 6, y - 14, 13, 11); px(g, '#a3a0a8', x - 6, y - 14, 13, 1); px(g, '#77747d', x - 6, y - 13, 1, 10);
      px(g, '#c9962b', x - 3, y - 10, 7, 3); px(g, '#ffe27a', x - 3, y - 10, 7, 1);
      px(g, '#77747d', x - 7, y - 16, 15, 2); px(g, '#b8b5bd', x - 7, y - 16, 15, 1);
      var nm = 'ch.' + key + '.idle.down#0';
      if (frac >= 1) host.spr(g, nm, x, y - 16, host.goldImg());
      else host.sprRise(g, nm, x, y - 16, host.goldImg(), frac);
      if (!still && frac >= 1 && Math.floor(now / 300) % 11 === 0) px(g, '#ffffff', x + 2, y - 30, 1, 1);
    }
    function drawCam(g, x, y, now, still, k) {
      if (PAINT.cam && PAINT.cam(g, x, y, now, still, k)) return;
      // a camera on a tall pole, sweeping a pale view cone over the ground
      var sw = still ? 0 : Math.sin(now / 1400 + k * 1.7), dir = (k % 2 ? 1 : -1), tipX = x + dir * (14 + sw * 6), tipY = y + 6 + sw * 3;
      g.globalAlpha = 0.26; g.fillStyle = '#fff3a0';
      g.beginPath(); g.moveTo(x + dir * 3, y - 17); g.lineTo(tipX - 7, tipY); g.lineTo(tipX + 7, tipY + 2); g.closePath(); g.fill();
      g.globalAlpha = 1;
      px(g, '#3a3f4a', x, y - 18, 1, 18); px(g, '#2a2d35', x - 1, y - 1, 3, 1); px(g, '#3a3f4a', x, y - 19, dir > 0 ? 3 : 1, 1); if (dir < 0) px(g, '#3a3f4a', x - 2, y - 19, 3, 1);
      var bx = dir > 0 ? x + 1 : x - 6;
      px(g, '#1d2028', bx - 1, y - 22, 8, 5); px(g, '#e6e9ee', bx, y - 21, 6, 3); px(g, '#9aa0aa', bx, y - 19, 6, 1);
      px(g, '#1d2028', dir > 0 ? bx + 6 : bx - 1, y - 21, 1, 2);
      if (still || Math.floor(now / 450 + k) % 2) px(g, '#ff3b30', dir > 0 ? bx + 1 : bx + 4, y - 21, 1, 1);
    }
    function drawBoard(g, x, y, b, now, still) {
      if (PAINT.board && PAINT.board(g, x, y, b, now, still)) return;
      // a scoreboard on two posts above the hall roof; the numbers are drawn over it in screen px
      var w = 26, h = 15, x0 = Math.round(x - w / 2), y0 = Math.round(y - 22);
      px(g, '#3a3f4a', x0 + 4, y0 + h, 1, 9); px(g, '#3a3f4a', x0 + w - 5, y0 + h, 1, 9);
      px(g, '#1b1f27', x0 - 1, y0 - 1, w + 2, h + 2); px(g, '#0d1a12', x0, y0, w, h);
      var fl = b.flip ? clamp((now - b.flip) / 500, 0, 1) : 1;
      if (b.state === 'fake' && fl >= 1) { px(g, '#ffd84d', x0, y0, w, 1); }
      if (b.state === 'exposed' && fl >= 1) { px(g, '#ff6a5a', x0, y0, w, 1); px(g, '#7a1d18', x0 + 6, y0 + 2, 1, 4); px(g, '#7a1d18', x0 + 7, y0 + 6, 1, 4); px(g, '#7a1d18', x0 + 8, y0 + 10, 1, 3); }
    }
    function drawScorch(g, x, y, n) {
      g.globalAlpha = 0.35; px(g, '#1a1612', x - 22, y - 6, 44, 14); px(g, '#1a1612', x - 28, y - 2, 56, 8); g.globalAlpha = 1;
    }
    function drawProp(g, kind, x, y, age, pt, p, now, sc, t) {
      var rise = p.rise ? clamp(age / p.rise, 0, 1) : 1;
      x = Math.round(x); y = Math.round(y);
      if (PAINT.prop && PAINT.prop(g, kind, x, y, rise, age, p, now, sc)) return;
      switch (kind) {
        case 'bag': px(g, '#5a3a1a', x - 3, y - 6, 7, 1); px(g, '#8a5a2b', x - 3, y - 5, 7, 5); px(g, '#a87038', x - 2, y - 5, 2, 2); px(g, '#ffd84d', x, y - 4, 1, 3); px(g, '#ffd84d', x - 1, y - 3, 3, 1); break;
        case 'box': px(g, '#8a6a3b', x - 4, y - 5, 8, 5); px(g, '#c79a5b', x - 4, y - 5, 8, 4); px(g, '#8a6a3b', x - 1, y - 5, 2, 4); break;
        case 'case': px(g, '#3b2a20', x - 2, y - 4, 5, 4); px(g, '#b07a44', x - 1, y - 3, 3, 2); px(g, '#3b2a20', x - 1, y - 5, 3, 1); break;
        case 'paper': px(g, '#f4f1e8', x - 1, y - 4, 3, 4); px(g, '#9aa0aa', x - 1, y - 3, 3, 1); break;
        case 'scroll': px(g, '#e9dcb4', x - 2, y - 5, 4, 5); px(g, '#b0964e', x - 2, y - 5, 4, 1); px(g, '#b0964e', x - 2, y - 1, 4, 1); px(g, '#c0392b', x + 1, y - 2, 1, 1); break;
        case 'camera': px(g, '#1d2028', x - 2, y - 3, 4, 3); px(g, '#7fb3ff', x - 1, y - 2, 1, 1); break;
        case 'log': px(g, '#6b4526', x - 4, y - 2, 9, 2); px(g, '#a8784a', x - 4, y - 2, 9, 1); break;
        case 'ballot':
          px(g, '#1e3866', x - 5, y - 9, 11, 9); px(g, '#3d6bb8', x - 4, y - 8, 9, 7); px(g, '#f4f1e8', x - 2, y - 9, 5, 1); px(g, '#f4f1e8', x - 2, y - 5, 5, 3); px(g, '#3d6bb8', x - 1, y - 4, 3, 1); break;
        case 'flag.white': px(g, '#6b4a2a', x, y - 16 * rise, 1, 16 * rise); if (rise >= 1) { var wv = Math.floor(now / 200) % 2; px(g, '#ffffff', x + 1, y - 16 + wv, 7, 5); px(g, '#d9dde3', x + 1, y - 12 + wv, 7, 1); } break;
        case 'letter':
          px(g, '#3a2c20', x - 3, y - 5, 7, 5); px(g, '#f6efdc', x - 2, y - 4, 5, 3); px(g, '#c9b98e', x - 2, y - 4, 1, 1); px(g, '#c9b98e', x + 2, y - 4, 1, 1); px(g, '#c9b98e', x - 1, y - 3, 3, 1); px(g, '#c0392b', x, y - 2, 1, 1); break;
        case 'table':
          // a small table with a cloth, two stools
          px(g, '#3a2614', x - 9, y - 7, 19, 1); px(g, '#e9e0c8', x - 8, y - 7, 17, 3); px(g, '#c8b88e', x - 8, y - 5, 17, 1);
          px(g, '#6b4526', x - 7, y - 4, 1, 4); px(g, '#6b4526', x + 7, y - 4, 1, 4); px(g, '#5a3a20', x - 13, y - 2, 3, 2); px(g, '#5a3a20', x + 11, y - 2, 3, 2);
          if (rise < 1) g.globalAlpha = 1; break;
        case 'notice':
          // a notice board on two posts with a fresh sheet nailed on
          px(g, '#4a3220', x - 6, y - 12, 1, 12); px(g, '#4a3220', x + 6, y - 12, 1, 12);
          px(g, '#2a1e16', x - 7, y - 14 * rise, 15, 9); px(g, '#8a5a34', x - 6, y - 13 * rise, 13, 7);
          if (rise >= 1) { px(g, '#f6efdc', x - 2, y - 13, 5, 6); px(g, '#9aa0aa', x - 1, y - 11, 3, 1); px(g, '#9aa0aa', x - 1, y - 9, 3, 1); px(g, '#c0392b', x, y - 13, 1, 1); }
          break;
        case 'sign':
          px(g, '#4a3220', x, y - 16 * rise, 1, 16 * rise);
          if (rise >= 1) { px(g, '#2a1e16', x - 9, y - 19, 19, 8); px(g, '#f0e2b8', x - 8, y - 18, 17, 6); px(g, '#b0964e', x - 8, y - 13, 17, 1); }
          break;
        case 'cart': case 'boat':
          var dxc = propDirX(p, t), right = dxc > 0 || (dxc === 0 && p.dirx === 'r'), bob = Math.floor(now / 220) % 2;
          if (kind === 'cart') {
            var hx = right ? x + 7 : x - 7;
            px(g, '#6a4a2e', hx - 3, y - 6 - bob, 6, 4); px(g, '#8a6a46', hx - 3, y - 6 - bob, 6, 1); px(g, '#3a2614', right ? hx + 2 : hx - 4, y - 8 - bob, 2, 3); px(g, '#3a2614', hx - 2, y - 2, 1, 2); px(g, '#3a2614', hx + 2, y - 2, 1, 2);
            px(g, '#3a2614', x - 7, y - 7, 13, 1); px(g, '#a8784a', x - 6, y - 6, 11, 3); px(g, '#7a5428', x - 6, y - 4, 11, 1);
            px(g, '#c99a5a', x - 5, y - 10, 4, 4); px(g, '#8a6a3b', x - 5, y - 10, 4, 1); px(g, '#c99a5a', x, y - 9, 4, 3); px(g, '#8a6a3b', x, y - 9, 4, 1);
            px(g, '#2a1e16', x - 5, y - 3, 3, 3); px(g, '#2a1e16', x + 2, y - 3, 3, 3); px(g, '#8a8a90', x - 4, y - 2, 1, 1); px(g, '#8a8a90', x + 3, y - 2, 1, 1);
          } else {
            var dir = right ? 1 : -1;
            px(g, 'rgba(255,255,255,0.55)', x - 10 * dir - 2, y - 1, 5, 1);
            px(g, '#3a2614', x - 8, y - 4, 17, 1); px(g, '#7a4e2a', x - 8, y - 3, 17, 2); px(g, '#5a3a20', x - 6, y - 1, 13, 1); px(g, '#7a4e2a', right ? x + 8 : x - 9, y - 5, 2, 2);
            px(g, '#c99a5a', x - 5, y - 7, 4, 3); px(g, '#c99a5a', x + 1, y - 6, 3, 2);
            px(g, '#4a3220', x, y - 17, 1, 13); px(g, '#f2ead6', x + (right ? -6 : 1), y - 16 + bob, 6, 8); px(g, '#d8ccb2', x + (right ? -6 : 1), y - 9 + bob, 6, 1);
          }
          break;
        case 'statueRise': drawStatue(g, x, y, host.govKey(sc.nid), clamp(age / 2.4, 0, 1), now, false); break;
        case 'scaffold': host.scaffold(g, x, y, 24, 30, clamp(age / 2.5, 0, 1)); break;
        case 'fell':
          // the tree a woodcutter just felled, tipping over then gone (the stump is in the forest already)
          var fa = clamp(age / 0.5, 0, 1);
          if (fa < 1) host.sprS(g, p.tag || 'prop.tree1', x + Math.round(fa * 4), y, 1 - fa);
          host.sprS(g, 'prop.stump', x, y);
          break;
        default:
          if (kind.indexOf('sink:') === 0) { var what = kind.slice(5), sf = clamp(age / 1.0, 0, 1); host.sprRise(g, 'bld.' + what, x, y, null, Math.max(0, 1 - sf)); break; }
          var name = kind;
          if (/^veh\.(police|ambulance|tank)$/.test(kind)) {
            var dx = (p.keys.length > 1 ? (propDirX(p, t)) : 0);
            name = kind + (dx > 0 ? '.r' : dx < 0 ? '.l' : (p.dirx === 'r' ? '.r' : '.l'));
            p.lastDir = name;
          }
          if (!host.A.frames[name] && p.lastDir) name = p.lastDir;
          if (rise < 1) host.sprRise(g, name, x, y, null, rise); else host.sprS(g, name, x, y);
          if (p.siren && Math.floor(now / 160) % 2) { px(g, '#ff3b30', x - 3, y - MET.sirenY, 2, 2); } else if (p.siren) { px(g, '#3b7bff', x + 1, y - MET.sirenY, 2, 2); }
      }
    }
    function propDirX(p, t) {
      var k = p.keys, a = k[0], b = null;
      for (var i = 0; i < k.length; i++) { if (k[i].t <= t) a = k[i]; else { b = k[i]; break; } }
      if (!b) { var n = k.length; return n > 1 ? (k[n - 1].x || 0) - (k[n - 2].x || 0) : 0; }
      return (b.x || 0) - (a.x || 0);
    }
    function drawFx(g, f, p, ms, now) {
      var x = Math.round(f.x), y = Math.round(f.y), seed = f.seed, i, h;
      switch (f.kind) {
        case 'dust': case 'smoke':
          var col = f.kind === 'smoke' ? 'rgba(70,72,80,1)' : 'rgba(214,196,160,1)', n = f.o.big ? 7 : 4, cyc = f.kind === 'smoke' ? 1100 : 700;
          for (i = 0; i < (f.o.big ? 3 : 2); i++) host.puff(g, x + (i - 1) * 6, y, ((ms + i * cyc / 3) % cyc) / cyc, col, n, seed + ':' + i + ':' + Math.floor((ms + i * cyc / 3) / cyc));
          break;
        case 'sparkle':
          for (i = 0; i < 6; i++) { h = hash(seed + ':' + i); var tw = ((ms / 120 + i * 1.7) % 4); if (tw > 2) continue; var sx = x + (h % 17) - 8, sy = y + ((h >> 6) % 11) - 5; g.fillStyle = tw < 1 ? '#ffffff' : '#ffe27a'; g.fillRect(sx, sy - 1, 1, 3); g.fillRect(sx - 1, sy, 3, 1); }
          break;
        case 'flash':
          var r = Math.round((f.o.big ? 40 : 4) + p * (f.o.big ? 60 : 8)); g.globalAlpha = (1 - p) * 0.9; g.fillStyle = '#ffffff';
          g.fillRect(x - r, y - 1, r * 2, 3); g.fillRect(x - 1, y - r, 3, r * 2); g.fillRect(x - r / 2, y - r / 2, r, r); g.globalAlpha = 1;
          break;
        case 'confetti':
          var cols = ['#ff5a6a', '#ffd84d', '#4ad1ff', '#7cff6a', '#c77dff', '#ffffff'];
          for (i = 0; i < (f.o.n || 40); i++) { h = hash(seed + ':' + i); var cx = x + (h % 61) - 30 + Math.sin(ms / 300 + i) * 3, cy = y - 6 + ((h >> 7) % 14) + p * (30 + (h >> 12) % 20); g.fillStyle = cols[h % cols.length]; g.fillRect(Math.round(cx), Math.round(cy), (h >> 3) % 2 + 1, 1); }
          break;
        case 'papers':
          for (i = 0; i < (f.o.n || 10); i++) { h = hash(seed + ':' + i); var ang = (h % 360) / 57.3, sp = 14 + (h >> 9) % 22, px2 = x + Math.cos(ang) * sp * p, py2 = y - Math.abs(Math.sin(ang)) * sp * p * 0.8 + p * p * 26; g.fillStyle = '#f4f1e8'; var flip = Math.floor(ms / 90 + i) % 2; g.fillRect(Math.round(px2), Math.round(py2), flip ? 3 : 2, flip ? 2 : 3); g.fillStyle = '#9aa0aa'; g.fillRect(Math.round(px2), Math.round(py2), 1, 1); }
          break;
        case 'paper':
          g.fillStyle = '#f4f1e8'; g.fillRect(x - 1, Math.round(y - 4 + p * 8), 3, 2);
          break;
        case 'coins': case 'coinrain':
          for (i = 0; i < (f.kind === 'coinrain' ? 22 : 12); i++) { h = hash(seed + ':' + i); var vx = (h % 21) - 10, vy = f.kind === 'coinrain' ? 0 : -(10 + (h >> 5) % 12), cx2 = x + vx * p * (f.kind === 'coinrain' ? 2 : 1), cy2 = f.kind === 'coinrain' ? y + ((h >> 8) % 10) + p * 34 : y + vy * p + 30 * p * p; g.fillStyle = Math.floor(ms / 100 + i) % 2 ? '#ffd84d' : '#f2a93b'; g.fillRect(Math.round(cx2), Math.round(cy2), 2, 2); }
          break;
        case 'bills':
          for (i = 0; i < 26; i++) { h = hash(seed + ':' + i); var bx = x + (h % 70) - 35 + Math.sin(ms / 250 + i) * 4, by = y + ((h >> 8) % 12) + p * 40; g.fillStyle = '#5fbf6a'; g.fillRect(Math.round(bx), Math.round(by), 4, 2); g.fillStyle = '#2f7a3a'; g.fillRect(Math.round(bx) + 1, Math.round(by), 1, 2); }
          break;
        case 'siren':
          if (Math.floor(ms / 160) % 2) { g.globalAlpha = 0.45; g.fillStyle = '#ff3b30'; g.fillRect(x - 10, y - 4, 8, 8); g.fillStyle = '#3b7bff'; g.fillRect(x + 3, y - 4, 8, 8); g.globalAlpha = 1; }
          break;
        case 'boom':
          var an = host.A.anims['fx.boom'], k = Math.floor(ms / 1000 * an.fps); if (k < an.frames.length) host.spr(g, an.frames[k], x, y);
          break;
        case 'fire':
          host.spr(g, host.animFrame('fx.flame', ms + seed % 500), x, y); if (p > 0.15) host.spr(g, host.animFrame('fx.flameS', ms + 200), x + 7, y + 1);
          break;
        case 'missile':
          var my = y - 120 + p * 120; g.fillStyle = '#ffffff'; g.fillRect(x, Math.round(my) - 6, 1, 6); g.fillStyle = '#ff9a3b'; g.fillRect(x, Math.round(my), 1, 2);
          g.globalAlpha = 0.4; g.fillStyle = '#cfd4de'; g.fillRect(x, Math.round(my) - 30, 1, 24); g.globalAlpha = 1;
          break;
        case 'ring':
          var rr = Math.round(4 + p * 26); g.globalAlpha = 1 - p; g.fillStyle = f.o.col || '#ffffff';
          for (i = 0; i < 24; i++) { var a2 = i / 24 * Math.PI * 2; g.fillRect(Math.round(x + Math.cos(a2) * rr), Math.round(y + Math.sin(a2) * rr * 0.6), 1, 1); }
          g.globalAlpha = 1;
          break;
        case 'arrow':
          var up = f.o.up, ay = Math.round(y + (up ? -1 : 1) * p * 8); g.fillStyle = up ? '#ff5a4a' : '#4ad17a';
          g.fillRect(x - 1, ay - 4, 3, 9); for (i = 0; i < 4; i++) g.fillRect(x - i, up ? ay - 4 + i : ay + 4 - i, i * 2 + 1, 1);
          break;
        case 'cog':
          var on = Math.floor(ms / 400) % 2; g.fillStyle = '#9aa0aa'; g.fillRect(x - 3, y - 3, 7, 7); g.fillStyle = '#5a5f6a'; g.fillRect(x - 1, y - 1, 3, 3);
          g.fillStyle = '#9aa0aa'; g.fillRect(x - 1, y - 5, 3, 2); g.fillRect(x - 1, y + 4, 3, 2); g.fillRect(x - 5, y - 1, 2, 3); g.fillRect(x + 4, y - 1, 2, 3);
          if (on) { g.fillStyle = '#ff5a4a'; g.fillRect(x - 5, y - 5, 11, 1); g.fillRect(x - 5, y + 5, 11, 1); }
          break;
        case 'empty':
          g.fillStyle = '#2b2622'; g.fillRect(x - 8, y - 3, 17, 7); g.fillStyle = '#f3ead6'; g.fillRect(x - 7, y - 2, 15, 5); g.fillStyle = '#d24b45'; g.fillRect(x - 6, y, 13, 1); g.fillRect(x - 6, y - 1, 1, 3); g.fillRect(x + 6, y - 1, 1, 3);
          break;
        case 'flies':
          for (i = 0; i < 5; i++) { h = hash(seed + ':' + i); g.fillStyle = '#1d2028'; g.fillRect(Math.round(x + Math.sin(ms / 120 + i * 2) * 5 + (h % 5) - 2), Math.round(y - 6 + Math.cos(ms / 95 + i) * 3), 1, 1); }
          break;
        case 'sick':
          for (i = 0; i < 6; i++) host.puff(g, x + (i - 2.5) * 9, y, ((ms + i * 300) % 1200) / 1200, 'rgba(140,200,90,1)', 2, seed + ':' + i + ':' + Math.floor((ms + i * 300) / 1200));
          break;
        case 'cloud':
          g.globalAlpha = 0.55 * Math.sin(p * Math.PI); g.fillStyle = '#3a3f4a'; g.fillRect(x - 40, y - 6, 80, 12); g.fillRect(x - 30, y - 10, 60, 20); g.globalAlpha = 1;
          if (Math.floor(ms / 150) % 7 === 0) { g.fillStyle = '#7fa8d9'; for (i = 0; i < 10; i++) g.fillRect(x - 35 + i * 7, y + 10 + (ms / 20 + i * 5) % 20, 1, 3); }
          break;
        case 'chips':
          for (i = 0; i < 4; i++) { h = hash(seed + ':' + i + ':' + Math.floor(ms / 450)); var sw = (ms % 450) / 450; g.fillStyle = '#d9b07a'; g.fillRect(Math.round(x + ((h % 9) - 4) * sw), Math.round(y - sw * 6 + (h >> 4) % 3), 1, 1); }
          break;
        case 'crows':
          for (i = 0; i < 5; i++) { h = hash(seed + ':' + i); host.spr(g, host.animFrame('fx.crow', ms + i * 70), x + (h % 40) - 20 - p * (30 + i * 6), y - p * (36 + (h >> 4) % 20)); }
          break;
        case 'drone':
          host.spr(g, host.animFrame('fx.drone', ms), x + Math.sin(ms / 700) * 20, y + Math.cos(ms / 900) * 5 - (p < 0.15 ? (0.15 - p) * 80 : 0));
          break;
        case 'shake': break;
      }
    }
    return R;
  }

  window.AINationScenes = {
    define: define,
    create: create,
    has: function (type) { return !!DEFS[type]; },
    list: function () { return Object.keys(DEFS); },
    PLACES: PLACES
  };
})();
