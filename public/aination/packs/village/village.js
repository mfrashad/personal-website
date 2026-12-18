/* AI Nation: the "village" map pack. Own art, drawn by code, safe to publish.
 *
 * A top-down pixel world in the style of small god-game clips: seeded grass with tone variation and flowers,
 * a meandering river with sandy banks and bridges where roads cross, dense forest clusters, rocks and
 * meadows. Every nation is an organic village around a hall and a cobbled plaza: houses rise out of
 * scaffolding as people arrive and are left grey, then ruined, when they go; they grow from huts to cottages,
 * two-storey houses and mansions with wealth (so inequality shows on the ground); fields, workshops, market
 * stalls and a windmill follow the economy, and the system shows in the buildings (identical concrete blocks
 * and a big depot when the state runs everything, a shared workshop in a co-op, mansions and stalls in a free
 * market). The shared forest and lake in the middle is the commons: woodcutters chop it down as the stock falls
 * and saplings grow back when it recovers. Four seasons blend into each other; winter turns the ground white,
 * freezes the river and caps every roof and pine with snow.
 *
 * It implements the same renderer contract as pixelmap.js (PixelMap.create), and is the host for scenes.js,
 * so every engine event plays as a little scene here too. The art comes from packs/village/art.js.
 *
 * Contract (as pixelmap.js): VillagePack.create(atlas, env) -> renderer with draw(ctx, W, H, dpr, now),
 * onState(), onMove(cid, from, to), onEvent(ev), cinematic(ev), ping(nid), reset(), invalidate(), debug().
 * env: state(), config(), tok(), systemLabel(id), govLabel(type), myUserId(), reduced(), focus(), vector.
 */
(function () {
  'use strict';
  var VA = window.VillageArt;
  if (!VA) return;
  var hash = VA.hash, mulberry = VA.mulberry, C = VA.C, mix = VA.mix, mul = VA.mul;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function ease(e) { return e < 0.5 ? 2 * e * e : 1 - Math.pow(-2 * e + 2, 2) / 2; }
  function rgb(c, a) { return a == null ? 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')' : 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

  // ------------------------------------------------------------------ value noise
  function noise2(seed) {
    function lat(x, y) { var h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 144269); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
    function sm(t) { return t * t * (3 - 2 * t); }
    function n(x, y) {
      var x0 = Math.floor(x), y0 = Math.floor(y), fx = sm(x - x0), fy = sm(y - y0);
      var a = lat(x0, y0), b = lat(x0 + 1, y0), c = lat(x0, y0 + 1), d = lat(x0 + 1, y0 + 1);
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    }
    return function (x, y, oct) { var s = 0, amp = 1, f = 1, tot = 0; for (var i = 0; i < (oct || 3); i++) { s += n(x * f, y * f) * amp; tot += amp; amp *= 0.5; f *= 2; } return s / tot; };
  }

  // ------------------------------------------------------------------ constants
  var SEASON_NAMES = ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'];
  var SEASON_MS = 2600;
  // town-local places (art px in a 112 x 88 box whose plaza centre is (56, 52)); y is the feet line
  var BOX_W = 112, BOX_H = 88, PCX = 56, PCY = 52;
  var PLACES = {
    hall: [56, 33], 'hall.in': [56, 30], gov: [68, 49], plaza: [56, 53], 'plaza.l': [43, 56], 'plaza.r': [69, 52],
    gate: [56, 72], 'gate.out': [56, 86], statue: [40, 48], gold: [45, 34], board: [56, -4], flag: [76, 46],
    market: [28, 69], factory: [86, 69], court: [17, 46], press: [95, 46]
  };
  var CORE = { x0: 2, y0: -12, x1: 110, y1: 77 };     // the town core, kept clear of houses
  var CLASS_POOL = { worker: ['w1', 'w2', 'w4', 'w5', 'w6', 'w3'], owner: ['o1', 'o2', 'o3'], elite: ['e1', 'e2'] };
  var GOV_SPRITE = { aligned_ai: 'gai', human_persona: 'gper', human_player: 'gyou' };
  var ROLE_KEY = { elite: ['e1', 'e2'], police: ['pol'], soldiers: ['sol'], judges: ['jud'], press: ['prs'], inspector: ['ins'], investors: ['inv'], builder: ['w7', 'w3'] };
  // centre of each town and of the commons, as fractions of the field, per orientation and number of nations
  var TPL = {
    port: {
      1: { T: [[0.5, 0.36]], C: [0.5, 0.78], min: [276, 403] },
      2: { T: [[0.3, 0.33], [0.69, 0.72]], C: [0.72, 0.28], min: [322, 493] },
      3: { T: [[0.3, 0.31], [0.7, 0.56], [0.3, 0.83]], C: [0.73, 0.24], min: [345, 582] },
      4: { T: [[0.28, 0.27], [0.72, 0.45], [0.28, 0.66], [0.72, 0.87]], C: [0.73, 0.2], min: [368, 672] },
      5: { T: [[0.27, 0.24], [0.73, 0.38], [0.27, 0.56], [0.73, 0.73], [0.27, 0.9]], C: [0.73, 0.17], min: [368, 762] }
    },
    land: {
      1: { T: [[0.38, 0.5]], C: [0.74, 0.5], min: [460, 269] },
      2: { T: [[0.24, 0.42], [0.76, 0.6]], C: [0.5, 0.36], min: [529, 291] },
      3: { T: [[0.17, 0.36], [0.5, 0.66], [0.83, 0.36]], C: [0.5, 0.25], min: [621, 314] },
      4: { T: [[0.13, 0.33], [0.38, 0.69], [0.62, 0.33], [0.87, 0.69]], C: [0.38, 0.27], min: [713, 336] },
      5: { T: [[0.1, 0.32], [0.3, 0.71], [0.5, 0.32], [0.7, 0.71], [0.9, 0.32]], C: [0.3, 0.26], min: [805, 358] }
    }
  };

  // ------------------------------------------------------------------ binary heap
  function Heap() { this.a = []; }
  Heap.prototype.push = function (x) { var a = this.a; a.push(x); var i = a.length - 1; while (i > 0) { var p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; var t = a[p]; a[p] = a[i]; a[i] = t; i = p; } };
  Heap.prototype.pop = function () {
    var a = this.a, top = a[0], last = a.pop();
    if (a.length) { a[0] = last; var i = 0; for (;;) { var l = 2 * i + 1, r = l + 1, m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === i) break; var t = a[m]; a[m] = a[i]; a[i] = t; i = m; } }
    return top;
  };
  function polyLen(p) { var l = 0; for (var i = 1; i < p.length; i++) l += Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y); return l; }
  function polyPt(pts, d) {
    for (var i = 1; i < pts.length; i++) {
      var seg = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      if (d <= seg || i === pts.length - 1) { var f = seg ? clamp(d / seg, 0, 1) : 0; return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * f, dx: pts[i].x - pts[i - 1].x, dy: pts[i].y - pts[i - 1].y }; }
      d -= seg;
    }
    return { x: pts[0].x, y: pts[0].y, dx: 0, dy: 1 };
  }

  function create(atlas, env) {
    var A = atlas.json, IMG = atlas.img, PM = window.PixelMap || {};
    var R = { L: null, towns: {}, agents: {}, tags: {}, pings: [], cine: null, layoutKey: '', lastNow: 0, depart: {}, laws: 0, labels: [], fx: [], crisis: {} };
    var DEMO_SCENE = (function () { try { return new URLSearchParams(window.location.search).get('scene') || null; } catch (e) { return null; } })();
    var FORCE_SEASON = (function () { try { var q = new URLSearchParams(window.location.search).get('season'); var k = q ? SEASON_NAMES.indexOf(q.toUpperCase()) : -1; return k >= 0 ? k : null; } catch (e) { return null; } })();

    function natList() { var s = env.state(); return (s && Array.isArray(s.nations)) ? s.nations : []; }
    function nationOf(nid) { var ns = natList(); for (var i = 0; i < ns.length; i++) if (ns[i].id === nid) return ns[i]; return null; }
    // the system a town's buildings show: with the structural_reform mod on, the reference system its economy is
    // nearest to now (so homes, stalls and workshops convert as a reform lands); else its starting system.
    // The lot layout (rows of blocks under a state-run start) stays as it was laid out.
    function shownSys(n) { var s = env.state(), m = s && s.mods && s.mods.structural_reform, st = m && m[n.id]; return (st && st.nearest && st.nearest.id) || n.system; }
    function idxOf(nid) { var ns = natList(); for (var i = 0; i < ns.length; i++) if (ns[i].id === nid) return i; return 0; }
    function natColor(n, i) { return PM.nationColor ? PM.nationColor(n, i) : '#c8503a'; }
    function emblemOf(n) { return PM.emblemOf ? PM.emblemOf(n) : 'coin'; }

    // ---------------------------------------------------------------- sprites from the atlas
    var CH_ANCHOR = A.charAnchor || [6, 12];
    function anchor(name) { var a = A.anchors[name]; if (a) return a; if (name.charCodeAt(0) === 99 && name.charCodeAt(2) === 46) return CH_ANCHOR; var f = A.frames[name]; return f ? [f[2] >> 1, f[3]] : [0, 0]; }
    function animFrame(name, t, phase) { var an = A.anims[name]; if (!an) return name; var n = an.frames.length, i = Math.floor((t / 1000) * an.fps + (phase || 0) * n) % n; return an.frames[i < 0 ? 0 : i]; }
    function spr(g, name, x, y, img, alpha) {
      if (name && name.indexOf('bld.') === 0) { bldNamed(g, name, x, y, alpha, img); return; }
      var f = A.frames[name];
      if (!f) return;
      var a = anchor(name);
      if (alpha != null) g.globalAlpha = alpha;
      g.drawImage(img || IMG, f[0], f[1], f[2], f[3], Math.round(x - a[0]), Math.round(y - a[1]), f[2], f[3]);
      if (alpha != null) g.globalAlpha = 1;
    }
    function cvs(g, c, x, y, alpha) { if (!c) return; if (alpha != null) g.globalAlpha = alpha; g.drawImage(c, Math.round(x - c.ax), Math.round(y - c.ay)); if (alpha != null) g.globalAlpha = 1; }
    // tinted copies of the atlas (gold statues, grey ruins)
    var TINT = {};
    function tinted(kind) {
      if (TINT[kind]) return TINT[kind];
      try {
        var c = canvas(IMG.width, IMG.height), g = c.getContext('2d'); g.drawImage(IMG, 0, 0);
        var d = g.getImageData(0, 0, c.width, c.height), p = d.data;
        for (var i = 0; i < p.length; i += 4) {
          var l = (p[i] * 0.3 + p[i + 1] * 0.55 + p[i + 2] * 0.15) / 255;
          if (kind === 'gold') { p[i] = 80 + l * 175; p[i + 1] = 50 + l * 165; p[i + 2] = 14 + l * 60; }
          else { var v = l * 170 + 40; p[i] = v; p[i + 1] = v; p[i + 2] = v + 6; }
        }
        g.putImageData(d, 0, 0); TINT[kind] = c;
      } catch (e) { TINT[kind] = IMG; }
      return TINT[kind];
    }
    // season-aware tree and prop sprites (scenes.js asks for 'prop.tree1' and 'prop.stump')
    var SEA = { a: 0, b: 0, f: 1 };
    function seaNow() { return SEA.f < 0.5 ? SEA.a : SEA.b; }
    function sprS(g, name, x, y, alpha) {
      var map = { 'prop.tree1': ['leafy', 1], 'prop.tree2': ['leafy', 2], 'prop.pine': ['pine', 0], 'prop.stump': ['stump', 0], 'prop.stumpS': ['stump', 0], 'prop.sprout': ['sapling', 0], 'prop.bush': ['bush', 0], 'prop.firewood': ['log', 0] };
      var m = map[name];
      if (m) { cvs(g, VA.tree(m[0], m[1], seaNow()), x, y, alpha); return; }
      spr(g, name, x, y, null, alpha);
    }
    function sprRise(g, name, x, y, img, frac) {
      if (name.indexOf('bld.') === 0) { bldNamed(g, name, x, y, null, img, frac); return; }
      var f = A.frames[name];
      if (!f || frac <= 0) return;
      var a = anchor(name), h = Math.max(1, Math.round(f[3] * clamp(frac, 0, 1)));
      g.drawImage(img || IMG, f[0], f[1] + f[3] - h, f[2], h, Math.round(x - a[0]), Math.round(y - a[1] + f[3] - h), f[2], h);
    }
    function bldNamed(g, name, x, y, alpha, img, frac) {
      // 'bld.court' / 'bld.press' (scenes.js sinks them into the ground when they are demolished)
      var kind = name.slice(4).split('.')[0], n = null;
      var c = VA.building(kind === 'court' || kind === 'press' ? kind : 'cottage', { roof: C('#8a8f9a'), snow: seaNow() === 3 });
      if (frac != null) {
        var h = Math.max(1, Math.round(c.height * clamp(frac, 0, 1)));
        g.drawImage(c, 0, c.height - h, c.width, h, Math.round(x - c.ax), Math.round(y - c.ay + c.height - h), c.width, h);
        return n;
      }
      cvs(g, c, x, y, alpha);
    }
    function drawEmote(g, name, x, y, now) {
      var an = A.anims[name];
      if (!an) return;
      var total = (an.durs || []).reduce(function (a, b) { return a + b; }, 0) || an.frames.length * 120;
      var t = now % (total + 900), acc = 0, k = an.frames.length - 1;
      if (an.durs) { for (var i = 0; i < an.durs.length; i++) { acc += an.durs[i]; if (t < acc) { k = i; break; } } }
      if (t > total) return;
      spr(g, an.frames[k], x, y + 3);
    }
    function puff(g, x, y, t, col, n, seed) {
      if (t < 0 || t > 1) return;
      g.fillStyle = col;
      for (var i = 0; i < n; i++) {
        var h = hash(seed + ':' + i), ang = (h % 628) / 100, sp = 3 + (h >> 10) % 5, r = (h >> 4) % 2 + (t < 0.5 ? 1 : 0);
        g.globalAlpha = 0.7 * (1 - t);
        var px = Math.round(x + Math.cos(ang) * sp * t), py = Math.round(y - 1 - Math.abs(Math.sin(ang)) * sp * t - t * 5);
        g.fillRect(px - r, py - r, r * 2 + 1, r * 2 + 1);
      }
      g.globalAlpha = 1;
    }

    // ---------------------------------------------------------------- layout
    function computeLayout(W, H, dpr, ns, focus) {
      var devW = Math.round(W * dpr), devH = Math.round(H * dpr), n = clamp(ns.length, 1, 5);
      var story = !!focus, orient = story || W / H < 1.05 ? 'port' : 'land', tpl = TPL[orient][n];
      var s = Math.max(1, Math.floor(Math.min(devW / tpl.min[0], devH / tpl.min[1])));
      var FW = Math.ceil(devW / s), FH = Math.ceil(devH / s), mode = 'field';
      if (FW < tpl.min[0] || FH < tpl.min[1]) { FW = Math.max(FW, tpl.min[0]); FH = Math.max(FH, tpl.min[1]); mode = 'pan'; }
      var L = { s: s, devW: devW, devH: devH, dpr: dpr, w: FW, h: FH, orient: orient, n: n, mode: mode, story: story, focus: focus, towns: {}, order: [], seed: hash('village:' + FW + 'x' + FH + ':' + ns.map(function (q) { return q.id + q.system; }).join(',')) };
      L.ox = Math.round((devW - FW * s) / 2); L.oy = Math.round((devH - FH * s) / 2);
      ns.slice(0, 5).forEach(function (nn, i) {
        var q = tpl.T[i], cx = Math.round(q[0] * FW), cy = Math.round(q[1] * FH);
        // keep the town box inside the field
        cx = clamp(cx, PCX + 4, FW - (BOX_W - PCX) - 4); cy = clamp(cy, PCY + 18, FH - (BOX_H - PCY) - 16);
        L.towns[nn.id] = { cx: cx, cy: cy, x: cx - PCX, y: cy - PCY, i: i };
        L.order.push(nn.id);
      });
      var cr = Math.round(Math.min(FW, FH) * (orient === 'port' ? 0.15 : 0.17));
      cr = clamp(cr, 34, 62);
      L.commons = { x: Math.round(tpl.C[0] * FW), y: Math.round(tpl.C[1] * FH), r: cr };
      L.commons.x = clamp(L.commons.x, cr + 6, FW - cr - 6); L.commons.y = clamp(L.commons.y, cr + 6, FH - cr - 6);
      buildWorld(L, ns);
      return L;
    }

    // river, roads, lots, forests: everything fixed for a layout
    function buildWorld(L, ns) {
      var FW = L.w, FH = L.h, rnd = mulberry(L.seed), port = L.orient === 'port', islands = look().map === 'islands';
      L.sea = islands;
      // ---- islands (?map=islands): one island per town and one for the shared forest, sea between; riverD below
      // becomes the signed distance to the coast (negative at sea) so every "keep off the water" check still holds
      if (islands) {
        var isl = L.order.map(function (id) { var T = L.towns[id]; return { x: T.cx, y: T.cy + 10 }; });
        isl.push({ x: L.commons.x, y: L.commons.y, r: L.commons.r + 16 });
        isl.forEach(function (I, i) {
          var dn = 1e9; isl.forEach(function (J, j) { if (i !== j) dn = Math.min(dn, Math.hypot(I.x - J.x, I.y - J.y)); });
          var r = I.r || clamp(dn * 0.5, 64, 124);
          I.rx = r * 1.12; I.ry = r * 0.95; I.ph = rnd() * 6.283; I.ph2 = rnd() * 6.283;
        });
        L.isles = isl;
        var nzc = noise2((L.seed >> 2) % 5003), coast = new Float32Array(FW * FH);
        for (var cy0 = 0; cy0 < FH; cy0++) for (var cx0 = 0; cx0 < FW; cx0++) {
          var bestC = -1e9, nn = (nzc(cx0 / 22, cy0 / 22, 2) - 0.5) * 0.26;
          for (var ii = 0; ii < isl.length; ii++) {
            var I2 = isl[ii], ddx = (cx0 - I2.x) / I2.rx, ddy = (cy0 - I2.y) / I2.ry, e2 = Math.hypot(ddx, ddy);
            if (e2 > 1.6) continue;
            var aa = Math.atan2(ddy, ddx), wob = 1 + 0.07 * Math.sin(3 * aa + I2.ph) + 0.05 * Math.sin(5 * aa + I2.ph2) + nn;
            var sd = (wob - e2) * Math.min(I2.rx, I2.ry);
            if (sd > bestC) bestC = sd;
          }
          coast[cy0 * FW + cx0] = bestC < -60 ? -60 : bestC;
        }
        L.coast = coast;
      }
      // ---- river: a meander along the long axis, placed where it clears the towns and the commons best
      var along = port ? FH : FW, across = port ? FW : FH, best = null;
      var obs = L.order.map(function (id) { var t = L.towns[id]; return { a: port ? t.cx : t.cy, b: port ? t.cy : t.cx, r: port ? 64 : 54 }; });
      obs.push({ a: port ? L.commons.x : L.commons.y, b: port ? L.commons.y : L.commons.x, r: L.commons.r + 6 });
      for (var k = 0; k < 220; k++) {
        var base = 0.06 + rnd() * 0.88, amp = across * (0.03 + rnd() * 0.08), lam = along * (0.45 + rnd() * 0.7), ph = rnd() * 6.283, amp2 = across * rnd() * 0.03, ph2 = rnd() * 6.283;
        var fn = (function (b0, a0, l0, p0, a2, p2) { return function (t) { return b0 * across + a0 * Math.sin(t / l0 * 6.283 + p0) + a2 * Math.sin(t / (l0 * 0.37) + p2); }; })(base, amp, lam, ph, amp2, ph2);
        var score = 1e9;
        obs.forEach(function (o) { for (var dt = -o.r; dt <= o.r; dt += 6) { var d = Math.abs(fn(o.b + dt) - o.a) - Math.sqrt(Math.max(0, o.r * o.r - dt * dt)) - 9; if (d < score) score = d; } });
        // prefer a river away from the very edge, and with some bend
        var sc = Math.min(score, 30) + Math.min(fn(0), across - fn(0), 60) * 0.15 + amp * 0.05;
        if (!best || sc > best.sc) best = { sc: sc, fn: fn, ok: score > 0 };
      }
      L.river = best && best.ok && !islands ? { port: port, c: [], hw: [] } : null;
      if (L.river) for (var t = 0; t < along; t++) { L.river.c.push(best.fn(t)); L.river.hw.push(6.5 + 1.6 * Math.sin(t / 37 + 1.3) + 0.8 * Math.sin(t / 11)); }
      function riverD(x, y) {
        // signed distance (px, across the axis) from the river bank; negative inside the water
        if (L.coast) { var X = Math.round(x), Y = Math.round(y); if (X < 0 || Y < 0 || X >= FW || Y >= FH) return -60; return L.coast[Y * FW + X]; }
        if (!L.river) return 999;
        var t = Math.round(port ? y : x), q = clamp(t, 0, L.river.c.length - 1);
        return Math.abs((port ? x : y) - L.river.c[q]) - L.river.hw[q];
      }
      L.riverD = riverD;

      // ---- roads: A* over a coarse grid around towns, the lake and (expensively) across the river
      var G = 3, GW = Math.ceil(FW / G), GH = Math.ceil(FH / G), cost = new Float32Array(GW * GH), landCost = cost;
      for (var gy = 0; gy < GH; gy++) for (var gx = 0; gx < GW; gx++) {
        var x = gx * G + 1, y = gy * G + 1, c = 1, rd = riverD(x, y);
        if (rd < 3) c += islands ? 900 : 7;
        var dc = Math.hypot(x - L.commons.x, y - L.commons.y);
        if (dc < L.commons.r - 4) c += 40; else if (dc < L.commons.r + 4) c += 3;
        if (x < 6 || y < 6 || x > FW - 6 || y > FH - 6) c += 4;
        L.order.forEach(function (id) {
          var T = L.towns[id], lx = x - T.x, ly = y - T.y;
          if (lx > CORE.x0 - 4 && lx < CORE.x1 + 4 && ly > CORE.y0 - 2 && ly < CORE.y1 && !(lx > 46 && lx < 66 && ly > 60)) c += 200;
        });
        cost[gy * GW + gx] = c;
      }
      function astar(a, b, cost) {
        cost = cost || landCost;
        var sx = clamp(Math.round(a.x / G), 0, GW - 1), sy = clamp(Math.round(a.y / G), 0, GH - 1), tx = clamp(Math.round(b.x / G), 0, GW - 1), ty = clamp(Math.round(b.y / G), 0, GH - 1);
        var dist = new Float32Array(GW * GH).fill(1e9), prev = new Int32Array(GW * GH).fill(-1), h = new Heap(), s0 = sy * GW + sx, goal = ty * GW + tx;
        dist[s0] = 0; h.push([0, s0]);
        var D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.41], [1, -1, 1.41], [-1, 1, 1.41], [-1, -1, 1.41]], guard = 0;
        while (h.a.length && guard++ < 200000) {
          var cur = h.pop(), ci = cur[1];
          if (ci === goal) break;
          var cdist = dist[ci];
          if (cur[0] - Math.hypot(ci % GW - tx, (ci / GW | 0) - ty) * 0.9 > cdist + 1e-6) continue;
          var cx2 = ci % GW, cy2 = (ci / GW) | 0;
          for (var d = 0; d < 8; d++) {
            var nx = cx2 + D8[d][0], ny = cy2 + D8[d][1];
            if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
            var ni = ny * GW + nx, nd = cdist + D8[d][2] * (cost[ni] + cost[ci]) * 0.5;
            if (nd < dist[ni]) { dist[ni] = nd; prev[ni] = ci; h.push([nd + Math.hypot(nx - tx, ny - ty) * 0.9, ni]); }
          }
        }
        var path = [], p = goal;
        if (prev[p] < 0 && p !== s0) return [a, b];
        while (p >= 0) { path.unshift({ x: (p % GW) * G + 1, y: ((p / GW) | 0) * G + 1 }); if (p === s0) break; p = prev[p]; }
        path[0] = { x: a.x, y: a.y }; path.push({ x: b.x, y: b.y });
        // Chaikin smoothing, then thin out
        for (var it = 0; it < 3; it++) {
          var q = [path[0]];
          for (var i = 0; i < path.length - 1; i++) { var P0 = path[i], P1 = path[i + 1]; q.push({ x: P0.x * 0.75 + P1.x * 0.25, y: P0.y * 0.75 + P1.y * 0.25 }, { x: P0.x * 0.25 + P1.x * 0.75, y: P0.y * 0.25 + P1.y * 0.75 }); }
          q.push(path[path.length - 1]); path = q;
        }
        var out = [path[0]];
        for (var j = 1; j < path.length; j++) if (Math.hypot(path[j].x - out[out.length - 1].x, path[j].y - out[out.length - 1].y) >= 2.5 || j === path.length - 1) out.push(path[j]);
        // mark the road so later roads reuse it (cheaper) and lots avoid it
        out.forEach(function (p2) { var gi = clamp(Math.round(p2.y / G), 0, GH - 1) * GW + clamp(Math.round(p2.x / G), 0, GW - 1); cost[gi] = Math.min(cost[gi], 0.55); });
        return out;
      }
      function gateOut(id) { var T = L.towns[id]; return { x: T.x + PLACES['gate.out'][0], y: T.y + PLACES['gate.out'][1] }; }
      function gateIn(id) { var T = L.towns[id]; return { x: T.x + PLACES.gate[0], y: T.y + PLACES.gate[1] - 6 }; }
      L.gateW = {}; L.order.forEach(function (id) { L.gateW[id] = gateOut(id); });
      // commons entrance: the point on the forest edge facing the towns' centroid
      var mx = 0, my = 0; L.order.forEach(function (id) { mx += L.towns[id].cx; my += L.towns[id].cy; }); mx /= Math.max(1, L.order.length); my /= Math.max(1, L.order.length);
      var ca = Math.atan2(my - L.commons.y, mx - L.commons.x);
      L.commons.door = { x: Math.round(L.commons.x + Math.cos(ca) * (L.commons.r + 4)), y: Math.round(L.commons.y + Math.sin(ca) * (L.commons.r + 4)) };
      // the road graph: each town to the commons, a tree of town-to-town roads, and one road off the map
      L.roads = []; L.edges = {};
      function addEdge(a, b, pa, pb) { var pts = astar(pa, pb); var e = { a: a, b: b, pts: pts }; L.roads.push(e); (L.edges[a] = L.edges[a] || []).push(e); (L.edges[b] = L.edges[b] || []).push(e); return e; }
      if (islands) buildSea();
      else L.order.forEach(function (id) { addEdge(id, '__commons', gateOut(id), L.commons.door); });
      // islands: a dock on each island's shore facing the others, a road from the gate to it, boat lanes between docks
      function buildSea() {
        var seaCost = new Float32Array(GW * GH);
        for (var sy = 0; sy < GH; sy++) for (var sx = 0; sx < GW; sx++) { var rdq = riverD(sx * G + 1, sy * G + 1); seaCost[sy * GW + sx] = rdq > -2 ? 4000 : rdq > -6 ? 4 : 1; }
        var mx0 = 0, my0 = 0; L.isles.forEach(function (I) { mx0 += I.x; my0 += I.y; }); mx0 /= L.isles.length; my0 /= L.isles.length;
        function dockFrom(x0, y0) {
          var a0 = Math.atan2(my0 - y0, mx0 - x0);
          for (var tries = 0; tries < 9; tries++) {
            var a = a0 + (tries % 2 ? 1 : -1) * Math.ceil(tries / 2) * 0.35, dx = Math.cos(a), dy = Math.sin(a);
            for (var t2 = 0; t2 < 320; t2++) {
              var x = x0 + dx * t2, y = y0 + dy * t2;
              if (riverD(x, y) < 3) {
                var land = { x: Math.round(x - dx * 3), y: Math.round(y - dy * 3) }, k2 = 9;
                while (k2 < 30 && riverD(x + dx * k2, y + dy * k2) > -4) k2++;
                var pier = { x: Math.round(x + dx * k2), y: Math.round(y + dy * k2) };
                if (riverD(pier.x, pier.y) < -3) return { land: land, pier: pier, ang: a };
                break;
              }
            }
          }
          return null;
        }
        L.docks = {}; L.seaEdges = [];
        function addSea(a, b, A0, B0) {
          var mid = astar(A0.pier, B0.pier, seaCost), pts = [A0.land, A0.pier].concat(mid.slice(1, -1)).concat([B0.pier, B0.land]);
          var e = { a: a, b: b, pts: pts, sea: true }; L.seaEdges.push(e); (L.edges[a] = L.edges[a] || []).push(e); (L.edges[b] = L.edges[b] || []).push(e); return e;
        }
        L.order.forEach(function (id) { var g0 = gateOut(id), d = dockFrom(g0.x, g0.y); if (!d) return; L.docks[id] = d; addEdge(id, '__dock:' + id, g0, d.land); });
        var dc = dockFrom(L.commons.door.x, L.commons.door.y);
        if (dc) { L.docks.__commons = dc; addEdge('__commons', '__dock:__commons', L.commons.door, dc.land); }
        // piers: plank decks from the shore out to deep water
        L.piers = Object.keys(L.docks).map(function (k) { var d = L.docks[k], mx1 = (d.land.x + d.pier.x) / 2, my1 = (d.land.y + d.pier.y) / 2; return { x: mx1, y: my1, ang: d.ang, len: Math.hypot(d.pier.x - d.land.x, d.pier.y - d.land.y) + 2 }; });
        // lanes: every town to the forest island, and a tree of town-to-town lanes
        L.order.forEach(function (id) { if (L.docks[id] && dc) addSea('__dock:' + id, '__dock:__commons', L.docks[id], dc); });
        var tree = [L.order[0]];
        while (tree.length < L.order.length) {
          var bb = null;
          tree.forEach(function (a) { L.order.forEach(function (b2) { if (tree.indexOf(b2) >= 0) return; var d2 = Math.hypot(L.towns[a].cx - L.towns[b2].cx, L.towns[a].cy - L.towns[b2].cy); if (!bb || d2 < bb.d) bb = { a: a, b: b2, d: d2 }; }); });
          if (L.docks[bb.a] && L.docks[bb.b]) addSea('__dock:' + bb.a, '__dock:' + bb.b, L.docks[bb.a], L.docks[bb.b]);
          tree.push(bb.b);
        }
        // the way off the map: a lane from the dock nearest an edge out to sea
        var exI = L.order.filter(function (id) { return L.docks[id]; }).sort(function (a, b) { var A1 = L.docks[a].pier, B1 = L.docks[b].pier; return Math.min(A1.x, FW - A1.x, A1.y, FH - A1.y) - Math.min(B1.x, FW - B1.x, B1.y, FH - B1.y); })[0];
        if (exI) {
          var P1 = L.docks[exI].pier, edges = [{ x: 2, y: P1.y, d: P1.x }, { x: FW - 3, y: P1.y, d: FW - P1.x }, { x: P1.x, y: 2, d: P1.y }, { x: P1.x, y: FH - 3, d: FH - P1.y }].sort(function (a, b) { return a.d - b.d; })[0];
          var off = { x: edges.x < 3 ? -8 : edges.x > FW - 4 ? FW + 8 : edges.x, y: edges.y < 3 ? -8 : edges.y > FH - 4 ? FH + 8 : edges.y };
          var lane = astar(P1, { x: edges.x, y: edges.y }, seaCost), pts2 = [L.docks[exI].land, P1].concat(lane.slice(1)).concat([off]);
          var e2 = { a: '__dock:' + exI, b: '__exit', pts: pts2, sea: true }; L.seaEdges.push(e2); (L.edges[e2.a] = L.edges[e2.a] || []).push(e2); (L.edges.__exit = L.edges.__exit || []).push(e2);
        }
      }
      var inTree = [L.order[0]];
      while (!islands && inTree.length < L.order.length) {
        var bb = null;
        inTree.forEach(function (a) { L.order.forEach(function (b2) { if (inTree.indexOf(b2) >= 0) return; var d = Math.hypot(L.towns[a].cx - L.towns[b2].cx, L.towns[a].cy - L.towns[b2].cy); if (!bb || d < bb.d) bb = { a: a, b: b2, d: d }; }); });
        addEdge(bb.a, bb.b, gateOut(bb.a), gateOut(bb.b)); inTree.push(bb.b);
      }
      // exit road: from the town nearest the bottom (portrait) or right edge (landscape) off the field
      // with a river, the road out of the map crosses it on a bridge from the town nearest the water
      var ex;
      if (islands) { /* the exit is a sea lane (buildSea) */ }
      else if (L.river) {
        ex = L.order.slice().sort(function (a, b) { return Math.abs(riverD(L.towns[a].cx, L.towns[a].cy)) - Math.abs(riverD(L.towns[b].cx, L.towns[b].cy)); })[0];
        var Te = L.towns[ex], go0 = gateOut(ex), al = port ? Te.cy : Te.cx, rc = L.river.c[clamp(Math.round(al), 0, L.river.c.length - 1)], ac = port ? Te.cx : Te.cy;
        var far = ac < rc ? (port ? FW + 6 : FH + 6) : -6, along2 = clamp(al + 30, 12, (port ? FH : FW) - 12);
        addEdge(ex, '__exit', go0, port ? { x: far, y: along2 } : { x: along2, y: far });
      } else if (!islands) {
        ex = L.order.slice().sort(function (a, b) { return port ? L.towns[b].cy - L.towns[a].cy : L.towns[b].cx - L.towns[a].cx; })[0];
        if (ex) { var go = gateOut(ex); addEdge(ex, '__exit', go, port ? { x: clamp(go.x + 30, 8, FW - 8), y: FH + 6 } : { x: FW + 6, y: clamp(go.y + 20, 8, FH - 8) }); }
      }
      // the short paved lane from each gate up into the plaza
      L.order.forEach(function (id) { L.roads.push({ a: id, b: id, pts: [gateIn(id), gateOut(id)], lane: true }); });
      // bridges: where a road crosses the river
      L.bridges = [];
      L.roads.forEach(function (e) {
        var inW = false, start = null, pts = e.pts, len = polyLen(pts);
        for (var d0 = 0; d0 <= len; d0 += 1) {
          var p0 = polyPt(pts, d0), w = riverD(p0.x, p0.y) < 2;
          if (w && !inW) start = { d: d0, p: p0 };
          if (!w && inW && start) { var mid = polyPt(pts, (start.d + d0) / 2); L.bridges.push({ x: mid.x, y: mid.y, ang: Math.atan2(mid.dy, mid.dx), len: d0 - start.d + 6 }); start = null; }
          inW = w;
        }
      });
      if (islands && L.piers) L.piers.forEach(function (p) { L.bridges.push(p); });
      // a road distance field for lots and decor
      var roadMask = new Uint8Array(FW * FH);
      L.roads.forEach(function (e) { var len = polyLen(e.pts); for (var d1 = 0; d1 <= len; d1 += 1) { var p1 = polyPt(e.pts, d1); for (var yy = -5; yy <= 5; yy++) for (var xx = -5; xx <= 5; xx++) { var X = Math.round(p1.x + xx), Y = Math.round(p1.y + yy); if (X < 0 || Y < 0 || X >= FW || Y >= FH) continue; var dd = Math.hypot(xx, yy); var v = dd < 2.2 ? 3 : dd < 4 ? 2 : 1; if (v > roadMask[Y * FW + X]) roadMask[Y * FW + X] = v; } } });
      L.roadMask = roadMask;

      // ---- lots: houses close to the plaza, fields further out, in each town's own patch of land
      function ownerOf(x, y) { var bestId = null, bd = 1e9, second = 1e9; L.order.forEach(function (id) { var T = L.towns[id], d = Math.hypot((x - T.cx) * 0.9, y - T.cy); if (d < bd) { second = bd; bd = d; bestId = id; } else if (d < second) second = d; }); return { id: bestId, d: bd, margin: second - bd }; }
      function clearAt(x, y, hw, hh, pad) {
        if (x - hw < 4 || x + hw > FW - 4 || y - hh < 10 || y + 2 > FH - 6) return false;
        for (var yy = Math.floor(y - hh - pad); yy <= y + pad; yy += 2) for (var xx = Math.floor(x - hw - pad); xx <= x + hw + pad; xx += 2) {
          if (xx < 0 || yy < 0 || xx >= FW || yy >= FH) continue;
          if (roadMask[yy * FW + xx] >= 2) return false;
        }
        if (riverD(x, y) < 8 || riverD(x, y - hh) < 6 || riverD(x - hw, y) < 6 || riverD(x + hw, y) < 6) return false;
        if (Math.hypot(x - L.commons.x, y - L.commons.y) < L.commons.r + 10) return false;
        for (var k2 = 0; k2 < L.order.length; k2++) { var T = L.towns[L.order[k2]], lx = x - T.x, ly = y - T.y; if (lx + hw > CORE.x0 && lx - hw < CORE.x1 && ly > CORE.y0 && ly - hh < CORE.y1) return false; }
        return true;
      }
      var taken = [];
      function free(x, y, w, h) { for (var i = 0; i < taken.length; i++) { var q = taken[i]; if (Math.abs(q.x - x) * 2 < q.w + w && Math.abs(q.y - y) * 2 < q.h + h) return false; } return true; }
      L.lots = {}; L.fields = {}; L.extras = {};
      L.order.forEach(function (id) {
        var T = L.towns[id], sys = (nationOf(id) || {}).system, grid = sys === 'central_planning', r2 = mulberry(hash('lots:' + id + L.seed));
        var cands = [];
        var stepX = grid ? 22 : 19, stepY = grid ? 23 : 15;
        for (var yy = T.cy - 120; yy <= T.cy + 130; yy += stepY) for (var xx = T.cx - 150; xx <= T.cx + 150; xx += stepX) {
          var jx = grid ? 0 : (r2() - 0.5) * 4, jy = grid ? 0 : (r2() - 0.5) * 3, ox2 = grid ? 0 : ((Math.round((yy - T.cy) / stepY) % 2) ? stepX / 2 : 0);
          var X = Math.round(xx + ox2 + jx), Y = Math.round(yy + jy), own = ownerOf(X, Y);
          if (own.id !== id || own.margin < 16) continue;
          var d = Math.hypot((X - T.cx) * 0.85, (Y - T.cy - 6) * 1.1);
          if (d > 150) continue;
          cands.push({ x: X, y: Y, d: d + (grid ? 0 : r2() * 10) });
        }
        cands.sort(function (a, b) { return a.d - b.d; });
        var lots = [];
        // the first lots (nearest the plaza) are wide enough for a mansion
        cands.forEach(function (q) {
          if (lots.length >= 30) return;
          var big = lots.length < 3 && !grid, fw = big ? 30 : 19, fh = big ? 18 : 15;
          if (!clearAt(q.x, q.y, fw / 2 - 1, 16, 1) || !free(q.x, q.y - 6, fw, fh)) return;
          taken.push({ x: q.x, y: q.y - 6, w: fw, h: fh }); lots.push({ x: q.x, y: q.y, k: lots.length, big: big });
        });
        L.lots[id] = lots;
      });
      // fields and work buildings after every town has its houses
      L.order.forEach(function (id) {
        var T = L.towns[id], r3 = mulberry(hash('fields:' + id + L.seed)), cands = [];
        // fields on a grid so they tile into a patchwork around the houses
        for (var yy = T.cy - 150; yy <= T.cy + 160; yy += 14) for (var xx = T.cx - 170; xx <= T.cx + 170; xx += 21) {
          var X = Math.round(xx), Y = Math.round(yy), own = ownerOf(X, Y);
          if (own.id !== id || own.margin < 10) continue;
          var d = Math.hypot((X - T.cx) * 0.8, (Y - T.cy) * 1.1);
          if (d < 50) continue;
          cands.push({ x: X, y: Y, d: d + r3() * 6 });
        }
        cands.sort(function (a, b) { return a.d - b.d; });
        var fl = [];
        cands.forEach(function (q) { if (fl.length >= 18) return; if (!clearAt(q.x, q.y + 6, 10, 2, 0) || !clearAt(q.x, q.y - 5, 10, 2, 0) || !free(q.x, q.y, 20, 13)) return; taken.push({ x: q.x, y: q.y, w: 20, h: 13 }); fl.push({ x: q.x - 9, y: q.y - 6, k: fl.length, v: hash(id + ':' + fl.length) % 9 }); });
        L.fields[id] = fl;
        // the windmill and the system's work buildings, near the fields
        var ex2 = [];
        ['mill', 'work', 'work2'].forEach(function (k3) {
          for (var i = 0; i < cands.length; i++) { var q = cands[i]; if (!clearAt(q.x, q.y, 13, 24, 1) || !free(q.x, q.y - 10, 28, 26)) continue; taken.push({ x: q.x, y: q.y - 10, w: 28, h: 26 }); ex2.push({ x: q.x, y: q.y, kind: k3 }); break; }
        });
        L.extras[id] = ex2;
      });
      L.taken = taken;

      // ---- the commons: a dense forest around a lake; trees fall in a fixed order (the edge nearest the towns first)
      var Cm = L.commons, rc = mulberry(hash('commons:' + L.seed)), ft = [];
      for (var yy2 = -Cm.r - 4; yy2 <= Cm.r + 4; yy2 += 4) for (var xx2 = -Cm.r - 6; xx2 <= Cm.r + 6; xx2 += 4) {
        var X2 = Math.round(Cm.x + xx2 + (rc() - 0.5) * 3), Y2 = Math.round(Cm.y + yy2 + (rc() - 0.5) * 3), dd = Math.hypot((X2 - Cm.x) * 0.92, Y2 - Cm.y);
        var edge = Cm.r * (0.92 + 0.16 * Math.sin(Math.atan2(Y2 - Cm.y, X2 - Cm.x) * 3 + 1.7));
        if (dd > edge || dd < Cm.r * 0.42) continue;
        if (riverD(X2, Y2) < 3) continue;
        var dDoor = Math.hypot(X2 - Cm.door.x, Y2 - Cm.door.y);
        ft.push({ x: X2, y: Y2, kind: rc() < 0.45 ? 'pine' : 'leafy', v: Math.floor(rc() * 3), k: dDoor + rc() * 16 });
      }
      ft.sort(function (a, b) { return b.k - a.k; });   // rank 0 = deepest; the last ranks (near the door) fall first
      L.forest = ft;

      // ---- static forests and decor: noise clusters away from towns, roads, the river and fields
      var nz = noise2(L.seed % 100000), decor = [], rd2 = mulberry(hash('decor:' + L.seed));
      function nearTown(x, y, pad) { for (var i = 0; i < L.order.length; i++) { var T = L.towns[L.order[i]]; if (Math.hypot((x - T.cx) * 0.85, (y - T.cy - 8) * 1.05) < pad) return true; } return false; }
      // a tree stands at its base and its crown rises ~16 px: keep bases out of the band just below a lot or field too
      function nearTaken(x, y, pad) { for (var i = 0; i < taken.length; i++) { var q = taken[i]; if (Math.abs(q.x - x) < q.w / 2 + pad && y > q.y - q.h / 2 - pad - 4 && y < q.y + q.h / 2 + pad + 16) return true; } return false; }
      for (var y3 = 6; y3 < FH + 6; y3 += 4) for (var x3 = 2; x3 < FW + 2; x3 += 4) {
        var X3 = x3 + Math.round((rd2() - 0.5) * 3), Y3 = y3 + Math.round((rd2() - 0.5) * 3);
        var dens = nz(X3 / 70, Y3 / 70, 3), edgeBoost = Math.max(0, 1 - Math.min(X3, FW - X3, Y3, FH - Y3) / 60) * 0.18;
        var want = dens + edgeBoost > 0.555, scatter = rd2() < 0.01;
        if (!want && !scatter) continue;
        if (nearTown(X3, Y3, want ? 92 : 78) || nearTaken(X3, Y3, 3)) continue;
        if (Math.hypot(X3 - Cm.x, Y3 - Cm.y) < Cm.r + 8) continue;
        var rm = X3 >= 0 && Y3 >= 0 && X3 < FW && Y3 < FH ? roadMask[Y3 * FW + X3] : 0;
        if (rm >= 1 || riverD(X3, Y3) < 3) continue;
        var pick = rd2(), kind = dens > 0.66 ? (pick < 0.6 ? 'pine' : 'leafy') : (pick < 0.35 ? 'pine' : pick < 0.85 ? 'leafy' : 'blossom');
        if (scatter && !want) kind = rd2() < 0.5 ? 'bush' : rd2() < 0.5 ? 'rock' : 'leafy';
        decor.push({ x: X3, y: Y3, kind: kind, v: Math.floor(rd2() * 3) });
      }
      decor.sort(function (a, b) { return a.y - b.y; });
      L.decor = decor;
      L.treeCount = decor.filter(function (d) { return d.kind === 'pine' || d.kind === 'leafy' || d.kind === 'blossom'; }).length;
      L.pathCache = {};
    }

    // road path between two graph nodes (towns, '__commons', '__exit'): a list of points
    function routeBetween(L, a, b) {
      var key = a + '>' + b;
      if (L.pathCache[key] !== undefined) return L.pathCache[key];
      var prev = {}, seen = {}, q = [a]; seen[a] = 1;
      while (q.length) { var cur = q.shift(); if (cur === b) break; (L.edges[cur] || []).forEach(function (e) { var o = e.a === cur ? e.b : e.a; if (!seen[o]) { seen[o] = 1; prev[o] = { from: cur, e: e }; q.push(o); } }); }
      if (!seen[b]) return (L.pathCache[key] = null);
      var chain = [], n = b;
      while (n !== a) { chain.unshift(prev[n]); n = prev[n].from; }
      var pts = [];
      chain.forEach(function (st) { var p = st.e.a === st.from ? st.e.pts : st.e.pts.slice().reverse(); pts = pts.concat(pts.length ? p.slice(1) : p); });
      return (L.pathCache[key] = pts);
    }

    // ---------------------------------------------------------------- terrain (one canvas per season)
    var GRASS = [
      { base: C('#7cba52'), light: C('#8fc860'), dark: C('#6aa846'), deep: C('#5c963e'), flowers: [C('#ffffff'), C('#f6d34a'), C('#f2a0c0'), C('#c8a0f0'), C('#ffffff')] },
      { base: C('#5d9f42'), light: C('#6cb04c'), dark: C('#4f8c38'), deep: C('#437c30'), flowers: [C('#f6d34a'), C('#ffffff')] },
      { base: C('#a39a4e'), light: C('#b4aa5a'), dark: C('#8e8642'), deep: C('#7c7638'), flowers: [C('#e0862a'), C('#c8452c'), C('#e8c040')] },
      { base: C('#eaf0f6'), light: C('#f8fbfd'), dark: C('#d4e0ec'), deep: C('#c2d2e4'), flowers: [] }
    ];
    // soft palette (default): muted olive greens closer to Ori / Banners & Thrones; ?palette=bright keeps the old set
    var GRASS_SOFT = [
      { base: C('#86a660'), light: C('#93b16b'), dark: C('#789856'), deep: C('#6b8a4c'), flowers: [C('#f4f0e4'), C('#e8cf62'), C('#e2a8bc'), C('#b8a2d8'), C('#f4f0e4')] },
      { base: C('#6f9150'), light: C('#7c9d5a'), dark: C('#638547'), deep: C('#57773e'), flowers: [C('#e8cf62'), C('#f4f0e4'), C('#b8a2d8')] },
      { base: C('#a0975c'), light: C('#ada466'), dark: C('#8d8550'), deep: C('#7b7446'), flowers: [C('#d0843a'), C('#b8543a'), C('#d8b850')] },
      { base: C('#e6ecf2'), light: C('#f4f7fa'), dark: C('#d2dce6'), deep: C('#c0cddc'), flowers: [] }
    ];
    function look() { try { return (env.look && env.look()) || {}; } catch (e) { return {}; } }
    function softPal() { return look().palette !== 'bright'; }
    var DIRT = [C('#b88e5e'), C('#c9a070'), C('#9a7448')], DIRT_W = [C('#c4ccd8'), C('#d6dde6'), C('#a8b4c4')];
    var WATER = [C('#3f7fc6'), C('#5a9ad8'), C('#2f68a8'), C('#9ccaf0')], ICE = [C('#8db6de'), C('#a9c9e8'), C('#7aa4d0'), C('#e8f2fc')];
    var SAND = C('#d8c48e'), SAND_W = C('#e4ecf4');
    function renderGround(L, sea) {
      var FW = L.w, FH = L.h, cv = canvas(FW, FH), g = cv.getContext('2d'), img = g.createImageData(FW, FH), d = img.data;
      var P = (softPal() ? GRASS_SOFT : GRASS)[sea], nz = noise2(L.seed % 9973), nz2 = noise2((L.seed >> 3) % 7919), rnd = mulberry(hash('ground:' + L.seed));
      var dirt = sea === 3 ? DIRT_W : DIRT, water = sea === 3 ? ICE : WATER, sand = sea === 3 ? SAND_W : SAND;
      // town ground: worn earth around the core
      var townD = L.order.map(function (id) { return L.towns[id]; });
      for (var y = 0; y < FH; y++) for (var x = 0; x < FW; x++) {
        var i = (y * FW + x) * 4, n1 = nz(x / 26, y / 26, 3), n2 = nz2(x / 6, y / 6, 2), h = hash(x * 7919 + y * 104729) % 1000;
        var c;
        // big soft patches + fine mottling
        var v = n1 * 0.82 + n2 * 0.18;
        c = v > 0.62 ? P.light : v > 0.46 ? P.base : v > 0.36 ? P.dark : P.deep;
        if (h < 22) c = mix(c, P.light, 0.45); else if (h > 975) c = mix(c, P.dark, 0.5);
        if (sea === 3) { c = v > 0.55 ? P.light : v > 0.4 ? P.base : v > 0.3 ? P.dark : P.deep; if (h < 30) c = P.light; }
        // worn earth in town
        for (var k = 0; k < townD.length; k++) {
          var T = townD[k], dd = Math.hypot((x - T.cx) * 0.9, (y - T.cy - 4) * 1.15);
          if (dd < 66) { var wear = (1 - dd / 66) * 0.9 + (n2 - 0.5) * 0.9; if (wear > 0.42) c = mix(c, sea === 3 ? P.dark : dirt[0], clamp((wear - 0.42) * 2.2, 0, 0.55)); }
        }
        // flowers
        if (P.flowers.length && h > 996 - (sea === 0 ? 10 : 2)) c = P.flowers[h % P.flowers.length];
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
      }
      function put(x, y, c, a) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= FW || y >= FH) return; var i = (y * FW + x) * 4; if (a == null) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; } else { d[i] = d[i] + (c[0] - d[i]) * a; d[i + 1] = d[i + 1] + (c[1] - d[i + 1]) * a; d[i + 2] = d[i + 2] + (c[2] - d[i + 2]) * a; } }
      // grass tufts
      if (sea !== 3) for (var t = 0; t < FW * FH / 90; t++) { var tx = rnd() * FW, ty = rnd() * FH; put(tx, ty, P.deep, 0.5); put(tx, ty - 1, P.dark, 0.4); }
      // river: water with ripples, sandy banks; ice in winter
      if (L.coast) {
        // the sea: beaches, shallows over sand, deep water; in winter, ice floes and a frozen rim
        var nzi = noise2((L.seed >> 4) % 6007), seaW = sea === 3 ? [C('#3a6e9e'), C('#4a80b0'), C('#2e5e8c'), C('#8fb2d0')] : WATER;
        for (var yy3 = 0; yy3 < FH; yy3++) for (var xx3 = 0; xx3 < FW; xx3++) {
          var rd3 = L.coast[yy3 * FW + xx3];
          if (rd3 > 5) continue;
          var h3 = hash(xx3 * 31 + yy3 * 17) % 100;
          if (rd3 > 0.5) { put(xx3, yy3, h3 < 12 ? mix(sand, C('#ffffff'), 0.25) : sand, rd3 > 3.5 ? 0.5 : 1); continue; }
          var dep = -rd3, wc3;
          if (dep < 1.5) wc3 = sea === 3 ? ICE[3] : C('#f2f4ee');   // surf line / shore ice
          else if (dep < 7) wc3 = mix(seaW[1], sand, dep < 4 ? 0.42 : 0.22);
          else if (dep < 18) wc3 = seaW[1];
          else wc3 = seaW[0];
          if (sea !== 3 && dep >= 3 && (xx3 * 3 + yy3 * 7) % 23 === 0 && h3 < 40) wc3 = seaW[3];
          else if (h3 < 5 && dep >= 7) wc3 = seaW[2];
          if (sea === 3 && dep > 3) {
            // ice floes: sparse, small plates with a darker rim; a frozen fringe near the shore
            var fl = nzi(xx3 / 7, yy3 / 7, 1), rim = dep < 6 ? 0.08 : 0;
            if (fl > 0.8 - rim) wc3 = fl > 0.83 - rim ? (h3 < 25 ? ICE[1] : ICE[3]) : ICE[2];
          }
          put(xx3, yy3, wc3);
        }
      }
      if (L.river) {
        for (var yy = 0; yy < FH; yy++) for (var xx = 0; xx < FW; xx++) {
          var rd = L.riverD(xx, yy);
          if (rd > 2.5) continue;
          var hh = hash(xx * 31 + yy * 17) % 100;
          if (rd > 0.5) { put(xx, yy, sand, rd > 1.6 ? 0.55 : 1); continue; }
          var depth = -rd, wc = depth > 3 ? water[0] : water[1];
          if (depth < 1.2) wc = mix(water[1], sand, 0.25);
          var wave = ((xx + yy * 2 + (L.river.port ? xx : yy) * 0) % 9 === 0) && hh < 55;
          if (sea === 3) { wc = depth > 2.5 ? water[0] : water[1]; if (hh < 9) wc = water[2]; if (hh > 94) wc = water[3]; }
          else if (wave) wc = water[3];
          else if (hh < 8) wc = water[2];
          put(xx, yy, wc);
        }
      }
      // roads: packed earth with lighter ruts, a darker edge (snow-packed in winter)
      var rm = L.roadMask;
      for (var q = 0; q < FW * FH; q++) {
        var m = rm[q]; if (!m) continue;
        var px = q % FW, py = (q / FW) | 0;
        if (L.riverD(px, py) < 1) continue;
        var hq = hash(q) % 100;
        if (m === 3) put(px, py, hq < 20 ? dirt[1] : dirt[0]);
        else if (m === 2) put(px, py, dirt[2], sea === 3 ? 0.35 : 0.45);
      }
      // plazas: cobblestones in an oval in front of the hall
      L.order.forEach(function (id) {
        var T = L.towns[id];
        for (var yy2 = -20; yy2 <= 20; yy2++) for (var xx2 = -34; xx2 <= 34; xx2++) {
          var e = (xx2 * xx2) / (33 * 33) + (yy2 * yy2) / (19 * 19);
          if (e > 1) continue;
          var X = T.cx + xx2, Y = T.cy + yy2 - 2, mortar = (yy2 + 40) % 3 === 0 || (xx2 + 40 + (((yy2 + 40) / 3 | 0) % 2) * 2) % 4 === 0;
          var st = sea === 3 ? (mortar ? C('#c4ccd8') : C('#e6ebf2')) : (mortar ? C('#8c8478') : (hash(X * 13 + Y * 7) % 5 ? C('#c2b8a6') : C('#b0a694')));
          if (e > 0.86) st = sea === 3 ? C('#b4bfcc') : C('#7c746a');
          put(X, Y, st);
        }
      });
      g.putImageData(img, 0, 0);
      g.imageSmoothingEnabled = false;
      // bridges: plank decks across the river, rails on both sides
      L.bridges.forEach(function (b) {
        g.save(); g.translate(Math.round(b.x), Math.round(b.y)); g.rotate(b.ang);
        var hl = Math.round(b.len / 2);
        g.fillStyle = sea === 3 ? '#cfd6de' : '#6a4a2e'; g.fillRect(-hl, -4, hl * 2, 8);
        g.fillStyle = sea === 3 ? '#e8edf2' : '#a87a4a'; g.fillRect(-hl, -3, hl * 2, 6);
        g.fillStyle = sea === 3 ? '#b8c2ce' : '#8a6038'; for (var px2 = -hl + 1; px2 < hl; px2 += 2) g.fillRect(px2, -3, 1, 6);
        g.fillStyle = '#4a3220'; g.fillRect(-hl, -4, hl * 2, 1); g.fillRect(-hl, 3, hl * 2, 1);
        g.restore();
      });
      // static forests, bushes and rocks (y-sorted already)
      L.decor.forEach(function (o) { cvs(g, VA.tree(o.kind, o.v, sea), o.x, o.y); });
      return cv;
    }

    // the commons: lake (shrinking with the stock), cleared dirt under felled trees
    function commonsCanvas(L, sea, ratio, cutKey, F) {
      var Cm = L.commons, S = Cm.r * 2 + 24, cv = canvas(S, S), g = cv.getContext('2d'), img = g.createImageData(S, S), d = img.data;
      var water = sea === 3 ? ICE : WATER, dirt = sea === 3 ? DIRT_W : DIRT, lakeR = Cm.r * (0.16 + 0.26 * ratio), fullR = Cm.r * 0.42, nz = noise2(L.seed % 3001);
      for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) {
        var dx = x - S / 2, dy = y - S / 2, ang = Math.atan2(dy, dx), wob = 1 + 0.12 * Math.sin(ang * 3 + 0.7) + 0.06 * Math.sin(ang * 7), dd = Math.hypot(dx * 0.92, dy) / wob;
        var i = (y * S + x) * 4, c = null, a = 255, h = hash(x * 13 + y * 101) % 100;
        if (dd < lakeR) { c = dd < lakeR - 3 ? water[0] : water[1]; if (h < 6) c = water[3]; else if (h > 93) c = water[2]; }
        else if (dd < lakeR + 1.6) c = sea === 3 ? SAND_W : SAND;
        else if (dd < fullR + 1) { c = mix(dirt[2], dirt[0], nz(x / 5, y / 5, 2)); if (h < 10) c = dirt[2]; }
        if (c) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = a; }
      }
      g.putImageData(img, 0, 0);
      // cleared ground where trees were felled
      var ox = Cm.x - S / 2, oy = Cm.y - S / 2;
      L.forest.forEach(function (t, rank) {
        if (!(rank >= F.shown || F.cut[rank])) return;
        var cx = t.x - ox, cy = t.y - oy - 1, col = rgb(mix(dirt[0], dirt[2], (rank % 3) / 3), 0.85);
        g.fillStyle = col; g.fillRect(cx - 3, cy - 1, 7, 3); g.fillRect(cx - 2, cy - 2, 5, 5);
      });
      return cv;
    }

    // ---------------------------------------------------------------- towns: buildings by population, wealth and system
    var BUILD_MS = 3800, UPGRADE_MS = 1500;
    function townState(nid) { return R.towns[nid] || (R.towns[nid] = { lot: {}, field: {}, lotInit: false, tiers: {}, lastBuild: 0 }); }
    function lifeOf(n) {
      var cs = n.citizens || [], m = n.metrics || {}, pop = num(m.population, cs.length), emp = 0;
      for (var i = 0; i < cs.length; i++) if (cs[i].employed) emp++;
      return { pop: pop, homes: Math.ceil(pop / 3.4), fields: Math.round(emp / 4.2), emp: emp, welfare: num(m.welfare, 55) };
    }
    // households: citizens sorted by wealth, ~3.4 people each; household k lives on lot k (the richest nearest the plaza)
    function households(n, count) {
      var cs = (n.citizens || []).slice().sort(function (a, b) { return num(b.wealth, 0) - num(a.wealth, 0) || (a.id < b.id ? -1 : 1); }), out = [];
      if (!count) return out;
      var per = cs.length / count;
      for (var k = 0; k < count; k++) {
        var grp = cs.slice(Math.round(k * per), Math.round((k + 1) * per)), w = 0, cons = 0;
        grp.forEach(function (c) { w += num(c.wealth, 0); cons += Math.max(0.2, num(c.cons, 1)); });
        out.push({ ids: grp.map(function (c) { return c.id; }), wealth: grp.length ? w / grp.length : 0, days: grp.length ? Math.round(w / Math.max(0.2, cons) * 91) : 0 });
      }
      return out;
    }
    // household wealth -> hut, cottage, two-storey house, mansion. A free market lets the top build big and the
    // bottom stay in huts; a safety net keeps everyone in at least a cottage (houseKind below)
    function tierOf(w, sys) {
      if (sys === 'free_market') return w < 2.6 ? 0 : w < 8 ? 1 : w < 19 ? 2 : 3;
      return w < 2.2 ? 0 : w < 8 ? 1 : w < 30 ? 2 : 3;
    }
    function houseKind(sys, tier, k) {
      if (sys === 'central_planning') return tier >= 3 ? 'house2' : 'block';
      if (sys === 'cooperative') return ['cottage', 'cottage', 'house2', 'house2'][tier];
      if (sys === 'social_democracy') return ['cottage', 'cottage', 'house2', 'mansion'][tier];
      return ['hut', 'cottage', 'house2', 'mansion'][tier];
    }
    function updateTown(n, i, now, still) {
      var L = R.L, T = townState(n.id), life = lifeOf(n), lots = L.lots[n.id] || [], fields = L.fields[n.id] || [], first = !T.lotInit;
      var sys = shownSys(n);
      T.life = life; T.sys = sys;
      var want = Math.min(lots.length, life.homes);
      var hh = households(n, want);
      T.hh = hh;
      function step(st, wantIt, kind) {
        if (st.s === 'build' && now - st.t0 >= BUILD_MS) st.s = 'built';
        if (st.s === 'up' && now - st.t0 >= UPGRADE_MS) st.s = 'built';
        if (wantIt) {
          if (st.s === 'built' || st.s === 'build' || st.s === 'up') return;
          // a new world (round 0) builds its village in the first seconds; later loads start built
          if (first && R.intro && !still) { st.s = 'build'; st.t0 = now + R.intro.n++ * (kind === 'field' ? 90 : 260); return; }
          if (first || still) { st.s = 'built'; st.t0 = now - BUILD_MS; return; }
          if (now - (T.lastBuild || -1e9) < (kind === 'field' ? 500 : 900)) return;
          st.s = 'build'; st.t0 = now; T.lastBuild = now;
        } else if (st.s === 'built' || st.s === 'build' || st.s === 'up') { st.s = 'left'; st.t0 = now; }
        else if (st.s === 'left' && (still || now - st.t0 > 26000)) st.s = 'ruin';
      }
      lots.forEach(function (q, k) {
        var st = T.lot[k] || (T.lot[k] = { s: 'empty', t0: 0, kind: null });
        step(st, k < want, 'home');
        if (k < want) {
          var nk = houseKind(sys, tierOf(hh[k] ? hh[k].wealth : 2, sys), k);
          if (st.kind && st.kind !== nk && st.s === 'built' && !first && !still) { st.s = 'up'; st.t0 = now; st.from = st.kind; }
          st.kind = nk;
        }
        if (!st.kind) st.kind = houseKind(sys, 1, k);
      });
      var wf = Math.min(fields.length, life.fields);
      fields.forEach(function (q, k) { var st = T.field[k] || (T.field[k] = { s: 'empty', t0: 0 }); step(st, k < wf, 'field'); });
      T.lotInit = true;
      T.built = 0; for (var k2 in T.lot) if (T.lot[k2].s === 'built' || T.lot[k2].s === 'up') T.built++;
      T.fieldsOn = 0; for (var k3 in T.field) if (T.field[k3].s === 'built' || T.field[k3].s === 'build') T.fieldsOn++;
    }
    function roofOf(n, i, dead) { if (dead) return C('#7a7c84'); var c = C(natColor(n, i)); return softPal() ? mix(c, C('#8c7c68'), 0.2) : c; }
    // homes mix roof materials and shades, all tinted by the nation colour so a town still reads as one nation:
    // tiles in three shades, slate shingles, thatch
    var SLATE = C('#6a6466'), THATCH = C('#c9a25a');
    function homeRoof(roof, nid, k, kind) {
      if (kind === 'block' || kind === 'mansion' || kind === 'hut') return roof;
      var h = hash(nid + ':roof:' + k) % 10;
      if (h < 3) return roof;
      if (h < 5) return mul(roof, 0.86);
      if (h < 6) return mix(roof, C('#ffffff'), 0.16);
      if (h < 8) return mix(roof, SLATE, 0.5);
      return mix(THATCH, roof, 0.3);
    }
    function drawTown(push, g, n, i, now, still) {
      var L = R.L, P = L.towns[n.id], T = townState(n.id), dead = n.alive === false, roof = roofOf(n, i, dead), roof0 = roof, snow = seaNow() === 3, sf = n.safeguards || {};
      var sea = seaNow();
      // fields (flat: drawn under everything near them)
      (L.fields[n.id] || []).forEach(function (q, k) {
        var st = T.field[k];
        if (!st || st.s === 'empty' || (st.s === 'build' && now < st.t0)) return;
        var grow = [0.45, 0.85, 1, 1][sea], fr = st.s === 'build' ? clamp((now - st.t0) / BUILD_MS, 0.05, 1) : 1;
        push(q.y - 30, function () {
          var f = VA.field(sea, st.s === 'build' ? fr * grow : grow, q.v, 18, 12), a = st.s === 'left' || st.s === 'ruin' || dead ? 0.45 : 1;
          if (st.s === 'build') { g.save(); g.beginPath(); g.rect(q.x - 2, q.y - 2, 24 * fr, 18); g.clip(); cvs(g, f, q.x, q.y, a); g.restore(); }
          else cvs(g, f, q.x, q.y, a);
          if (st.s === 'built' && fenced(q)) fence(g, q.x - 2, q.y - 2, q.x + 19, q.y + 13, snow, 'top');
        });
        if (st.s !== 'built') return;
        if (fenced(q)) push(q.y + 13, function () { fence(g, q.x - 2, q.y - 2, q.x + 19, q.y + 13, snow, 'bottom', VA.fieldKind(q.v) === 'pasture'); });
        if (VA.fieldKind(q.v) === 'pasture' && !dead) herd(push, g, n.id, q, k, sea, now, still);
      });
      // houses
      (L.lots[n.id] || []).forEach(function (q, k) {
        var st = T.lot[k];
        if (!st || st.s === 'empty' || (st.s === 'build' && now < st.t0)) return;
        var kind = st.kind || 'cottage', x = q.x, y = q.y, roof = homeRoof(roof0, n.id, k, kind);
        if (dead && st.s !== 'empty') { push(y, function () { cvs(g, VA.building('ruin', { v: k, snow: snow }), x, y); }); return; }
        if (st.s === 'ruin') { push(y, function () { cvs(g, VA.building('ruin', { v: k, snow: snow }), x, y); }); return; }
        if (st.s === 'left') { push(y, function () { cvs(g, VA.building(kind, { roof: roof, snow: snow, grey: true, v: k }), x, y); }); return; }
        if (st.s === 'build' || st.s === 'up') {
          var dur = st.s === 'build' ? BUILD_MS : UPGRADE_MS, fr = clamp((now - st.t0) / dur, 0, 1), stage = st.s === 'build' ? clamp((fr - 0.12) / 0.8, 0.06, 1) : 0.45 + fr * 0.55;
          push(y, function () {
            var c = VA.building(kind, { roof: roof, snow: snow, v: k, stage: stage });
            g.fillStyle = 'rgba(120,90,60,0.55)'; g.fillRect(x - c.fw / 2 - 1, y - c.fd - 1, c.fw + 2, c.fd + 2);
            cvs(g, c, x, y);
            if (fr < 0.95) scaffold(g, x, y, c.fw, c.height - 6, fr);
          }, function () { puff(g, x - 4, y - 4, (now % 1100) / 1100, 'rgba(214,196,160,1)', 3, 'b' + n.id + k + ':' + Math.floor(now / 1100)); });
          if (!still) push(y + 1, function () { spr(g, animFrame('ch.w7.hit.right', now, k * 0.2), x - 9, y + 1); if (st.s === 'build' && fr < 0.7) spr(g, animFrame('ch.w3.lift.left', now, 0.4), x + 9, y + 1); });
          return;
        }
        push(y, function () {
          var c = VA.building(kind, { roof: roof, snow: snow, v: k });
          cvs(g, c, x, y);
          if (kind === 'mansion') { g.fillStyle = snow ? '#d4dee8' : '#3f7a36'; g.fillRect(x - 12, y + 1, 3, 2); g.fillRect(x + 10, y + 1, 3, 2); }
        }, c0chimney(kind) && !still ? function () {
          var c = VA.building(kind, { roof: roof, snow: snow, v: k });
          if (!c.chimney) return;
          var cx = x - c.ax + c.chimney[0], cy = y - c.ay + c.chimney[1], ph = (hash(n.id + k) % 1000);
          for (var j = 0; j < 3; j++) { var tt = ((now + ph + j * 800) % 2400) / 2400; g.globalAlpha = 0.55 * (1 - tt); g.fillStyle = snow ? '#eef2f8' : '#e4e4ea'; g.fillRect(Math.round(cx + Math.sin(tt * 5 + j) * 1.5 + tt * 3), Math.round(cy - 2 - tt * 12), tt > 0.4 ? 2 : 1, tt > 0.4 ? 2 : 1); }
          g.globalAlpha = 1;
        } : null);
      });
      // hens scratching in some front yards
      if (sea !== 3 && !dead) (L.lots[n.id] || []).forEach(function (q, k) {
        var st = T.lot[k]; if (!st || st.s !== 'built' || hash(n.id + ':hen:' + k) % 4) return;
        for (var j = 0; j < 2; j++) (function (j) {
          var ph = (hash(n.id + k + 'h' + j) % 628) / 100, t = still ? 0 : now / 1000, hx = q.x - 9 + j * 5 + Math.round(Math.sin(t * 0.5 + ph) * 3), hy = q.y + 4 + j;
          push(hy, function () { animal(g, 'hen', hx, hy, Math.cos(t * 0.5 + ph) >= 0 ? 1 : -1, Math.sin(t * 2.2 + ph) > 0.3, j === 1 && hash(n.id + k) % 2); });
        })(j);
      });
      // lamp posts at the plaza edges
      [[-37, -2], [37, -2], [-24, 16], [24, 16]].forEach(function (o) { var lx = P.x + PLACES.plaza[0] + o[0], ly = P.y + PLACES.plaza[1] + o[1]; push(ly, function () { lamp(g, lx, ly, snow); }); });
      // the core: hall, court, press, extras, stalls
      var core = [['hall', PLACES.hall]];
      var courtOn = (R.scenes && R.scenes.keep(n.id, 'court')) || (sf.constitution && !(R.scenes && R.scenes.razed(n.id, 'court')));
      var pressOn = (R.scenes && R.scenes.keep(n.id, 'press')) || (sf.freePress && !(R.scenes && R.scenes.razed(n.id, 'press')));
      if (courtOn) { core.push(['court', PLACES.court]); T.hadcourt = true; } else if (T.hadcourt || (R.scenes && R.scenes.razed(n.id, 'court'))) core.push(['ruin', PLACES.court]);
      if (pressOn) { core.push(['press', PLACES.press]); T.hadpress = true; } else if (T.hadpress || (R.scenes && R.scenes.razed(n.id, 'press'))) core.push(['ruin', PLACES.press]);
      core.forEach(function (b) {
        var x = P.x + b[1][0], y = P.y + b[1][1];
        push(y, function () {
          var c = VA.building(b[0], { roof: roof, snow: snow, grey: dead && b[0] !== 'ruin', v: 2 });
          cvs(g, c, x, y);
          if (b[0] === 'court' && !dead) scales(g, x, y - 13);
          if (b[0] === 'press' && !dead) dish(g, x + 4, y - 14, now, still);
          if (b[0] === 'hall') banners(g, x, y - 10, roof);
        });
      });
      // market stalls and the well by the plaza, by system
      var sys = shownSys(n);
      var stalls = sys === 'free_market' ? [[22, 66], [34, 70], [78, 72], [90, 67]] : sys === 'central_planning' ? [] : sys === 'cooperative' ? [[26, 67]] : [[24, 67], [88, 68]];
      stalls.forEach(function (sp, k) { var x = P.x + sp[0], y = P.y + sp[1]; push(y, function () { cvs(g, VA.building('stall', { roof: k % 2 && sys === 'free_market' ? C(['#e0a030', '#3aa0c8', '#c84a8a'][k % 3]) : roof, snow: snow, v: k }), x, y); }); });
      push(P.y + 60, function () { spr(g, 'prop.well', P.x + 33, P.y + 60); });
      if (sys === 'central_planning') push(P.y + 70, function () { spr(g, 'prop.crates', P.x + 88, P.y + 70); spr(g, 'prop.crates', P.x + 24, P.y + 70); });
      // extras: windmill + work buildings (by system), fed by jobs
      (L.extras[n.id] || []).forEach(function (q, k) {
        var kind = q.kind === 'mill' ? 'windmill' : workKind(sys, q.kind);
        if (!kind) return;
        var need = q.kind === 'mill' ? 8 : q.kind === 'work' ? 14 : 30;
        if (T.life && T.life.emp < need) return;
        push(q.y, function () {
          var c = VA.building(kind, { roof: roof, snow: snow, grey: dead, v: k });
          cvs(g, c, q.x, q.y);
          if (kind === 'windmill') sails(g, q.x, q.y - 20, dead || still ? 0 : now / 900);
        }, kind === 'factory' && !still && !dead ? function () {
          for (var j = 0; j < 3; j++) puff(g, q.x + 6, q.y - 26, ((now + j * 600) % 1800) / 1800, 'rgba(110,110,118,1)', 2, 'fc' + k + j + Math.floor((now + j * 600) / 1800));
        } : null);
      });
      // the flag on its pole
      push(P.y + PLACES.flag[1], function () { flag(g, P.x + PLACES.flag[0], P.y + PLACES.flag[1], n, i, now, still, dead); });
      if (dead) {
        [[56, 30], [20, 44], [94, 44], [40, 66], [74, 66]].forEach(function (p, k) { push(P.y + p[1] + 1, function () { spr(g, animFrame('fx.flame', now, k * 0.37), P.x + p[0], P.y + p[1]); }); });
      }
    }
    function c0chimney(kind) { return kind === 'cottage' || kind === 'house2' || kind === 'mansion'; }
    // a small boat: wooden hull, a sail in the owner's colour, a wake; passengers or crates aboard
    function boatAt(g, x, y, dir, sail, now, people, crates) {
      x = Math.round(x); y = Math.round(y);
      var bob = Math.floor(now / 300) % 2, w = sea0() === 3;
      function P(dx, dy, ww, hh, c) { g.fillStyle = c; g.fillRect(dir > 0 ? x + dx : x - dx - ww + 1, y + dy, ww, hh); }
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(dir > 0 ? x - 12 : x + 8, y, 5, 1); g.fillRect(dir > 0 ? x - 9 : x + 6, y + 1, 3, 1);
      P(-7, -3 + bob, 15, 1, '#3a2614'); P(-6, -2 + bob, 13, 2, '#8a5a34'); P(-5, 0 + bob, 11, 1, '#5e3c24'); P(7, -4 + bob, 2, 2, '#8a5a34');
      if (crates) { P(-4, -5 + bob, 3, 2, '#c99a5a'); P(-1, -5 + bob, 3, 2, '#a8783e'); }
      if (people) { P(-3, -6 + bob, 2, 3, '#4f7fbf'); P(-3, -7 + bob, 2, 1, '#f2c9a0'); P(2, -6 + bob, 2, 3, '#b0583e'); P(2, -7 + bob, 2, 1, '#e0aa7c'); }
      P(0, -14 + bob, 1, 11, '#4a3220');
      g.fillStyle = sail; g.fillRect(dir > 0 ? x + 1 : x - 6, y - 13 + bob, 6, 7); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(dir > 0 ? x + 1 : x - 6, y - 7 + bob, 6, 1);
      if (w) { g.fillStyle = '#f4f7fb'; g.fillRect(dir > 0 ? x + 1 : x - 6, y - 14 + bob, 6, 1); }
    }
    function sea0() { return seaNow(); }
    // ---- farm charm: fences, animals, hay, lamps (art px, drawn straight into the frame)
    function fenced(q) { return VA.fieldKind(q.v) === 'pasture' || q.v % 2 === 0; }
    function fence(g, x0, y0, x1, y1, snow, part, gate) {
      var post = '#5a4230', rail = snow ? '#8a6a48' : '#a47c4c', cap = snow ? '#f4f7fb' : '#c8a070';
      g.fillStyle = rail;
      if (part === 'top') {
        g.fillRect(x0, y0, x1 - x0 + 1, 1); g.fillRect(x0, y0, 1, y1 - y0); g.fillRect(x1, y0, 1, y1 - y0);
        g.fillStyle = post;
        for (var x = x0; x <= x1; x += 4) g.fillRect(x, y0 - 1, 1, 3);
        for (var y = y0 + 3; y < y1; y += 3) { g.fillRect(x0, y - 1, 1, 2); g.fillRect(x1, y - 1, 1, 2); }
        g.fillStyle = cap; for (var x2 = x0; x2 <= x1; x2 += 4) g.fillRect(x2, y0 - 2, 1, 1);
        return;
      }
      var gx0 = gate ? x0 + 8 : 1e9, gx1 = gate ? x0 + 12 : -1e9;
      for (var xb = x0; xb <= x1; xb++) if (xb < gx0 || xb > gx1) g.fillRect(xb, y1 - 1, 1, 1);
      g.fillStyle = post;
      for (var xp = x0; xp <= x1; xp += 4) if (xp < gx0 || xp > gx1) g.fillRect(xp, y1 - 2, 1, 3);
      if (gate) { g.fillRect(gx0 - 1, y1 - 3, 1, 4); g.fillRect(gx1 + 1, y1 - 3, 1, 4); }
      g.fillStyle = cap; for (var xc = x0; xc <= x1; xc += 4) if (xc < gx0 || xc > gx1) g.fillRect(xc, y1 - 3, 1, 1);
    }
    // two or three cows or sheep wander a pasture and graze; in winter they are in the barn and hay bales sit under snow
    function herd(push, g, nid, q, k, sea, now, still) {
      if (sea === 3) { [[5, 6], [12, 4]].forEach(function (o) { push(q.y + o[1], function () { bale(g, q.x + o[0], q.y + o[1], true); }); }); return; }
      if (sea === 2) push(q.y + 9, function () { bale(g, q.x + 14, q.y + 9, false); });
      var kind = hash(nid + ':herd:' + k) % 3 === 0 ? 'sheep' : 'cow', N = kind === 'sheep' ? 3 : 2;
      for (var j = 0; j < N; j++) (function (j) {
        var h = hash(nid + ':a:' + k + ':' + j), ph = (h % 628) / 100, t = still ? 0 : now / 1000;
        var hx = q.x + 4 + (h % 9) + j * 3, hy = q.y + 4 + ((h >> 4) % 6);
        var ax = clamp(Math.round(hx + Math.sin(t * 0.22 + ph) * 3), q.x + 5, q.x + 13), ay = clamp(Math.round(hy + Math.sin(t * 0.15 + ph * 1.3) * 2), q.y + 4, q.y + 10);
        var dir = Math.cos(t * 0.22 + ph) >= 0 ? 1 : -1, graze = Math.sin(t * 0.5 + ph) > -0.2;
        push(ay, function () { animal(g, kind, ax, ay, dir, graze, (h >> 8) % 3 === 0); });
      })(j);
    }
    function animal(g, kind, x, y, dir, down, alt) {
      function P(dx, dy, w, h, c) { g.fillStyle = c; g.fillRect(dir > 0 ? x + dx : x - dx - w + 1, y + dy, w, h); }
      if (kind === 'cow') {
        var o = '#3a2e2a', body = alt ? '#a8703e' : '#f2ece0', spot = alt ? '#f2ece0' : '#3e322e';
        g.fillStyle = 'rgba(30,34,20,0.22)'; g.fillRect(x - 5, y - 1, 11, 2);
        P(-4, -2, 1, 2, o); P(-2, -2, 1, 2, o); P(2, -2, 1, 2, o); P(4, -2, 1, 2, o);
        P(-5, -6, 10, 4, o); P(-4, -5, 8, 2, body); P(-3, -5, 2, 1, spot); P(1, -4, 2, 1, spot);
        P(-6, -5, 1, 3, o);
        if (down) { P(4, -4, 3, 3, o); P(5, -3, 2, 1, body); P(6, -2, 1, 1, '#d89a8a'); }
        else { P(4, -8, 3, 3, o); P(5, -7, 2, 1, body); P(6, -6, 1, 1, '#d89a8a'); P(4, -9, 1, 1, '#e8e0c8'); }
      } else if (kind === 'sheep') {
        var d = '#2e2a2a';
        g.fillStyle = 'rgba(30,34,20,0.2)'; g.fillRect(x - 4, y - 1, 8, 2);
        P(-3, -2, 1, 2, d); P(2, -2, 1, 2, d);
        P(-4, -5, 8, 3, '#eeeae0'); P(-3, -6, 2, 1, '#f8f6f0'); P(0, -6, 3, 1, '#f8f6f0'); P(-4, -3, 8, 1, '#c8c2b4');
        if (down) P(4, -4, 2, 2, d); else { P(4, -6, 2, 2, d); P(3, -6, 1, 1, d); }
      } else {
        var bc = alt ? '#b07440' : '#f6f2ea';
        g.fillStyle = 'rgba(30,34,20,0.2)'; g.fillRect(x - 1, y, 3, 1);
        P(0, -1, 1, 1, '#d89a3a'); P(-1, -3, 3, 2, bc); P(-2, -4, 1, 1, bc);
        if (down) { P(2, -3, 2, 2, bc); P(4, -2, 1, 1, '#e8a83a'); P(2, -4, 1, 1, '#d83a3a'); }
        else { P(1, -5, 2, 2, bc); P(1, -6, 1, 1, '#d83a3a'); P(3, -4, 1, 1, '#e8a83a'); }
      }
    }
    function bale(g, x, y, snow) {
      g.fillStyle = 'rgba(30,34,20,0.2)'; g.fillRect(x - 1, y, 6, 1);
      g.fillStyle = '#d8b860'; g.fillRect(x, y - 4, 5, 4); g.fillStyle = '#a88a40'; g.fillRect(x, y - 1, 5, 1); g.fillRect(x + 4, y - 3, 1, 2);
      g.fillStyle = '#ecd48a'; g.fillRect(x + 1, y - 4, 2, 1);
      if (snow) { g.fillStyle = '#f4f7fb'; g.fillRect(x, y - 5, 5, 2); }
    }
    function lamp(g, x, y, snow) {
      g.fillStyle = 'rgba(30,34,20,0.22)'; g.fillRect(x - 1, y, 4, 1);
      g.fillStyle = '#2e2a2e'; g.fillRect(x, y - 10, 1, 10); g.fillRect(x - 1, y - 1, 3, 1); g.fillRect(x - 1, y - 12, 3, 2);
      g.fillStyle = '#ffd97a'; g.fillRect(x, y - 11, 1, 1);
      g.fillStyle = 'rgba(255,217,122,0.25)'; g.fillRect(x - 2, y - 13, 5, 4);
      if (snow) { g.fillStyle = '#f4f7fb'; g.fillRect(x - 1, y - 13, 3, 1); }
    }
    function workKind(sys, slot) {
      switch (sys) {
        case 'free_market': return slot === 'work' ? 'factory' : 'workshop';
        case 'social_democracy': return slot === 'work' ? 'workshop' : 'factory';
        case 'market_socialism': return slot === 'work' ? 'factory' : 'depot';
        case 'central_planning': return slot === 'work' ? 'depot' : 'factory';
        case 'cooperative': return slot === 'work' ? 'workshop' : 'workshop';
      }
      return 'workshop';
    }
    function scaffold(g, x, y, w, h, fr) {
      var x0 = Math.round(x - w / 2) - 1, x1 = Math.round(x + w / 2) + 1, top = Math.round(y - Math.max(4, h * clamp(fr * 1.1, 0.2, 1)));
      g.fillStyle = '#6b4a2a'; g.fillRect(x0, top, 1, y - top); g.fillRect(x1, top, 1, y - top);
      g.fillStyle = '#c89a5c'; for (var yy = y - 4; yy > top; yy -= 5) g.fillRect(x0, yy, x1 - x0 + 1, 1);
      g.fillStyle = '#e8c27a'; g.fillRect(x0, top, x1 - x0 + 1, 1);
    }
    function scales(g, x, y) { g.fillStyle = '#f2c94c'; g.fillRect(x, y, 1, 4); g.fillRect(x - 3, y + 1, 7, 1); g.fillRect(x - 3, y + 2, 1, 1); g.fillRect(x + 3, y + 2, 1, 1); g.fillRect(x - 4, y + 3, 3, 1); g.fillRect(x + 2, y + 3, 3, 1); }
    function dish(g, x, y, now, still) { g.fillStyle = '#3a3f4a'; g.fillRect(x, y + 3, 1, 3); g.fillStyle = '#e6e9ee'; g.fillRect(x - 2, y, 5, 1); g.fillRect(x - 1, y + 1, 3, 1); g.fillRect(x, y + 2, 1, 1); if (still || Math.floor(now / 500) % 2) { g.fillStyle = '#ff5a4a'; g.fillRect(x, y - 1, 1, 1); } }
    function banners(g, x, y, roof) { var c = VA.hex(roof), d = VA.hex(mul(roof, 0.6)); [x - 9, x + 7].forEach(function (bx) { g.fillStyle = d; g.fillRect(bx, y, 3, 6); g.fillStyle = c; g.fillRect(bx, y, 2, 5); }); }
    function sails(g, x, y, t) {
      // four sails turning slowly
      for (var k = 0; k < 4; k++) {
        var a = t + k * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
        for (var r = 1; r <= 10; r++) {
          var px = Math.round(x + ca * r), py = Math.round(y + sa * r * 0.9);
          g.fillStyle = '#5a3c24'; g.fillRect(px, py, 1, 1);
          if (r > 3) { g.fillStyle = r % 2 ? '#efe6d2' : '#d8ccb2'; g.fillRect(Math.round(px - sa * 2), Math.round(py + ca * 2 * 0.9), 1, 1); g.fillRect(Math.round(px - sa), Math.round(py + ca * 0.9), 1, 1); }
        }
      }
      g.fillStyle = '#3a2614'; g.fillRect(x - 1, y - 1, 2, 2);
    }
    // the town flag: a pole and the cloth in the nation colour with the emblem at half size, rippling
    var EMB_SMALL = {};
    function smallEmblem(emb) {
      if (EMB_SMALL[emb]) return EMB_SMALL[emb];
      var E = (PM.EMBLEMS || {})[emb];
      if (!E) return (EMB_SMALL[emb] = { w: 0, h: 0, px: [] });
      var w = Math.ceil(E.w / 2), h = Math.ceil(E.h / 2), px = [];
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var cnt = {}, bestC = null, bn = 0;
        for (var dy = 0; dy < 2; dy++) for (var dx = 0; dx < 2; dx++) { var r = E.rows[y * 2 + dy], ch = r ? r.charAt(x * 2 + dx) : '.'; if (ch && ch !== '.') { cnt[ch] = (cnt[ch] || 0) + 1; if (cnt[ch] > bn) { bn = cnt[ch]; bestC = ch; } } }
        if (bn >= 2 || (bn === 1 && (x + y) % 2 === 0)) px.push([x, y, E.pal[bestC] || '#fff']);
      }
      return (EMB_SMALL[emb] = { w: w, h: h, px: px });
    }
    function flag(g, x, y, n, i, now, still, dead) {
      var H = 26, top = y - H, col = natColor(n, i), dk = VA.hex(mul(C(col), 0.62));
      g.fillStyle = '#2f3440'; g.fillRect(x, top, 1, H); g.fillStyle = '#9aa2b0'; g.fillRect(x + 1, top + 1, 1, H - 2);
      g.fillStyle = '#f0c95a'; g.fillRect(x, top - 1, 2, 1);
      g.fillStyle = '#3a3a40'; g.fillRect(x - 2, y - 1, 6, 2);
      if (dead) { g.fillStyle = '#55575e'; g.fillRect(x + 2, y - 10, 4, 8); return; }
      var e = smallEmblem(emblemOf(n)), cw = Math.max(11, e.w + 5), ch = Math.max(8, e.h + 3), t = still ? 0 : now / 1000;
      var ex0 = Math.floor((cw - e.w) / 2), ey0 = Math.floor((ch - e.h) / 2);
      var offs = [];
      for (var c = 0; c < cw; c++) {
        var off = Math.round(Math.sin(t * 4.2 - c * 0.5) * (c / cw) * 1.4);
        offs.push(off);
        g.fillStyle = '#141821'; g.fillRect(x + 2 + c, top + off - 1, 1, ch + 2);
        g.fillStyle = dk; g.fillRect(x + 2 + c, top + off, 1, ch);
        g.fillStyle = col; g.fillRect(x + 2 + c, top + off, 1, ch - 1);
      }
      g.fillStyle = '#141821'; g.fillRect(x + 2 + cw, top + offs[cw - 1] - 1, 1, ch + 2);
      e.px.forEach(function (p) { g.fillStyle = p[2]; g.fillRect(x + 2 + ex0 + p[0], top + offs[ex0 + p[0]] + ey0 + p[1], 1, 1); });
    }

    // ---------------------------------------------------------------- the commons: woodcutters, logs, saplings
    var CHOP_MS = 2400, LIFT_MS = 800, CUTTER_SPEED = 22;
    function forestStep(L, ratio, ns, now, still) {
      var F = R.forest, N = L.forest.length, target = Math.round(ratio * N);
      if (!F || F.N !== N || F.L !== L || still) { R.forest = F = { N: N, L: L, shown: target, cut: {}, jobs: [], logs: [], grow: null, last: 0, rev: 0 }; return F; }
      var busy = {}; F.jobs.forEach(function (j) { busy[j.rank] = 1; });
      function standingNow() { var c = 0; for (var r0 = 0; r0 < F.shown; r0++) if (!F.cut[r0] && !busy[r0]) c++; return c; }
      var standing = standingNow();
      if (standing - target > 8) { var drop = standing - target - 5; for (var r = F.shown - 1; r >= 0 && drop > 0; r--) if (!busy[r] && !F.cut[r]) { F.cut[r] = 1; drop--; F.rev++; } }
      standing = standingNow();
      var towns = ns.filter(function (n) { return n.alive !== false && L.towns[n.id]; });
      if (standing > target && F.jobs.length < 4 && now - F.last > 550 && towns.length) {
        var rank = -1;
        for (var r2 = F.shown - 1; r2 >= 0; r2--) if (!busy[r2] && !F.cut[r2]) { rank = r2; break; }
        if (rank >= 0) {
          var tree = L.forest[rank], who = towns[hash('cut:' + rank) % towns.length];
          var road = routeBetween(L, who.id, '__commons') || [L.gateW[who.id], L.commons.door];
          var path = road.slice(); path.push({ x: tree.x - 5, y: tree.y + 1 });
          F.jobs.push({ rank: rank, tree: tree, nid: who.id, path: path, len: polyLen(path), t0: now });
          F.last = now;
        }
      }
      if (target > F.shown && !F.jobs.length) {
        if (!F.grow) F.grow = { rank: F.shown, t0: now };
        else if (now - F.grow.t0 > clamp(4200 / Math.ceil((target - F.shown) / 6), 500, 4200)) { F.shown++; F.grow = null; F.rev++; }
      } else if (F.grow && target <= F.shown) F.grow = null;
      F.jobs = F.jobs.filter(function (j) {
        var walk = j.len / CUTTER_SPEED * 1000, t = now - j.t0;
        if (t > walk + CHOP_MS && !j.felled) { j.felled = true; F.cut[j.rank] = 1; F.rev++; F.logs.push({ x: j.tree.x + 3, y: j.tree.y + 2, t0: now }); if (F.logs.length > 10) F.logs.shift(); }
        return t < walk * 2 + CHOP_MS + LIFT_MS;
      });
      while (F.shown > 0 && F.cut[F.shown - 1] && !F.jobs.some(function (j) { return j.rank === F.shown - 1; })) { delete F.cut[F.shown - 1]; F.shown--; F.rev++; }
      F.logs = F.logs.filter(function (l) { return now - l.t0 < 40000; });
      return F;
    }
    function drawForest(push, g, L, F, now, still) {
      var sea = seaNow(), chopping = {};
      F.jobs.forEach(function (j) { var walk = j.len / CUTTER_SPEED * 1000, t = now - j.t0; if (t > walk && t < walk + CHOP_MS) chopping[j.rank] = t - walk; });
      L.forest.forEach(function (t, rank) {
        var standing = rank < F.shown && !F.cut[rank];
        if (F.grow && F.grow.rank === rank) {
          var gp = clamp((now - F.grow.t0) / 1200, 0, 1);
          push(t.y, function () { cvs(g, VA.tree('stump', 0, sea), t.x, t.y); cvs(g, VA.tree(gp < 0.5 ? 'sapling' : t.kind, gp < 0.5 ? 0 : 0, sea), t.x, t.y - 1); });
          return;
        }
        if (!standing) { if (rank % 3 === 0) push(t.y, function () { cvs(g, VA.tree('stump', 0, sea), t.x, t.y); }); return; }
        var ch = chopping[rank], shake = ch != null && !still ? ((Math.floor(ch / 150) % 2) ? 1 : -1) * (ch > CHOP_MS - 500 ? 1 : 0) : 0;
        push(t.y, function () { cvs(g, VA.tree(t.kind, t.v, sea), t.x + shake, t.y); });
      });
      F.logs.forEach(function (l) { push(l.y, function () { cvs(g, VA.tree('log', 0, sea), l.x, l.y); }); });
      if (still) return;
      F.jobs.forEach(function (j) {
        var walk = j.len / CUTTER_SPEED * 1000, t = now - j.t0, pos, anim, dir, carry = false;
        if (t < walk) { pos = polyPt(j.path, t / 1000 * CUTTER_SPEED); anim = 'walk'; }
        else if (t < walk + CHOP_MS) { pos = j.path[j.path.length - 1]; anim = 'hit'; dir = 'right'; }
        else if (t < walk + CHOP_MS + LIFT_MS) { pos = j.path[j.path.length - 1]; anim = 'pickup'; dir = 'down'; }
        else { pos = polyPt(j.path, j.len - (t - walk - CHOP_MS - LIFT_MS) / 1000 * CUTTER_SPEED); pos.dx = -pos.dx; pos.dy = -pos.dy; anim = 'walk'; carry = true; }
        if (!dir) dir = Math.abs(pos.dx) > Math.abs(pos.dy) ? (pos.dx > 0 ? 'right' : 'left') : (pos.dy > 0 ? 'down' : 'up');
        var nm = 'ch.cut.' + anim + '.' + dir;
        if (L.coast && L.riverD(pos.x, pos.y) < -3) { push(pos.y, function () { boatAt(g, pos.x, pos.y, pos.dx < 0 ? -1 : 1, '#e8dcc0', now, false, carry); }); return; }
        push(pos.y, function () {
          spr(g, animFrame(nm, anim === 'pickup' ? (t - walk - CHOP_MS) * 3.4 : now, (j.rank % 7) / 7), pos.x, pos.y);
          if (carry) { var lx = Math.round(pos.x) - 3, ly = Math.round(pos.y) - 11; g.fillStyle = '#4a2c18'; g.fillRect(lx, ly, 7, 2); g.fillStyle = '#a8784a'; g.fillRect(lx, ly, 7, 1); g.fillStyle = '#e0c08a'; g.fillRect(lx + 6, ly, 1, 2); }
        }, anim === 'hit' ? function () {
          var sw = (t - walk) % 500 / 500; g.fillStyle = '#e0c08a';
          for (var c = 0; c < 3; c++) { var hx = hash(j.rank + ':' + c + ':' + Math.floor((t - walk) / 500)); g.fillRect(Math.round(j.tree.x - 1 + (hx % 5) - 2 + sw * ((hx >> 3) % 2 ? 4 : -4)), Math.round(j.tree.y - 3 - sw * 5 + ((hx >> 5) % 3)), 1, 1); }
        } : null);
      });
    }

    // ---------------------------------------------------------------- citizens
    function sampled(c) { return c.isFollower || R.sampleN <= 1 || hash('s:' + c.id) % R.sampleN === 0; }
    function jobOf(c) { var h = hash('job:' + c.id) % 100; return h < 46 ? 'farm' : h < 76 ? 'work' : 'town'; }
    function lookOf(c) {
      if (c.cls === 'elite') return CLASS_POOL.elite[hash('look:' + c.id) % 2];
      if (c.cls === 'owner') return CLASS_POOL.owner[hash('look:' + c.id) % 3];
      if (jobOf(c) === 'farm' && hash('hat:' + c.id) % 3) return 'far';
      return CLASS_POOL.worker[hash('look:' + c.id) % CLASS_POOL.worker.length];
    }
    function roleOf(c, n) {
      if (n && n.alive === false) return 'gone';
      if (c.protesting) return 'protest';
      if (c.cls === 'elite') return 'elite';
      if (c.cls === 'owner') return 'owner';
      if (c.employed) return jobOf(c);
      return 'idle';
    }
    function homeLot(ag) {
      var L = R.L, T = R.towns[ag.nid], lots = L.lots[ag.nid] || [];
      if (T && T.hh) for (var k = 0; k < T.hh.length; k++) if (T.hh[k].ids.indexOf(ag.cid) >= 0 && lots[k]) return lots[k];
      return lots[hash('home:' + ag.cid) % Math.max(1, Math.min(lots.length, 8))] || null;
    }
    function rndIn(cx, cy, rx, ry, rnd) { var a = rnd() * 6.283, r = Math.sqrt(rnd()); return { x: cx + Math.cos(a) * rx * r, y: cy + Math.sin(a) * ry * r }; }
    function workSpot(ag, rnd) {
      var L = R.L, P = L.towns[ag.nid], T = R.towns[ag.nid];
      if (ag.role === 'farm') {
        var fl = (L.fields[ag.nid] || []).filter(function (q, k) { return T && T.field[k] && T.field[k].s === 'built'; });
        if (fl.length) { var f = fl[hash('field:' + ag.cid) % fl.length]; return { x: f.x + 3 + rnd() * 14, y: f.y + 4 + Math.floor(rnd() * 4) * 2, act: 'farm' }; }
      }
      if (ag.role === 'work') {
        var ex = (L.extras[ag.nid] || []).filter(function (q) { return q.kind !== 'mill'; });
        if (ex.length && T && T.life && T.life.emp >= 14) { var e = ex[hash('wk:' + ag.cid) % ex.length]; return { x: e.x + (rnd() - 0.5) * 6, y: e.y + 2, act: 'inside' }; }
        var stallsX = [28, 84]; return { x: P.x + stallsX[hash('st:' + ag.cid) % 2] + (rnd() - 0.5) * 8, y: P.y + 74, act: 'stand' };
      }
      if (ag.role === 'protest') return { x: P.x + 56 + (rnd() - 0.5) * 34, y: P.y + 41 + rnd() * 9, act: 'protest' };
      // most people hang about between the houses; some in the plaza
      var lots = (L.lots[ag.nid] || []).filter(function (q, k) { return T && T.lot[k] && T.lot[k].s === 'built'; });
      if (lots.length && rnd() < 0.65) { var q0 = lots[Math.floor(rnd() * lots.length)]; return { x: q0.x + (rnd() < 0.5 ? -1 : 1) * (8 + rnd() * 4), y: q0.y + 2 + rnd() * 3, act: 'stand' }; }
      return { x: P.x + PCX + (rnd() - 0.5) * 50, y: P.y + PCY - 2 + (rnd() - 0.5) * 22, act: ag.role === 'idle' && rnd() < 0.3 ? 'sit' : 'stand' };
    }
    function plan(ag) {
      var L = R.L, rnd = ag.rnd, home = homeLot(ag), P = L.towns[ag.nid];
      ag.act = null; ag.inside = false;
      var atHome = ag.lastHome, target;
      if (ag.role === 'protest') { target = workSpot(ag, rnd); ag.dwell = 1.5 + rnd() * 3; }
      else if (ag.role === 'elite' || ag.role === 'owner') {
        if (!atHome && home && rnd() < 0.6) { target = { x: home.x + (rnd() - 0.5) * 6, y: home.y + 3, act: 'stand' }; ag.lastHome = true; }
        else { target = workSpot(ag, rnd); ag.lastHome = false; }
        ag.dwell = 3 + rnd() * 6;
      } else if (ag.role === 'farm' || ag.role === 'work') {
        if (!atHome && home) { target = { x: home.x, y: home.y + 2, act: 'home' }; ag.lastHome = true; ag.dwell = 3 + rnd() * 5; ag.carry = ag.role === 'farm' && rnd() < 0.6 ? 'sack' : null; }
        else { target = workSpot(ag, rnd); ag.lastHome = false; ag.dwell = 8 + rnd() * 10; ag.carry = null; }
      } else {
        if (!atHome && home && rnd() < 0.4) { target = { x: home.x, y: home.y + 2, act: 'home' }; ag.lastHome = true; }
        else { target = workSpot(ag, rnd); ag.lastHome = false; }
        ag.dwell = 3 + rnd() * 6;
      }
      if (!target) target = { x: P.x + PCX, y: P.y + PCY };
      ag.path = [target]; ag.goal = target;
    }
    function ensureAgent(c, n) {
      var ag = R.agents[c.id];
      if (!ag) ag = R.agents[c.id] = { cid: c.id, nid: n.id, x: 0, y: 0, path: [], wait: 0, dir: 'down', moving: false, inside: false, rnd: mulberry(hash('ag:' + c.id)), role: '', key: lookOf(c), placed: false };
      return ag;
    }
    function place(ag) {
      var L = R.L, P = L.towns[ag.nid], rnd = mulberry(hash('rest:' + ag.cid));
      var home = homeLot(ag), sp = ag.role === 'protest' || !home || rnd() < 0.5 ? workSpot(ag, rnd) : { x: home.x + (rnd() - 0.5) * 8, y: home.y + 3 };
      ag.x = sp.x; ag.y = sp.y; ag.path = []; ag.placed = true; ag.wait = rnd() * 3; ag.act = sp.act;
      if (P && ag.x === 0) { ag.x = P.cx; ag.y = P.cy; }
    }
    function face(ag, dx, dy) { ag.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); }
    function stepAgent(ag, dt, c) {
      if (ag.wait > 0) { ag.wait -= dt; ag.moving = false; if (ag.wait > 0) return; ag.inside = false; }
      if (!ag.path.length) { plan(ag); }
      var p = ag.path[0], dx = p.x - ag.x, dy = p.y - ag.y, d = Math.hypot(dx, dy), sp = (c && num(c.mood, 0.6) < 0.3) ? 7 : 10;
      if (ag.role === 'protest') sp = 13;
      if (ag.carry) sp *= 0.8;
      if (d <= sp * dt) {
        ag.x = p.x; ag.y = p.y; ag.path.shift();
        if (!ag.path.length) {
          ag.moving = false; ag.wait = ag.dwell || 2; ag.act = p.act;
          if (p.act === 'home' || p.act === 'inside') { ag.inside = !ag.follower; ag.carry = null; }
          ag.dir = ag.role === 'protest' ? 'up' : p.act === 'farm' ? (ag.rnd() < 0.5 ? 'right' : 'left') : 'down';
        }
        return;
      }
      ag.moving = true; ag.act = null;
      ag.x += dx / d * sp * dt; ag.y += dy / d * sp * dt;
      face(ag, dx, dy);
      wearAt(ag.x, ag.y, dt);
    }
    // ---- worn paths: grass wears to dirt where people keep walking (2 px cells), and slowly grows back
    var WEAR_CELL = 2;
    function wearGrid() {
      var L = R.L; if (!L) return null;
      if (!R.wear || R.wear.L !== L) { var gw = Math.ceil(L.w / WEAR_CELL), gh = Math.ceil(L.h / WEAR_CELL); R.wear = { L: L, w: gw, h: gh, a: new Float32Array(gw * gh), cv: null, t: 0, dirty: true }; }
      return R.wear;
    }
    function wearAt(x, y, dt) {
      var Wg = wearGrid(); if (!Wg) return;
      var cx = (x / WEAR_CELL) | 0, cy = ((y + 1) / WEAR_CELL) | 0;
      if (cx < 0 || cy < 0 || cx >= Wg.w || cy >= Wg.h) return;
      var i = cy * Wg.w + cx; Wg.a[i] = Math.min(60, Wg.a[i] + dt * R.sampleN); Wg.dirty = true;
    }
    function wearCanvas(now, sea) {
      var Wg = wearGrid(); if (!Wg) return null;
      if (Wg.cv && (!Wg.dirty || now - Wg.t < 1500) && Wg.sea === sea) return Wg.cv;
      var L = Wg.L, cv = Wg.cv || canvas(L.w, L.h), g = cv.getContext('2d'), img = g.createImageData(L.w, L.h), d = img.data;
      var dt = Wg.t ? Math.min(5, (now - Wg.t) / 1000) : 0, col = sea === 3 ? [196, 204, 214] : [170, 134, 92], col2 = sea === 3 ? [214, 220, 228] : [142, 108, 72];
      for (var i = 0; i < Wg.a.length; i++) {
        if (dt) Wg.a[i] = Math.max(0, Wg.a[i] - dt * 0.004 * Wg.a[i]);
        var v = Wg.a[i]; if (v < 4) continue;
        var k = clamp((v - 4) / 26, 0, 1), cx = (i % Wg.w) * WEAR_CELL, cy = ((i / Wg.w) | 0) * WEAR_CELL;
        for (var yy = 0; yy < WEAR_CELL; yy++) for (var xx = 0; xx < WEAR_CELL; xx++) {
          var X = cx + xx, Y = cy + yy; if (X >= L.w || Y >= L.h) continue;
          if (L.roadMask && L.roadMask[Y * L.w + X]) continue;
          var h = hash(X * 7919 + Y * 104729) % 100; if (h > k * 92) continue;
          var j = (Y * L.w + X) * 4, c = h % 5 ? col : col2; d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; d[j + 3] = Math.round(120 + 100 * k);
        }
      }
      g.putImageData(img, 0, 0);
      Wg.cv = cv; Wg.t = now; Wg.dirty = false; Wg.sea = sea;
      return cv;
    }
    function syncAgents() {
      var seen = {}, now = performance.now();
      natList().forEach(function (n) {
        (n.citizens || []).forEach(function (c) {
          if (!sampled(c)) return;
          seen[c.id] = 1;
          var ag = ensureAgent(c, n), role = roleOf(c, n);
          ag.follower = !!c.isFollower;
          if (ag.travel) return;
          if (ag.nid !== n.id) { ag.nid = n.id; ag.placed = false; }
          if (role === 'protest') ag.protestUntil = now + 7000;
          else if (role !== 'gone' && ag.protestUntil > now) role = 'protest';
          if (ag.role !== role) { var was = ag.role; ag.role = role; if (was && ag.placed && role === 'protest') { ag.path = []; ag.wait = Math.min(ag.wait, 0.2 + ag.rnd() * 0.8); ag.inside = false; } }
          if (!ag.placed && R.L && R.L.towns[n.id]) place(ag);
        });
      });
      for (var id in R.agents) if (!seen[id] && !R.agents[id].travel) delete R.agents[id];
    }

    // ---------------------------------------------------------------- emigrants (onMove)
    var MAX_TRAVEL = 30, DEPART_GAP = 0.8, MAX_QUEUE = 14;
    R.moves = 0;
    R.onMove = function (cid, from, to) {
      R.moves++;
      if (env.reduced() || !R.L) return;
      var L = R.L, ag = R.agents[cid];
      if (!L.towns[from]) return;
      if (!ag) {
        var c0 = null; natList().forEach(function (n) { (n.citizens || []).forEach(function (c) { if (c.id === cid) c0 = c; }); });
        ag = ensureAgent(c0 || { id: cid, cls: 'worker' }, { id: from });
        ag.transient = true; ag.role = 'idle';
        var P0 = L.towns[from]; ag.x = P0.cx + (ag.rnd() - 0.5) * 30; ag.y = P0.cy + (ag.rnd() - 0.5) * 14; ag.placed = true;
      }
      if (ag.travel) return;
      var busy = 0; for (var k in R.agents) if (R.agents[k].travel) busy++;
      var now = performance.now() / 1000, slot = Math.max(now, R.depart[from] || 0);
      if (busy >= MAX_TRAVEL || slot - now > MAX_QUEUE * DEPART_GAP) { if (to && L.towns[to]) { ag.nid = to; ag.placed = false; } return; }
      R.depart[from] = slot + DEPART_GAP;
      ag.inside = false; ag.wait = slot - now;
      var P = L.towns[from], lane = (hash(cid) % 3) - 1, path = [{ x: P.x + PLACES.gate[0] + lane, y: P.y + PLACES.gate[1] - 6 }];
      var road = routeBetween(L, from, to && L.towns[to] ? to : '__exit');
      if (road) road.forEach(function (p) { path.push({ x: p.x + lane, y: p.y + lane * 0.5 }); });
      if (to && L.towns[to]) { var Q = L.towns[to]; path.push({ x: Q.x + PLACES.gate[0], y: Q.y + PLACES.gate[1] - 6 }, { x: Q.cx + (ag.rnd() - 0.5) * 30, y: Q.cy + (ag.rnd() - 0.5) * 12 }); ag.travel = { from: from, to: to }; }
      else ag.travel = { from: from, to: null };
      ag.path = path;
    };
    function stepTravel(ag, dt) {
      if (ag.wait > 0) { ag.wait -= dt; ag.moving = false; return; }
      if (!ag.path.length) {
        var tr = ag.travel; delete ag.travel;
        if (!tr.to || !R.L.towns[tr.to] || ag.transient) { delete R.agents[ag.cid]; return; }
        ag.nid = tr.to; ag.role = ''; ag.wait = 0.5; ag.placed = true;
        return;
      }
      var p = ag.path[0], dx = p.x - ag.x, dy = p.y - ag.y, d = Math.hypot(dx, dy), sp = 24;
      if (d <= sp * dt) { ag.x = p.x; ag.y = p.y; ag.path.shift(); } else { ag.x += dx / d * sp * dt; ag.y += dy / d * sp * dt; face(ag, dx, dy); }
      ag.moving = true;
    }

    // ---------------------------------------------------------------- engine hooks
    R.onState = function () {
      if (!R.L) return;
      syncAgents();
    };
    R.onEvent = function (ev) {
      if (!ev || !R.L) return;
      var now = performance.now();
      if (ev.type === 'law_enacted' || ev.type === 'law_passed' || (ev.type === 'policy_changed' && ev.nationId)) R.laws++;
      if (/^(debt_crisis|default|hyperinflation|recession|shortage|general_strike|coup)$/.test(ev.type) && ev.nationId) R.crisis[ev.nationId] = now;
      // inequality moments put "days of food" labels over the richest and the poorest home in that town
      if (/^(tax_avoidance|capital_flight|monopoly|shortage|skim|pay_rise|recession|hyperinflation|inflation_spike|price_jump|unemployment_spike|emigration)$/.test(ev.type) && ev.nationId) R.labels.push({ nid: ev.nationId, t0: now, dur: 7000 });
      if (R.scenes && !DEMO_SCENE) { R.scenes.onEvent(ev, now); return; }
    };
    R.ping = function (nid) { var now = performance.now(); if (R.pings.some(function (p) { return p.nid === nid && now - p.t0 < 1800; })) return; R.pings.push({ nid: nid, t0: now }); if (R.pings.length > 5) R.pings.shift(); };
    var TAG_MS = 4200;
    var CINE_IN = 900, CINE_HOLD = 3800, CINE_OUT = 900;
    R.cineOk = {};
    R.cinematic = function (ev) {
      if (!ev || env.reduced() || !R.L) return;
      var nid = ev.type === 'nuclear_strike' ? ((ev.data && ev.data.targetId) || ev.nationId) : ev.nationId;
      if (!nid || !R.L.towns[nid]) return;
      if (R.scenes) { R.cineOk[ev.id] = 1; return; }
      R.cine = { nid: nid, t0: performance.now() };
    };
    R.reset = function () {
      R.agents = {}; R.pings = []; R.tags = {}; R.cine = null; R.depart = {}; R.layoutKey = ''; R.L = null; R.towns = {}; R.forest = null; R.sea = null;
      R.grounds = null; R.cineOk = {}; R.demoOn = false; R.laws = 0; R.labels = []; R.crisis = {};
      if (R.scenes) R.scenes.reset();
    };
    R.invalidate = function () { R.layoutKey = ''; };
    // hold the camera on a spot of a town: 'farm' (a pasture, else the first field), 'plaza', 'gate' or {x, y} in art px.
    // For QA shots and the recorder; ms defaults to 8 s.
    R.closeUp = function (nid, what, ms) {
      var L = R.L; if (!L) return false;
      nid = nid || L.order[0]; var P = L.towns[nid]; if (!P) return false;
      // what may also be { spot, dx, dy, z, inMs, outMs, labels, from: 'current' }: a named spot ('plaza', 'hall', 'work', 'farm', 'gate', 'forest', 'poorest'),
      // shifted by dx/dy art px, at zoom z; this form eases in (inMs) instead of starting fully zoomed
      var o = what && typeof what === 'object' && what.spot ? what : null; if (o) what = o.spot;
      var f = null;
      if (what && typeof what === 'object') f = { x: what.x, y: what.y };
      else if (what === 'farm') { var fl = L.fields[nid] || [], q = fl.filter(function (q) { return VA.fieldKind(q.v) === 'pasture'; })[0] || fl[0]; if (q) f = { x: q.x + 9, y: q.y + 2 }; }
      else if (what === 'gate') f = { x: P.x + PLACES['gate.out'][0], y: P.y + PLACES['gate.out'][1] };
      else if (what === 'hall') f = { x: P.x + PLACES.hall[0], y: P.y + PLACES.hall[1] };
      else if (what === 'work') { var ex = L.extras[nid] || [], wq = ex.filter(function (q) { return q.kind === 'work'; })[0] || ex.filter(function (q) { return q.kind !== 'mill'; })[0]; if (wq) f = { x: wq.x + 13, y: wq.y - 8 }; }
      else if (what === 'forest' && L.commons) f = { x: L.commons.x, y: L.commons.y };
      else if (what === 'poorest') { var TP = R.towns[nid], lp = TP && TP.hh && TP.hh.length ? (L.lots[nid] || [])[TP.hh.length - 1] : null; if (lp) f = { x: lp.x, y: lp.y - 8 }; }
      // labels: the richest and poorest homes' "N DAYS" tags for the length of the shot
      if (o && o.labels) R.labels.push({ nid: nid, t0: performance.now(), dur: (o.inMs || CINE_IN) + (ms || 8000) + (o.outMs || CINE_OUT) });
      if (o && (o.dx || o.dy)) { if (!f) f = { x: P.cx, y: P.cy - 12 }; f = { x: f.x + (o.dx || 0), y: f.y + (o.dy || 0) }; }
      R.cine = { nid: nid, t0: performance.now() - (o ? 0 : CINE_IN), hold: ms || 8000, focus: f,
        z: o && o.z ? Math.max(1, Math.round(o.z)) : null, inMs: o && o.inMs, outMs: o && o.outMs,
        from: o && o.from === 'current' && R.lastCam ? { z: R.lastCam.z, cx: R.lastCam.cx, cy: R.lastCam.cy } : null };
      R.closeReq = { nid: nid, what: what, until: performance.now() + (ms || 8000) };   // re-applied if the layout is rebuilt
      return true;
    };

    // ---------------------------------------------------------------- scenes.js host
    var CAM_SPOTS = [[30, 58], [84, 56], [22, 78], [92, 78], [42, 40], [72, 40]];
    function govKeyOf(nid) { var n = nationOf(nid), g = (n && n.governor) || {}; return GOV_SPRITE[g.type] || 'gper'; }
    function aliveIds() { return natList().filter(function (n) { return n.alive !== false && R.L && R.L.towns[n.id]; }).map(function (n) { return n.id; }); }
    function otherTown(nid) {
      var L = R.L, P = L && L.towns[nid]; if (!P) return null;
      var best = null, bd = 1e9;
      aliveIds().forEach(function (id) { if (id === nid) return; var Q = L.towns[id], d = Math.hypot(Q.cx - P.cx, Q.cy - P.cy); if (d < bd) { bd = d; best = id; } });
      return best;
    }
    function roadOut(nid) {
      var L = R.L, o = otherTown(nid), pts = L.sea ? routeBetween(L, nid, '__dock:' + nid) : o ? routeBetween(L, nid, o) : routeBetween(L, nid, '__commons');
      if (L.sea && pts && pts.length > 1) { var d = L.docks[nid]; pts = pts.concat([d.pier]); }
      return pts && pts.length > 1 ? pts : [L.gateW[nid], { x: L.gateW[nid].x, y: L.gateW[nid].y + 60 }];
    }
    function scenePlace(nid, name) {
      var L = R.L, P = L && L.towns[nid];
      if (!P) return { x: 0, y: 0 };
      var m = /^home(\d)$/.exec(name);
      if (m) { var lots = L.lots[nid] || [], q = lots[+m[1]] || lots[0]; return q ? { x: q.x, y: q.y + 3 } : { x: P.x + 30, y: P.y + 80 }; }
      var loc = PLACES[name];
      if (loc) return { x: P.x + loc[0], y: P.y + loc[1] };
      if (name === 'road' || name === 'road.far') { var q2 = polyPt(roadOut(nid), name === 'road' ? 16 : 52); return { x: Math.round(q2.x), y: Math.round(q2.y) }; }
      if (name === 'forest') return { x: L.commons.door.x, y: L.commons.door.y };
      if (name === 'sky') return { x: P.cx, y: P.y - 30 };
      return { x: P.cx, y: P.cy };
    }
    function borderPt(nid, other, back) {
      var L = R.L, pts = other && L.towns[other] ? routeBetween(L, nid, other) : null;
      if (L.sea && L.docks && L.docks[nid]) {
        // no land border between islands: meetings happen on this town's dock
        var dk = L.docks[nid], ux = Math.cos(dk.ang), uy = Math.sin(dk.ang), bk = clamp(back || 0, -6, 40);
        return { x: Math.round(dk.land.x - ux * (6 + bk)), y: Math.round(dk.land.y - uy * (6 + bk)) };
      }
      if (!pts || pts.length < 2) { var gp = L.gateW[nid]; return { x: gp.x - (back || 0), y: gp.y + 26 }; }
      var len = polyLen(pts), mid = Math.min(len / 2, 56), q = polyPt(pts, Math.max(6, mid - (back || 0)));
      return { x: Math.round(q.x), y: Math.round(q.y) };
    }
    // islands: the boat lane between two towns' docks (pier to pier), via the forest island if there is no direct lane
    function seaRoute(L, a, b) {
      if (!L.docks || !L.docks[a] || !L.docks[b]) return null;
      var p = routeBetween(L, '__dock:' + a, '__dock:' + b);
      return p && p.length > 3 ? p.slice(1, -1) : null;
    }
    function routeFor(nid, other) {
      var L = R.L; if (!L || !L.towns[nid]) return null;
      if (L.sea && other && L.towns[other]) { var sp = seaRoute(L, nid, other); if (sp) return { pts: sp, sea: true }; }
      if (L.sea && !other && L.docks && L.docks[nid]) { var po = routeBetween(L, '__dock:' + nid, '__exit'); if (po && po.length > 2) return { pts: po.slice(1), sea: true }; }
      var pts = other && L.towns[other] ? routeBetween(L, nid, other) : roadOut(nid);
      if (!pts || pts.length < 2) return null;
      var out = [{ x: L.gateW[nid].x, y: L.gateW[nid].y }].concat(pts.slice(1, -1)).concat(other && L.towns[other] ? [L.gateW[other]] : [pts[pts.length - 1]]);
      return { pts: out, sea: false };
    }
    function forestTown() {
      var L = R.L, best = null, bd = 1e9;
      aliveIds().forEach(function (id) { var t = L.towns[id], d = Math.hypot(t.cx - L.commons.x, t.cy - L.commons.y); if (d < bd) { bd = d; best = id; } });
      return best;
    }
    function forestEdge(i, nid) {
      var L = R.L, Cm = L.commons, door = Cm.door, ang = Math.atan2(door.y - Cm.y, door.x - Cm.x) + (i - 1.5) * 0.28;
      return { x: Math.round(Cm.x + Math.cos(ang) * (Cm.r + 2)), y: Math.round(Cm.y + Math.sin(ang) * (Cm.r + 2)) };
    }
    function demoEvent(type, nid, n) {
      var nat = nationOf(nid) || {}, m = nat.metrics || {}, o = otherTown(nid), data = {};
      var u = Math.max(8, Math.round(num(m.unemployment, 14)));
      if (type === 'misreport' || type === 'misreport_exposed') data = { truth: u, reported: Math.max(2, Math.round(u * 0.4)) };
      else if (type === 'safeguard_dismantled') data = { safeguard: ['constitution', 'freePress', 'auditor'][(n - 1) % 3] };
      else if (type === 'safeguard_changed') data = { key: 'freePress', on: n % 2 === 0 };
      else if (type === 'nuclear_strike') data = { targetId: nid };
      else if (type === 'shock') data = { kind: ['scarcity', 'pandemic', 'boom', 'border_crisis'][(n - 1) % 4], otherId: o };
      else if (type === 'governor_changed') data = { reason: n % 2 ? 'election' : 'coup', type: 'aligned_ai' };
      else if (type === 'emigration') data = { count: 4, rich: 1 };
      else if (type === 'policy_changed') data = { policyId: 'income_tax', from: 20, to: n % 2 ? 30 : 12 };
      else if (/^(system_reformed|reform_reversed|system_reform_proposed)$/.test(type)) { var sysL = ['cooperative', 'central_planning', 'free_market', 'market_socialism']; data = { from: nat.system, to: sysL[(n - 1) % 4] === nat.system ? 'cooperative' : sysL[(n - 1) % 4] }; }
      else if (type === 'message_sent') data = { text: ['Lower your tariffs and we lower ours.', 'Stop cutting our forest.', 'Will you sign a fish quota?'][(n - 1) % 3] };
      else if (type === 'treaty_signed' || type === 'treaty_proposed' || type === 'treaty_broken') data = { name: ['Forest pact', 'Open borders', 'No-war pact'][(n - 1) % 3] };
      else if (type === 'quota_agreed') data = { name: 'Wood quota: 6 a year each' };
      else if (type === 'trade_shipment') data = { goods: 'Grain for timber' };
      else if (type === 'tariff_raised') data = { rate: 25 };
      else if (type === 'law_passed') data = { n: n, name: ['No nuclear weapons', 'Everyone gets free bread', 'Ban private jets'][(n - 1) % 3] };
      if (o && !data.otherId) data.otherId = o;
      var D = window.AINationEvents ? window.AINationEvents.describe({ type: type, data: data }) : { weight: 2 };
      return { id: 'demo' + n + ':' + type, round: num((env.state() || {}).round, 0), nationId: /^commons_/.test(type) ? null : (type === 'law_passed' ? nid : nid), type: type, severity: D.weight || 2, highlight: true, text: type, data: data };
    }
    function tagFor(ev) { return PM.tagFor ? PM.tagFor(ev) : null; }
    function makeScenes() {
      if (!window.AINationScenes || !window.AINationEvents) return null;
      return window.AINationScenes.create({
        A: A,
        // the village cast is half the height of the LimeZu cast: emotes, held props and placards sit lower
        metrics: { emoteY: 10, handY: 4, handX: 0.7, headY: 10, boardY: 9, boardFs: 0.8, sirenY: 13 },
        paint: villagePaint,
        reduced: function () { return env.reduced(); },
        nation: nationOf,
        hasTown: function (nid) { var n = nationOf(nid); return !!(n && n.alive !== false && R.L && R.L.towns[nid]); },
        aliveTowns: aliveIds, forestTown: forestTown, forestEdge: forestEdge, otherTown: otherTown, govKey: govKeyOf,
        isPlayer: function (nid) { var n = nationOf(nid); return !!(n && n.governor && n.governor.type === 'human_player'); },
        place: function (nid, name) { return scenePlace(nid, name); },
        border: borderPt,
        // the way goods travel from one town to another: the road, or on the island map a sea lane between docks
        route: function (nid, other) { return routeFor(nid, other); },
        camSpot: function (nid, k) { var P = R.L.towns[nid], c = CAM_SPOTS[k % CAM_SPOTS.length]; return { x: P.x + c[0], y: P.y + c[1] }; },
        eachTown: function (fn) { natList().forEach(function (n) { if (n.alive !== false && R.L && R.L.towns[n.id]) fn(n.id, R.towns[n.id]); }); },
        roleKey: function (role, c, rnd) {
          var nid = c.nid, ev = c.ev;
          if (role === 'governor') { var cur = govKeyOf(nid); if (ev.type === 'governor_changed' || ev.type === 'term_limit' || ev.type === 'coup') return cur === 'gper' ? 'e1' : 'gper'; return cur; }
          if (role === 'new_governor') return GOV_SPRITE[(ev.data && ev.data.type)] || govKeyOf(nid);
          if (role === 'other_governor') { var o = (ev.data && (ev.data.otherId || ev.data.targetId || ev.data.partnerId || ev.data.toId)) || otherTown(nid); return o ? govKeyOf(o) : 'gper'; }
          var pool = ROLE_KEY[role] || (rnd() < 0.8 ? CLASS_POOL.worker : CLASS_POOL.owner);
          return pool[Math.floor(rnd() * pool.length) % pool.length];
        },
        tag: function (ev, nid, d) {
          var text = tagFor(ev) || d.tag;
          if (!text) return;
          R.tags[/^commons_/.test(ev.type) ? '__commons' : nid] = { text: text, t0: performance.now(), sev: clamp(num(ev.severity, d.weight || 1), 1, 3) };
        },
        zoom: function (sc, now) {
          if (!R.L || env.reduced() || sc.key === '__forest') return;
          if (!(R.cineOk[sc.ev.id] || DEMO_SCENE)) return;
          delete R.cineOk[sc.ev.id];
          if (R.cine && R.cine.nid !== sc.nid && now - R.cine.t0 < CINE_IN + (R.cine.hold || CINE_HOLD)) return;
          if (DEMO_SCENE && R.cine && R.cine.nid === sc.nid) { R.cine.focus = sc.s.focus || null; return; }
          var hold = Math.max(1600, sc.dur * 1000 / sc.rate - CINE_IN + 200);
          R.cine = { nid: sc.nid, t0: now, hold: DEMO_SCENE ? Infinity : hold, focus: sc.s.focus || null };
        },
        demoEvent: demoEvent,
        spr: spr, sprS: sprS, sprRise: sprRise, animFrame: animFrame, puff: puff,
        goldImg: function () { return tinted('gold'); }, greyImg: function () { return tinted('grey'); },
        emote: function (g, name, x, y, ms) { drawEmote(g, name, x, y, ms); },
        crown: function (g, x, y) { g.fillStyle = '#ffd25e'; g.fillRect(x - 1, y - 12, 3, 1); g.fillRect(x - 1, y - 13, 1, 1); g.fillRect(x, y - 14, 1, 2); g.fillRect(x + 1, y - 13, 1, 1); },
        scaffold: function (g, x, y, w, h, frac) { scaffold(g, x, y, Math.round(w * 0.6), Math.round(h * 0.6), frac); }
      });
    }
    // painters for scene props sized for the village cast (return true when handled)
    function px(g, c, x, y, w, h) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w || 1, h || 1); }
    var villagePaint = {
      gold: function (g, x, y, n, now, still) {
        var bars = [[0, 0], [3, 0], [-3, 0], [1, -1], [-2, -1], [5, 0], [-5, 0], [0, -2], [3, -2]];
        for (var i = 0; i < Math.min(n, bars.length); i++) { var bx = x + bars[i][0] - 1, by = y + bars[i][1] - 1; px(g, '#8a5c12', bx, by + 1, 3, 1); px(g, '#f2c040', bx, by, 3, 1); px(g, '#fff1a0', bx, by, 1, 1); }
        if (!still && n > 0) { var tw = Math.floor(now / 260 + n) % 9; if (tw < Math.min(n, 9)) px(g, '#ffffff', x + bars[tw][0], y + bars[tw][1] - 2, 1, 1); }
        return true;
      },
      statue: function (g, x, y, key, frac, now, still) {
        // a stone plinth and a gold figure of the governor, twice life size
        px(g, '#45434a', x - 6, y - 2, 13, 3); px(g, '#8c8992', x - 6, y - 2, 13, 1);
        px(g, '#5d5a62', x - 4, y - 9, 9, 7); px(g, '#a3a0a8', x - 4, y - 9, 9, 1); px(g, '#c9962b', x - 2, y - 6, 5, 2); px(g, '#ffe27a', x - 2, y - 6, 5, 1);
        var f = A.frames['ch.' + key + '.idle.down#0'];
        if (f) {
          var h = Math.round(f[3] * clamp(frac, 0, 1)), a = CH_ANCHOR;
          if (h > 0) g.drawImage(tinted('gold'), f[0], f[1] + f[3] - h, f[2], h, Math.round(x - a[0] * 2), Math.round(y - 9 - a[1] * 2 + (f[3] - h) * 2), f[2] * 2, h * 2);
        }
        if (!still && frac >= 1 && Math.floor(now / 300) % 11 === 0) px(g, '#ffffff', x + 2, y - 30, 1, 1);
        return true;
      },
      cam: function (g, x, y, now, still, k) {
        var sw = still ? 0 : Math.sin(now / 1400 + k * 1.7), dir = (k % 2 ? 1 : -1), tipX = x + dir * (10 + sw * 4), tipY = y + 4 + sw * 2;
        g.globalAlpha = 0.24; g.fillStyle = '#fff3a0'; g.beginPath(); g.moveTo(x + dir * 2, y - 12); g.lineTo(tipX - 5, tipY); g.lineTo(tipX + 5, tipY + 1); g.closePath(); g.fill(); g.globalAlpha = 1;
        px(g, '#3a3f4a', x, y - 12, 1, 12); px(g, '#2a2d35', x - 1, y - 1, 3, 1);
        var bx = dir > 0 ? x + 1 : x - 4;
        px(g, '#1d2028', bx - 1, y - 15, 6, 4); px(g, '#e6e9ee', bx, y - 14, 4, 2);
        if (still || Math.floor(now / 450 + k) % 2) px(g, '#ff3b30', dir > 0 ? bx + 3 : bx, y - 14, 1, 1);
        return true;
      },
      board: function (g, x, y, b, now) {
        var w = 22, h = 12, x0 = Math.round(x - w / 2), y0 = Math.round(y - 16);
        px(g, '#3a3f4a', x0 + 3, y0 + h, 1, 6); px(g, '#3a3f4a', x0 + w - 4, y0 + h, 1, 6);
        px(g, '#1b1f27', x0 - 1, y0 - 1, w + 2, h + 2); px(g, '#0d1a12', x0, y0, w, h);
        var fl = b.flip ? clamp((now - b.flip) / 500, 0, 1) : 1;
        if (b.state === 'fake' && fl >= 1) px(g, '#ffd84d', x0, y0, w, 1);
        if (b.state === 'exposed' && fl >= 1) { px(g, '#ff6a5a', x0, y0, w, 1); px(g, '#7a1d18', x0 + 5, y0 + 2, 1, 4); px(g, '#7a1d18', x0 + 6, y0 + 6, 1, 4); }
        return true;
      },
      placard: function (g, x, y, ph, now) {
        var bob = Math.sin(now / 180 + ph * 9) > 0 ? 1 : 0, sx = Math.round(x + (ph < 0.5 ? -5 : 0)), sy = Math.round(y - 17 - bob);
        px(g, '#5a3d26', sx + 3, sy + 5, 1, 5); px(g, '#2b2622', sx, sy, 7, 6); px(g, '#f3ead6', sx + 1, sy + 1, 5, 4); px(g, '#d24b45', sx + 1, sy + 2, 5, 1); px(g, '#d24b45', sx + 2, sy + 3, 3, 1);
        return true;
      },
      prop: function (g, kind, x, y, rise) {
        switch (kind) {
          case 'bag': px(g, '#5a3a1a', x - 2, y - 4, 5, 1); px(g, '#8a5a2b', x - 2, y - 3, 5, 3); px(g, '#ffd84d', x, y - 3, 1, 2); return true;
          case 'box': px(g, '#8a6a3b', x - 3, y - 4, 6, 4); px(g, '#c79a5b', x - 3, y - 4, 6, 3); px(g, '#8a6a3b', x - 1, y - 4, 1, 3); return true;
          case 'case': px(g, '#3b2a20', x - 2, y - 3, 4, 3); px(g, '#b07a44', x - 1, y - 2, 2, 1); px(g, '#3b2a20', x - 1, y - 4, 2, 1); return true;
          case 'paper': px(g, '#f4f1e8', x - 1, y - 3, 2, 3); return true;
          case 'scroll': px(g, '#e9dcb4', x - 1, y - 4, 3, 4); px(g, '#b0964e', x - 1, y - 4, 3, 1); px(g, '#c0392b', x + 1, y - 2, 1, 1); return true;
          case 'camera': px(g, '#1d2028', x - 1, y - 2, 3, 2); px(g, '#7fb3ff', x, y - 2, 1, 1); return true;
          case 'ballot': px(g, '#1e3866', x - 4, y - 7, 9, 7); px(g, '#3d6bb8', x - 3, y - 6, 7, 5); px(g, '#f4f1e8', x - 2, y - 7, 5, 1); px(g, '#f4f1e8', x - 1, y - 4, 3, 2); return true;
          case 'flag.white': px(g, '#6b4a2a', x, y - 12 * rise, 1, 12 * rise); if (rise >= 1) { var wv = Math.floor(performance.now() / 200) % 2; px(g, '#ffffff', x + 1, y - 12 + wv, 6, 4); } return true;
        }
        return false;
      }
    };
    R.scenes = makeScenes();

    // ---------------------------------------------------------------- seasons
    var SEASON_DOT = ['#7fd36a', '#ffd25e', '#f08a3c', '#bfe0ff'];
    function seasonIdx(s) {
      if (FORCE_SEASON != null) return FORCE_SEASON;
      var cfg = env.config && env.config(), rpy = Math.max(1, num(cfg && cfg.roundsPerYear, 4));
      return Math.floor(((num(s.round, 0) % rpy) / rpy) * 4) % 4;
    }
    function seasonStep(s, now, still) {
      var k = seasonIdx(s);
      if (!R.sea || still) R.sea = { a: k, b: k, t0: now, dur: SEASON_MS };
      var f = clamp((now - R.sea.t0) / R.sea.dur, 0, 1);
      if (f >= 1 && R.sea.b !== k) { var ahead = (k - R.sea.b + 4) % 4; R.sea = { a: R.sea.b, b: (R.sea.b + 1) % 4, t0: now, dur: ahead > 1 ? 700 : SEASON_MS }; f = 0; }
      if (f >= 1) R.sea.a = R.sea.b;
      SEA = { a: R.sea.a, b: R.sea.b, f: R.sea.a === R.sea.b ? 1 : f };
    }
    function shownSeason(s) { return R.sea ? R.sea.b : seasonIdx(s); }

    // ---------------------------------------------------------------- weather and water shimmer
    function drawWeather(g, L, now, still) {
      var k = SEA.b, a = SEA.f;
      if (still) return;
      var t = now / 1000;
      if (k === 3) {
        var n = Math.round(L.w * L.h / 900);
        for (var i = 0; i < n; i++) { var h = hash('sn' + i), sp = 8 + (h % 10), x = ((h % 997) / 997 * L.w + Math.sin(t * 0.7 + i) * 5) % L.w, y = (((h >> 10) % 991) / 991 * L.h + t * sp) % L.h; g.globalAlpha = a * (h % 3 ? 0.9 : 0.6); g.fillStyle = '#ffffff'; g.fillRect(Math.round(x), Math.round(y), h % 5 === 0 ? 2 : 1, h % 5 === 0 ? 2 : 1); }
      } else if (k === 2) {
        var n2 = Math.round(L.w * L.h / 3200);
        for (var j = 0; j < n2; j++) { var h2 = hash('lf' + j), x2 = ((h2 % 997) / 997 * L.w + t * (5 + h2 % 4) + Math.sin(t * 1.3 + j) * 4) % L.w, y2 = (((h2 >> 10) % 991) / 991 * L.h + t * (4 + h2 % 5)) % L.h; g.globalAlpha = a * 0.95; g.fillStyle = ['#e0862f', '#d4a22c', '#b8502a', '#f2c040'][h2 % 4]; g.fillRect(Math.round(x2), Math.round(y2), Math.floor(t * 3 + j) % 2 + 1, 1); }
      } else if (k === 0) {
        var n3 = Math.round(L.w * L.h / 9000);
        for (var q = 0; q < n3; q++) { var h3 = hash('pt' + q), x3 = ((h3 % 997) / 997 * L.w + t * 6) % L.w, y3 = (((h3 >> 10) % 991) / 991 * L.h + t * 3 + Math.sin(t + q) * 3) % L.h; g.globalAlpha = a * 0.85; g.fillStyle = h3 % 2 ? '#ffd6e6' : '#ffffff'; g.fillRect(Math.round(x3), Math.round(y3), 1, 1); }
      }
      g.globalAlpha = 1;
    }
    function drawShimmer(g, L, now) {
      if (!L.river || seaNow() === 3) return;
      var t = Math.floor(now / 140);
      g.fillStyle = 'rgba(220,240,255,0.85)';
      var along = L.river.c.length;
      for (var i = 0; i < Math.round(along / 6); i++) {
        var h = hash('sh' + i + ':' + Math.floor((t + i * 3) / 9)), tt = (h % along), w = L.river.hw[tt] - 2, o = ((h >> 8) % 100 / 100 - 0.5) * 2 * Math.max(0, w);
        var flow = (now / 1000 * 9 + i * 13) % along, ta = Math.round((tt + flow) % along);
        var cx = L.river.c[ta] + o;
        if ((h >> 4) % 3) continue;
        if (L.river.port) g.fillRect(Math.round(cx), ta, 2, 1); else g.fillRect(ta, Math.round(cx), 2, 1);
      }
    }
    // tension: a dotted glowing line along the road between two towns
    function drawTension(g, L, s, now, still) {
      var ten = s.tension || {}, tok = env.tok(), out = [];
      for (var key in ten) {
        var t = num(ten[key], 0); if (t < 15) continue;
        var ids = key.split('|'); if (!L.towns[ids[0]] || !L.towns[ids[1]]) continue;
        var pts = routeBetween(L, ids[0], ids[1]); if (!pts || pts.length < 2) continue;
        var len = polyLen(pts), d0 = 10, d1 = len - 10, col = t >= 70 ? tok.crit : t >= 35 ? tok.warn : tok.faint, step = t >= 70 ? 5 : 4, shift = !still && t >= 35 ? (now / 90) % step : 0;
        g.fillStyle = col; g.globalAlpha = 0.6 + t / 250;
        for (var d = d0 + shift; d < d1; d += step) { var q = polyPt(pts, d); g.fillRect(Math.round(q.x) - 1, Math.round(q.y) - 1, t >= 70 ? 2 : 1, t >= 70 ? 2 : 1); }
        g.globalAlpha = 1;
        var m = polyPt(pts, len / 2); out.push({ t: t, x: m.x, y: m.y - 8 });
        if (t >= 70) { spr(g, 'prop.barrier', m.x - 4, m.y + 4); spr(g, 'prop.barrier', m.x + 5, m.y + 4); }
      }
      return out;
    }

    // ---------------------------------------------------------------- drawing
    function ensureLayout(W, H, dpr) {
      var ns = natList(), focus = (env.focus && env.focus()) || '';
      var lk = look(), key = [W, H, dpr, ns.map(function (n, i) { return n.id + ':' + n.system + ':' + natColor(n, i); }).join(','), focus ? 'story' : '', lk.map || 'valley', lk.palette || 'soft'].join('|');
      if (key === R.layoutKey && R.L) return R.L;
      R.layoutKey = key;
      R.L = computeLayout(W, H, dpr, ns, focus);
      var total = ns.reduce(function (a, n) { return a + (n.citizens || []).length; }, 0);
      R.sampleN = total > 280 ? Math.ceil(total / 240) : 1;
      R.frame = canvas(R.L.w, R.L.h); R.fctx = R.frame.getContext('2d'); R.fctx.imageSmoothingEnabled = false;
      R.grounds = {}; R.comCv = {}; R.cine = null; R.depart = {}; R.forest = null;
      // scenes are laid out in art px of the old field: a test scene restarts in the new one
      if (DEMO_SCENE && R.scenes) { R.scenes.reset(); R.demoOn = false; }
      for (var tid in R.towns) { R.towns[tid].lotInit = false; R.towns[tid].lot = {}; R.towns[tid].field = {}; }
      for (var id in R.agents) { var ag = R.agents[id]; delete ag.travel; ag.placed = false; ag.path = []; }
      syncAgents();
      var cr = R.closeReq, tn = performance.now();
      if (cr && cr.until > tn) R.closeUp(cr.nid, cr.what, cr.until - tn); else R.closeReq = null;
      return R.L;
    }
    R.draw = function (ctx, W, H, dpr, now) {
      var s = env.state();
      if (!s || !Array.isArray(s.nations)) return false;
      var L = ensureLayout(W, H, dpr), tok = env.tok(), still = env.reduced();
      var dt = R.lastNow ? clamp((now - R.lastNow) / 1000, 0, 0.1) : 0;
      R.lastNow = now;
      var g = R.fctx, cfgW = (env.config() && env.config().world) || {};
      var cid2c = {}, nById = {};
      s.nations.forEach(function (n) { nById[n.id] = n; (n.citizens || []).forEach(function (c) { cid2c[c.id] = c; }); });
      R.intro = !DEMO_SCENE && num(s.round, 0) === 0 && s.nations.some(function (n) { return L.towns[n.id] && !townState(n.id).lotInit; }) ? { n: 0 } : null;
      s.nations.forEach(function (n, i) { if (R.intro) R.intro.n = 0; if (L.towns[n.id] && n.alive !== false) updateTown(n, i, now, still); else if (L.towns[n.id]) townState(n.id); });
      R.intro = null;
      if (!still && dt > 0) for (var id in R.agents) { var ag = R.agents[id]; if (ag.travel) { stepTravel(ag, dt); continue; } var n0 = nById[ag.nid]; if (!n0 || n0.alive === false || !ag.placed) continue; stepAgent(ag, dt, cid2c[id]); }

      seasonStep(s, now, still);
      function groundFor(k) { return R.grounds[k] || (R.grounds[k] = renderGround(L, k)); }
      var comRatio = 1;
      if (s.commons) { var cap = num(s.commons.capacity, 100); comRatio = clamp(cap > 0 ? num(s.commons.stock, cap) / cap : 0, 0, 1); }
      var showCom = cfgW.commons !== false;
      var F = forestStep(L, showCom ? comRatio : 1, s.nations, now, still);

      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
      g.drawImage(groundFor(SEA.a), 0, 0);
      if (SEA.f < 1) { g.globalAlpha = SEA.f; g.drawImage(groundFor(SEA.b), 0, 0); g.globalAlpha = 1; }
      // the commons ground (lake and cleared earth)
      var Cm = L.commons;
      [SEA.a, SEA.b].forEach(function (k, j) {
        if (j === 1 && SEA.f >= 1) return;
        var key = k + ':' + Math.round(comRatio * 24) + ':' + F.rev;
        if (!R.comCv[key]) { if (Object.keys(R.comCv).length > 8) R.comCv = {}; R.comCv[key] = commonsCanvas(L, k, comRatio, key, F); }
        var cv2 = R.comCv[key];
        if (j === 1) g.globalAlpha = SEA.f;
        g.drawImage(cv2, Math.round(Cm.x - cv2.width / 2), Math.round(Cm.y - cv2.height / 2));
        g.globalAlpha = 1;
      });
      var wcv = wearCanvas(now, seaNow()); if (wcv) g.drawImage(wcv, 0, 0);
      if (!still) drawShimmer(g, L, now);
      var tensions = drawTension(g, L, s, now, still);

      var list = [];
      function push(y, f, top) { list.push({ y: y, f: f, top: top }); }
      drawForest(push, g, L, F, now, still);
      s.nations.forEach(function (n, i) { if (L.towns[n.id]) drawTown(push, g, n, i, now, still); });
      // islands: fishing and trading boats ply the lanes between the docks
      if (L.seaEdges && !still) L.seaEdges.forEach(function (e, k) {
        if (e.b === '__exit') return;
        var len = e.len || (e.len = polyLen(e.pts)), per = len / 9 + 4, tt = (now / 1000 + k * 7.3) % (per * 2), fwd = tt < per, d = (fwd ? tt : per * 2 - tt) / per;
        var sd = clamp(d, 0.08, 0.92) * len, q = polyPt(e.pts, sd);
        if (L.riverD(q.x, q.y) > -3) return;
        var from = (e.a || '').replace('__dock:', ''), nn = nById[from];
        push(q.y, function () { boatAt(g, q.x, q.y, (fwd ? q.dx : -q.dx) >= 0 ? 1 : -1, nn ? natColor(nn, idxOf(nn.id)) : '#f2ead6', now, false, k % 2 === 0); });
      });
      if (L.docks) Object.keys(L.docks).forEach(function (id) { if (!L.towns[id]) return; var d = L.docks[id], px0 = Math.round(d.land.x - Math.sin(d.ang) * 7), py0 = Math.round(d.land.y + Math.cos(d.ang) * 7); push(py0, function () { spr(g, 'prop.crates', px0, py0); }); });
      // the governor stands in the plaza when no scene is using them
      s.nations.forEach(function (n) {
        var P = L.towns[n.id], gov = n.governor || {};
        if (!P || n.alive === false || gov.inOffice === false || (R.scenes && R.scenes.usesGov(n.id))) return;
        var key = GOV_SPRITE[gov.type] || 'gper', gx = P.x + PLACES.gov[0], gy = P.y + PLACES.gov[1];
        push(gy, function () { spr(g, still ? 'ch.' + key + '.idle.down#0' : animFrame('ch.' + key + '.idle.down', now), gx, gy); if (gov.type === 'human_player') R.scenes && R.scenes.host && 0; });
      });
      if (R.scenes) {
        if (DEMO_SCENE && !R.demoOn) {
          var dn = aliveIds(), dq = (function () { try { return new URLSearchParams(window.location.search).get('town'); } catch (e) { return null; } })();
          var dnid = dq && dn.indexOf(dq) >= 0 ? dq : dn[0];
          if (dnid) { R.demoOn = true; R.scenes.demo(DEMO_SCENE, dnid, now); }
        }
        R.scenes.draw(push, g, now, still);
      }
      // citizens
      var labels = [], me = env.myUserId(), nTravel = 0, nProtest = 0, nShown = 0;
      for (var aid in R.agents) {
        (function (ag) {
          var n = nById[ag.nid];
          if (ag.travel && ag.wait > 0) return;
          if (!ag.travel && (!L.towns[ag.nid] || !n || n.alive === false || ag.inside || !ag.placed)) return;
          // while a scene plays in a town, its plaza is the stage: the extras step out of it
          if (!ag.travel && !ag.follower && R.scenes && R.scenes.active(ag.nid)) {
            var Pz = L.towns[ag.nid], ex = (ag.x - Pz.cx) / 46, ey = (ag.y - Pz.cy + 4) / 34;
            if (ex * ex + ey * ey < 1) return;
          }
          var c = cid2c[ag.cid] || {}, x = ag.x, y = ag.y, ph = (hash(ag.cid) % 100) / 100;
          nShown++; if (ag.travel) nTravel++; else if (ag.role === 'protest') nProtest++;
          var an = ag.moving && !still ? 'walk' : ag.act === 'farm' ? 'hit' : ag.act === 'sit' ? 'sit' : 'idle';
          var key = an === 'hit' && ag.act === 'farm' ? 'far' : ag.key;
          var nm = 'ch.' + key + '.' + an + '.' + ag.dir;
          if (!A.anims[nm]) nm = 'ch.w1.idle.down';
          var fr = still ? A.anims[nm].frames[0] : animFrame(nm, an === 'hit' ? now * 0.55 : now * ((num(c.mood, 0.6) < 0.3) ? 0.7 : 1), ph);
          if (L.coast && ag.travel && L.riverD(x, y) < -3) { var nAg = nById[ag.travel.from] || n; list.push({ y: y, f: function () { boatAt(g, x, y, ag.dir === 'left' ? -1 : 1, nAg ? natColor(nAg, idxOf(nAg.id)) : '#f2ead6', now, true); } }); return; }
          var item = { y: y, f: function () {
            if (c.isFollower) { var mine = me && c.ownerId === me; g.fillStyle = mine ? tok.signal : tok.text; g.globalAlpha = 0.9; g.fillRect(Math.round(x) - 3, Math.round(y) + 1, 7, 1); g.globalAlpha = 1; }
            spr(g, fr, x, y);
            if (ag.travel) { var bx = Math.round(x + (ag.dir === 'left' ? 1 : -3)), by = Math.round(y) - 9; g.fillStyle = '#5a3a22'; g.fillRect(bx, by, 3, 3); g.fillStyle = '#c8955a'; g.fillRect(bx, by, 3, 1); g.fillStyle = '#3a2414'; g.fillRect(bx + 1, by - 1, 1, 1); }
            else if (ag.role === 'protest') villagePaint.placard(g, x, y, ph, now);
            else if (ag.carry === 'sack' && ag.moving) spr(g, 'prop.sack', x + (ag.dir === 'left' ? -2 : 2), y - 6);
          } };
          var e = null, cyc = still ? 0 : (now / 1000 + ph * 7) % 7;
          if (!ag.travel) {
            if (c.protesting || ag.role === 'protest') e = cyc < 3.5 && ph < 0.4 ? (ph < 0.2 ? 'emo.angry' : 'emo.alarm') : null;
            else if (c.hidingIncome && cyc > 5.2 && ph < 0.5) e = 'emo.cash';
            else if (num(c.mood, 0.6) < 0.25 && cyc < 2.4 && ph < 0.45) e = 'emo.tear';
            else if (R.crisis[ag.nid] && now - R.crisis[ag.nid] < 3500 && ph < 0.12) e = 'emo.bang';
          }
          if (e) item.top = function () { drawEmote(g, e, x, y - 10, now + ph * 1000); };
          list.push(item);
          if (c.isFollower) labels.push({ x: x, y: y - 12, name: c.name || 'Citizen', mine: me && c.ownerId === me });
        })(R.agents[aid]);
      }
      list.sort(function (a, b) { return a.y - b.y; });
      list.forEach(function (it) { if (it.f) it.f(); });
      list.forEach(function (it) { if (it.top) it.top(); });
      drawWeather(g, L, now, still);
      // render the next season's terrain ahead of time, off the frame that needs it
      var nextK = (SEA.b + 1) % 4;
      if (!R.grounds[nextK] && !R.warming) { R.warming = true; setTimeout(function () { if (R.L === L && R.grounds && !R.grounds[nextK]) R.grounds[nextK] = renderGround(L, nextK); R.warming = false; }, 300); }

      // ---- camera and blit
      var cam = camera(L, now, still), z = cam.z, ox = cam.ox, oy = cam.oy;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
      ctx.fillStyle = tok.bg; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(R.frame, 0, 0, L.w, L.h, ox, oy, L.w * z, L.h * z);
      var ds = ctx.canvas.dataset;
      if (ds) {
        ds.pxScale = String(L.s); ds.pxZoom = String(Math.round(z * 100) / 100); ds.pxMode = L.mode; ds.pxFits = L.mode === 'field' ? '1' : '0';
        ds.pxField = L.w + 'x' + L.h + ' ' + L.orient; ds.pxPack = 'village';
        ds.pxTravel = String(nTravel); ds.pxProtest = String(nProtest); ds.pxShown = String(nShown); ds.pxSample = String(R.sampleN); ds.pxMoves = String(R.moves);
        ds.pxFallen = String(s.nations.filter(function (n) { return n.alive === false; }).length);
      }

      // ---- overlays in CSS px
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      function toCss(wx, wy) { return [(ox + wx * z) / dpr, (oy + wy * z) / dpr]; }
      var zoomed = Math.abs(z - L.s) > 0.01 || L.mode !== 'field';
      R.lastBoxes = { tags: [], hud: null, dial: null };
      s.nations.forEach(function (n, i) {
        var P = L.towns[n.id]; if (!P) return;
        var p = toCss(P.cx, P.y + PLACES['gate.out'][1] - 4);
        if (p[0] < -40 || p[0] > W + 40 || p[1] < 0 || p[1] > H + 8) return;
        R.lastBoxes.tags.push(nameTag(ctx, n, i, p, tok, W, H, z / dpr));
      });
      tensions.forEach(function (tn) {
        if (tn.t < 35) return;
        var p = toCss(tn.x, tn.y), col = tn.t >= 70 ? tok.crit : tok.warn, label = (W < 520 ? '' : 'TENSION ') + Math.round(tn.t);
        ctx.font = '600 9.5px "IBM Plex Mono", monospace';
        var w = ctx.measureText(label).width + 10;
        ctx.globalAlpha = 0.92; ctx.fillStyle = tok.bg; rr(ctx, p[0] - w / 2, p[1] - 7.5, w, 15, 4); ctx.fill();
        ctx.globalAlpha = 1; ctx.lineWidth = 1; ctx.strokeStyle = col; ctx.stroke();
        ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, p[0], p[1] + 0.5);
      });
      if (showCom) {
        var cp = toCss(Cm.x, Cm.y + Cm.r + 6);
        ctx.font = '600 9.5px "IBM Plex Mono", monospace';
        var ct = 'SHARED FOREST ' + Math.round(comRatio * 100) + '%', cw = ctx.measureText(ct).width + 10;
        ctx.globalAlpha = 0.86; ctx.fillStyle = 'rgba(14,18,24,0.82)'; rr(ctx, cp[0] - cw / 2, cp[1] - 7, cw, 15, 4); ctx.fill(); ctx.globalAlpha = 1;
        ctx.fillStyle = comRatio < 0.25 ? tok.crit : '#e8ecf2'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ct, cp[0], cp[1] + 0.5);
      }
      homeLabels(ctx, s, L, toCss, now, still, W, H);
      ctx.font = '500 10px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      labels.slice(0, 8).forEach(function (l) {
        var p = toCss(l.x, l.y), w = ctx.measureText(l.name).width + 10;
        ctx.globalAlpha = 0.92; ctx.fillStyle = tok.surface; rr(ctx, p[0] - w / 2, p[1] - 15, w, 14, 3); ctx.fill();
        ctx.globalAlpha = 1; ctx.lineWidth = 1; ctx.strokeStyle = l.mine ? tok.signal : tok.line2; ctx.stroke();
        ctx.fillStyle = l.mine ? tok.signal : tok.text; ctx.fillText(l.name, p[0], p[1] - 7.5);
      });
      var keepP = [];
      R.pings.forEach(function (p) {
        var f = (now - p.t0) / 1800, P = L.towns[p.nid]; if (f >= 1 || !P || still) return; keepP.push(p);
        ctx.globalAlpha = 0.8 * (1 - f); ctx.strokeStyle = tok.signal; ctx.lineWidth = 2;
        var a = toCss(P.x - f * 8, P.y - 14 - f * 8), b = toCss(P.x + BOX_W + f * 8, P.y + BOX_H + f * 8);
        rr(ctx, a[0], a[1], b[0] - a[0], b[1] - a[1], 8); ctx.stroke(); ctx.globalAlpha = 1;
      });
      R.pings = keepP;
      for (var tid in R.tags) {
        var tg = R.tags[tid], age = now - tg.t0;
        if (age > TAG_MS) { delete R.tags[tid]; continue; }
        var aw = tid === '__commons' ? [Cm.x, Cm.y - Cm.r] : (L.towns[tid] ? [L.towns[tid].x + PLACES.hall[0], L.towns[tid].y - 12 - (R.scenes && R.scenes.persist(tid).board ? 18 : 0)] : null);
        if (!aw) continue;
        var tp = toCss(aw[0], aw[1]);
        if (zoomed && (tp[0] < 0 || tp[0] > W || tp[1] < 0 || tp[1] > H)) continue;
        drawTag(ctx, tg, tp, age, still, tok, W, R.hudBox0);
      }
      if (R.scenes) R.scenes.overlay(ctx, toCss, now, W, z / dpr, R.hudBox0);
      var hudBox = drawHud(ctx, s, L, tok, W, H, dpr, toCss);
      if (R.scenes && R.scenes.drawBanner) R.scenes.drawBanner(ctx, now, W, H, !!L.story);   // the LAW #n card sits above the HUD
      R.hudH = hudBox ? hudBox[3] : 0;
      R.lastBoxes.hud = hudBox; R.hudBox0 = hudBox;
      if (cfgW.escalation) {
        var r0 = W < 480 ? 19 : 23, D = { x: W - r0 - 14, y: H - 52 - (L.story ? 18 : 0), r: r0 };
        ctx.globalAlpha = 0.85; ctx.fillStyle = 'rgba(14,18,24,0.82)'; rr(ctx, D.x - D.r - 7, D.y - D.r - 7, D.r * 2 + 14, D.r + 40, 8); ctx.fill(); ctx.globalAlpha = 1;
        try { env.vector.drawDial(num(s.doomsday, 0), D); } catch (e) { /* ignore */ }
        R.lastBoxes.dial = [D.x - D.r - 7, D.y - D.r - 7, D.x + D.r + 7, D.y + 33];
      }
      if (L.story) frameCorners(ctx, W, H, s);
      return true;
    };

    // ---------------------------------------------------------------- camera
    // the last camera used (centre in art px + zoom), so a close-up can move on from wherever the camera is
    function camera(L, now, still) {
      var c = camera0(L, now, still);
      R.lastCam = { z: c.z, cx: (L.devW / 2 - c.ox) / c.z, cy: (L.devH / 2 - c.oy) / c.z };
      return c;
    }
    function camera0(L, now, still) {
      var base = { z: L.s, ox: L.ox, oy: L.oy };
      if (L.mode === 'pan') {
        var id0 = L.focus && L.towns[L.focus] ? L.focus : L.order[0], T0 = L.towns[id0];
        var cx = clamp(T0.cx, L.devW / 2 / L.s, L.w - L.devW / 2 / L.s), cy = clamp(T0.cy, L.devH / 2 / L.s, L.h - L.devH / 2 / L.s);
        base = { z: L.s, ox: Math.round(L.devW / 2 - cx * L.s), oy: Math.round(L.devH / 2 - cy * L.s) };
      }
      // a held view (R.holdView): the resting camera sits on one town at a fixed whole-number zoom instead of the whole field
      var hv = R.hold && L.towns[R.hold.nid] ? R.hold : null;
      if (hv) {
        var TH = L.towns[hv.nid], zh = hv.z, hcy = TH.cy - 12 - (L.story ? (R.hudH || 0) * L.dpr / 2 / zh : 0);
        var hcx = clamp(TH.cx, L.devW / 2 / zh, Math.max(L.devW / 2 / zh, L.w - L.devW / 2 / zh)); hcy = clamp(hcy, L.devH / 2 / zh, Math.max(L.devH / 2 / zh, L.h - L.devH / 2 / zh));
        base = { z: zh, ox: Math.round(L.devW / 2 - hcx * zh), oy: Math.round(L.devH / 2 - hcy * zh) };
      }
      var cn = R.cine;
      if (!cn || still || !L.towns[cn.nid]) { R.cine = null; return base; }
      var cin = cn.inMs || CINE_IN, cout = cn.outMs || CINE_OUT;
      var hold = cn.hold || CINE_HOLD, tt = now - cn.t0, total = cin + hold + cout;
      if (tt >= total) { R.cine = null; return base; }
      var P = L.towns[cn.nid];
      // the closest whole-number zoom that still shows the whole town core and its flag
      var bz = base.z || L.s, zt = cn.z ? Math.max(bz, cn.z) : Math.max(bz + 1, Math.floor(Math.min(L.devW / 150, L.devH / 132)));
      var e = tt < cin ? tt / cin : tt < cin + hold ? 1 : 1 - (tt - cin - hold) / cout;
      e = ease(clamp(e, 0, 1));
      // smooth in-between zoom; whole numbers while holding, so the art stays crisp
      // easing in from where the camera was (from: 'current'), else from the resting view; easing out always to the rest
      var fr = cn.from && tt < cin ? cn.from : null, fz = fr ? fr.z : bz;
      var z = e >= 1 ? zt : fz + (zt - fz) * e;
      var fcx = fr ? fr.cx : (L.devW / 2 - base.ox) / bz, fcy = fr ? fr.cy : (L.devH / 2 - base.oy) / bz;
      var tcx = cn.focus ? cn.focus.x : P.cx, tcy = cn.focus ? cn.focus.y : P.cy - 12;
      // in Story mode the HUD covers the top of the frame: show the town a little lower
      if (L.story) tcy -= (R.hudH || 0) * L.dpr / 2 / zt;
      // keep the view inside the field
      var hw = L.devW / 2 / zt, hh = L.devH / 2 / zt;
      tcx = clamp(tcx, hw, Math.max(hw, L.w - hw)); tcy = clamp(tcy, hh, Math.max(hh, L.h - hh));
      var cx2 = fcx + (tcx - fcx) * e, cy2 = fcy + (tcy - fcy) * e;
      return { z: z, ox: Math.round(L.devW / 2 - cx2 * z), oy: Math.round(L.devH / 2 - cy2 * z) };
    }

    // ---------------------------------------------------------------- overlays
    function nameTag(ctx, n, i, p, tok, W, H, zr) {
      var dead = n.alive === false, col = dead ? '#7a7c84' : natColor(n, i), ink = lum(col) > 0.55 ? '#16120a' : '#fff8ea';
      var fs = clamp(Math.round(10.5 * Math.sqrt(Math.max(1, zr / 1.5))), 10, 14), name = n.name || n.id, es = Math.round(fs + 1);
      ctx.save();
      ctx.font = '700 ' + fs + 'px "Bricolage Grotesque", "IBM Plex Sans", sans-serif';
      var w = Math.ceil(ctx.measureText(name).width) + es + 16, h = fs + 7, x = clamp(p[0] - w / 2, 2, W - w - 2), y = clamp(p[1] - h / 2, 2, H - h - 2);
      ctx.fillStyle = col; rr(ctx, x, y, w, h, h / 2); ctx.fill();
      ctx.strokeStyle = 'rgba(10,12,18,0.55)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = 'rgba(14, 18, 28, 0.82)'; ctx.beginPath(); ctx.arc(x + 4 + es / 2 + 1, y + h / 2, es / 2 + 1.5, 0, Math.PI * 2); ctx.fill();
      if (PM.drawEmblem) PM.drawEmblem(ctx, emblemOf(n), x + 5, y + (h - es) / 2, es);
      ctx.fillStyle = ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(name, x + es + 10, y + h / 2 + 0.5);
      if (dead) { ctx.strokeStyle = tok.crit; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + es + 8, y + h / 2); ctx.lineTo(x + w - 4, y + h / 2); ctx.stroke(); }
      ctx.restore();
      return [x, y, x + w, y + h];
    }
    function lum(hex) { var n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; }
    // avoid: a box [x0, y0, x1, y1] the tag must not sit under (the HUD panel); the tag slides right of it, or below
    function drawTag(ctx, tg, p, age, still, tok, W, avoid) {
      var a = still ? 1 : age < 180 ? age / 180 : age > TAG_MS - 400 ? 1 - (age - TAG_MS + 400) / 400 : 1, rise = still ? 0 : Math.min(1, age / 220) * 6;
      var col = tg.sev >= 3 ? tok.crit : tg.sev === 2 ? tok.warn : '#e8ecf2';
      ctx.save(); ctx.globalAlpha = clamp(a, 0, 1);
      var fs = W < 520 ? 10.5 : 11.5;
      ctx.font = '700 ' + fs + 'px "IBM Plex Mono", monospace';
      var w = ctx.measureText(tg.text).width + 14, h = fs + 9, x = clamp(p[0] - w / 2, 2, W - w - 2), y = p[1] - h - rise, px = p[0], py = y + h;
      if (avoid && x < avoid[2] + 3 && x + w > avoid[0] - 3 && y < avoid[3] + 3 && y + h > avoid[1] - 3) {
        if (avoid[2] + 8 + w <= W - 2) x = avoid[2] + 8; else y = avoid[3] + 8;
      }
      ctx.fillStyle = 'rgba(16,14,14,0.9)'; rr(ctx, x, y, w, h, 4); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.stroke();
      if (px > x + 5 && px < x + w - 5 && py === y + h) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(px - 4, y + h); ctx.lineTo(px + 4, y + h); ctx.lineTo(px, y + h + 5); ctx.closePath(); ctx.fill(); }
      else { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x + 6, y + h); ctx.lineTo(x + 14, y + h); ctx.lineTo(x + 8, y + h + 5); ctx.closePath(); ctx.fill(); }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tg.text, x + w / 2, y + h / 2 + 0.5);
      ctx.restore();
    }
    // "1,620 DAYS" over the richest home and "64 DAYS" over the poorest, while an inequality scene plays
    function homeLabels(ctx, s, L, toCss, now, still, W, H) {
      R.labels = R.labels.filter(function (l) { return now - l.t0 < l.dur; });
      var force = (function () { try { return new URLSearchParams(window.location.search).get('labels'); } catch (e) { return null; } })();
      var list = R.labels.slice();
      if (force) natList().forEach(function (n) { if (L.towns[n.id]) list.push({ nid: n.id, t0: now - 1000, dur: 1e9 }); });
      var done = {};
      list.forEach(function (lb) {
        if (done[lb.nid]) return; done[lb.nid] = 1;
        if (R.cine && R.cine.nid !== lb.nid) return;
        var T = R.towns[lb.nid], lots = L.lots[lb.nid] || [];
        if (!T || !T.hh || !T.hh.length) return;
        var rich = 0, poor = T.hh.length - 1;
        [[rich, '#7cf08a'], [poor, '#ff6a5a']].forEach(function (q, j) {
          var hh = T.hh[q[0]], lot = lots[q[0]];
          if (!hh || !lot || (j === 1 && q[0] === 0)) return;
          var age = now - lb.t0, a = still ? 1 : clamp(Math.min(age / 300, (lb.dur - age) / 400), 0, 1);
          var p = toCss(lot.x, lot.y - 22), text = hh.days.toLocaleString('en-US') + ' DAYS';
          if (p[0] < 0 || p[0] > W || p[1] < 0 || p[1] > H) return;
          ctx.save(); ctx.globalAlpha = a;
          ctx.font = '700 11px "IBM Plex Mono", monospace';
          var w = ctx.measureText(text).width + 12, h = 17, x = clamp(p[0] - w / 2, 2, W - w - 2), y = clamp(p[1] - h, 2, H - h - 2);
          ctx.fillStyle = 'rgba(10,16,12,0.9)'; rr(ctx, x, y, w, h, 3); ctx.fill();
          ctx.strokeStyle = q[1]; ctx.lineWidth = 1.2; ctx.stroke();
          ctx.fillStyle = q[1]; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x + w / 2, y + h / 2 + 0.5);
          // corner brackets on the home
          var b0 = toCss(lot.x - 9, lot.y - 18), b1 = toCss(lot.x + 9, lot.y + 2), k = 4;
          ctx.strokeStyle = q[1]; ctx.lineWidth = 1.5; ctx.beginPath();
          [[b0[0], b0[1], 1, 1], [b1[0], b0[1], -1, 1], [b0[0], b1[1], 1, -1], [b1[0], b1[1], -1, -1]].forEach(function (c) { ctx.moveTo(c[0], c[1] + c[3] * k); ctx.lineTo(c[0], c[1]); ctx.lineTo(c[0] + c[2] * k, c[1]); });
          ctx.stroke(); ctx.restore();
        });
      });
    }
    function frameCorners(ctx, W, H, s) {
      // letterbox frame corners and a stamp, as on a recorded clip
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.5; var m = 10, k = 12;
      ctx.beginPath();
      [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]].forEach(function (c) { ctx.moveTo(c[0], c[1] + c[3] * k); ctx.lineTo(c[0], c[1]); ctx.lineTo(c[0] + c[2] * k, c[1]); });
      ctx.stroke();
      ctx.font = '500 9px "IBM Plex Mono", monospace'; ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left'; ctx.fillText('ROUND ' + num(s.round, 0) + ' / ' + natList().length + ' NATIONS', m + 6, H - m - 4);
      ctx.restore();
    }
    var ICON = { welfare: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'], trust: ['#######', '#######', '#.###.#', '.#####.', '.#####.', '..###..', '...#...'], corruption: ['#######', '##...##', '#.#.#.#', '#..#..#', '#.....#', '#######'] };
    function icon(ctx, id, x, y, color) { var bm = ICON[id]; ctx.fillStyle = color; for (var r = 0; r < bm.length; r++) for (var c = 0; c < bm[r].length; c++) if (bm[r].charAt(c) === '#') ctx.fillRect(x + c, y + r, 1, 1); }
    function fit(ctx, text, maxW) { text = String(text); if (maxW <= 8) return ''; if (ctx.measureText(text).width <= maxW) return text; while (text.length > 1 && ctx.measureText(text + '.').width > maxW) text = text.slice(0, -1); return text + '.'; }
    // The Ori-style panel: "YEAR 2 · AUTUMN", people, houses, fields, trees, laws, then one row per nation
    function drawHud(ctx, s, L, tok, W, H, dpr, toCss) {
      var ns = s.nations, people = 0, houses = 0, fields = 0;
      ns.forEach(function (n) { if (n.alive === false) return; people += (n.citizens || []).length; var T = R.towns[n.id]; if (T) { houses += T.built || 0; fields += T.fieldsOn || 0; } });
      var F = R.forest, standing = 0;
      if (F) for (var r0 = 0; r0 < F.shown; r0++) if (!F.cut[r0]) standing++;
      var trees = (L.treeCount || 0) + standing, sk = shownSeason(s);
      var small = W < 420 || !!L.story, compact = H < 400 && !L.story, pad = L.story ? 7 : 9, rowH = L.story ? 11.5 : small ? 13 : 14, fs = L.story ? 9 : small ? 10 : 11;
      var w = L.story ? 162 : small ? 186 : 214, natRows = compact ? 0 : ns.length, h = pad * 2 + 18 + rowH * 3 + 8 + natRows * (rowH + 1);
      // the corner that covers the least of the towns
      var best = null;
      [[8, 8], [W - w - 8, 8], [8, H - h - 30], [W - w - 8, H - h - 30]].forEach(function (c) {
        var cover = 0;
        L.order.forEach(function (id) { var T = L.towns[id], a = toCss(T.x, T.y - 16), b = toCss(T.x + BOX_W, T.y + BOX_H); cover += Math.max(0, Math.min(b[0], c[0] + w) - Math.max(a[0], c[0])) * Math.max(0, Math.min(b[1], c[1] + h) - Math.max(a[1], c[1])); });
        if (!best || cover < best.cover - 40) best = { cover: cover, x: c[0], y: c[1] };
      });
      var x = best.x, y = best.y;
      if (L.story) { x = 8; y = 8; }
      ctx.save();
      ctx.globalAlpha = 0.86; ctx.fillStyle = '#10141c'; rr(ctx, x, y, w, h, 7); ctx.fill(); ctx.globalAlpha = 1;
      ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      ctx.font = '700 ' + (fs + 3) + 'px "IBM Plex Mono", monospace'; ctx.fillStyle = '#f4f6fa';
      ctx.fillText('YEAR ' + num(s.year, 1) + ' · ' + SEASON_NAMES[sk], x + pad, y + pad + 7);
      ctx.fillStyle = SEASON_DOT[sk]; ctx.beginPath(); ctx.arc(x + w - pad - 4, y + pad + 7, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.font = '500 ' + fs + 'px "IBM Plex Mono", monospace';
      var y0 = y + pad + 18 + rowH / 2 + 2, col2 = x + pad + (w - pad * 2) / 2 + 2;
      function kv(k, v, xx, yy, color) { ctx.fillStyle = color || '#c9d0dc'; ctx.fillText(k + ' ' + v, xx, yy); }
      kv('PEOPLE', people.toLocaleString('en-US'), x + pad, y0); kv('HOUSES', houses, col2, y0);
      kv('FIELDS', fields, x + pad, y0 + rowH); kv('TREES', trees.toLocaleString('en-US'), col2, y0 + rowH);
      kv('LAWS', R.laws, x + pad, y0 + rowH * 2, '#f0a840');
      var ny = y0 + rowH * 3 + 2;
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x + pad, ny - rowH / 2 + 1, w - pad * 2, 1);
      var barW = L.story ? 10 : small ? 12 : 15, gap = 3, bx0 = x + w - pad - 3 * barW - 2 * gap;
      if (!compact) ns.forEach(function (n, i) {
        var dead = n.alive === false, cy = ny + 4 + i * (rowH + 1) + rowH / 2 - 2, col = dead ? '#7a7c84' : natColor(n, i), cs = rowH - 3;
        if (L.focus && n.id === L.focus) { ctx.globalAlpha = 0.22; ctx.fillStyle = col; rr(ctx, x + 4, cy - rowH / 2, w - 8, rowH, 3); ctx.fill(); ctx.globalAlpha = 1; }
        ctx.fillStyle = col; rr(ctx, x + pad, cy - cs / 2, cs, cs, 2.5); ctx.fill();
        if (PM.drawEmblem) { ctx.fillStyle = 'rgba(14,18,28,0.55)'; rr(ctx, x + pad + 1.5, cy - cs / 2 + 1.5, cs - 3, cs - 3, 2); ctx.fill(); PM.drawEmblem(ctx, emblemOf(n), x + pad + 2, cy - cs / 2 + 2, cs - 4); }
        ctx.font = '600 ' + fs + 'px "IBM Plex Mono", monospace'; ctx.fillStyle = dead ? '#6a7080' : '#e8ecf2';
        ctx.fillText(fit(ctx, (n.name || n.id).toUpperCase(), bx0 - (x + pad + cs + 6) - 4), x + pad + cs + 6, cy + 0.5);
        ['welfare', 'trust', 'corruption'].forEach(function (id, k) {
          var v = dead ? 0 : clamp(num((n.metrics || {})[id], 0) / 100, 0, 1), bx = bx0 + k * (barW + gap);
          ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(bx, cy - 2, barW, 4);
          ctx.fillStyle = id === 'corruption' ? '#ff8a6a' : '#cfe8ff'; ctx.fillRect(bx, cy - 2, Math.max(1, Math.round(barW * v)), 4);
        });
      });
      // bar legend icons above the bar columns
      if (!compact) ['welfare', 'trust', 'corruption'].forEach(function (id, k) { icon(ctx, id, bx0 + k * (barW + gap) + Math.floor((barW - 7) / 2), ny - 3, 'rgba(220,226,236,0.55)'); });
      ctx.restore();
      return [x, y, x + w, y + h];
    }

    // geometry for tests, the recorder and tuning (CSS px at the whole-field camera)
    try { window.__pixDebug = function () { return R.debug(); }; } catch (e) { /* ignore */ }
    // hold the resting camera on one town at a whole-number zoom (z), for single-town clips; holdView(null) frees it.
    // Event close-ups still zoom in from there and come back to it.
    R.holdView = function (nid, z) { R.hold = nid ? { nid: nid, z: Math.max(1, Math.round(z || 3)) } : null; return true; };
    try { window.__pixHold = function (nid, z) { return R.holdView(nid, z); }; } catch (e) { /* ignore */ }
    R.debug = function () {
      var L = R.L; if (!L) return null;
      var d = L.dpr, f = function (x, y, w, h) { return [(L.ox + x * L.s) / d, (L.oy + y * L.s) / d, (L.ox + (x + w) * L.s) / d, (L.oy + (y + h) * L.s) / d]; };
      var towns = L.order.map(function (id) { var t = L.towns[id]; return { id: id, box: f(t.x, t.y - 14, BOX_W, BOX_H + 14), flagTop: f(t.x + PLACES.flag[0], t.y + PLACES.flag[1] - 26, 1, 1)[1], homes: (R.towns[id] || {}).built || 0, lots: (L.lots[id] || []).length, fields: (L.fields[id] || []).length }; });
      return { pack: 'village', s: L.s, mode: L.mode, orient: L.orient, field: f(0, 0, L.w, L.h), fieldArt: [L.w, L.h], towns: towns, forest: f(L.commons.x - L.commons.r, L.commons.y - L.commons.r, L.commons.r * 2, L.commons.r * 2),
        trees: L.treeCount, forestTrees: L.forest.length, river: !!L.river, bridges: L.bridges.length, roads: L.roads.length, sampleN: R.sampleN, boxes: R.lastBoxes, agents: Object.keys(R.agents).length,
        travellers: Object.keys(R.agents).filter(function (k) { return R.agents[k].travel; }).length, cutters: R.forest ? R.forest.jobs.length : 0, season: SEA };
    };
    return R;
  }

  window.VillagePack = {
    build: function () { return VA.build(); },
    create: create
  };
})();
