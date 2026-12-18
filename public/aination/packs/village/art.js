/* AI Nation: village pack art. Every sprite is drawn here by code: no image files, no licensed art.
 *
 * VillageArt.build() -> { json, img } in the same atlas format pixelmap.js and scenes.js read:
 *   json.frames  { name: [x, y, w, h] }     json.anims { name: { frames: [...], fps, durs? } }
 *   json.anchors { name: [ax, ay] }         json.charAnchor [ax, ay] for 'ch.*' frames
 *   img          a canvas holding every sprite
 * It holds the cast (citizens, governors, police, soldiers, judges, press, inspectors, investors, builders,
 * farmers, woodcutters) with 15 animations in 4 directions, speech-bubble emotes, vehicles, props and effects.
 *
 * VillageArt.building(kind, opts) -> canvas   sprite-stacked buildings: each is a small voxel model drawn as
 *   flat slices stacked one pixel apart (the "sprite stacking" look), lit from the top left, outlined, with
 *   a drop shadow. opts: roof colour, snow, build stage (only the lowest slices, for the build animation),
 *   grey (empty) or ruin. Cached by key.
 * VillageArt.tree(kind, variant, season), .field(season, growth, variant), .misc(name, season)  small 2D sprites.
 *
 * All drawing is deterministic (hash-seeded), so the same world always looks the same.
 */
(function () {
  'use strict';

  function hash(s) { s = String(s); var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function mulberry(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function C(hex) { var n = parseInt(hex.replace('#', ''), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function mix(a, b, t) { return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)]; }
  function mul(a, f) { return [Math.min(255, Math.round(a[0] * f)), Math.min(255, Math.round(a[1] * f)), Math.min(255, Math.round(a[2] * f))]; }
  function hex(c) { return '#' + ((1 << 24) | (c[0] << 16) | (c[1] << 8) | c[2]).toString(16).slice(1); }
  var WHITE = [255, 255, 255], BLACK = [0, 0, 0];

  // ------------------------------------------------------------------ pixel buffer
  function Buf(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); }
  Buf.prototype.set = function (x, y, c, a) {
    x |= 0; y |= 0;
    if (!c || x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    var i = (y * this.w + x) * 4, d = this.d;
    if (a == null || a >= 1) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; return; }
    var ea = d[i + 3] / 255, na = a + ea * (1 - a);
    if (na <= 0) return;
    d[i] = (c[0] * a + d[i] * ea * (1 - a)) / na; d[i + 1] = (c[1] * a + d[i + 1] * ea * (1 - a)) / na; d[i + 2] = (c[2] * a + d[i + 2] * ea * (1 - a)) / na; d[i + 3] = na * 255;
  };
  Buf.prototype.get = function (x, y) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null; var i = (y * this.w + x) * 4; return this.d[i + 3] ? [this.d[i], this.d[i + 1], this.d[i + 2], this.d[i + 3]] : null; };
  Buf.prototype.alpha = function (x, y) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0; return this.d[(y * this.w + x) * 4 + 3]; };
  Buf.prototype.rect = function (x, y, w, h, c, a) { for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) this.set(x + i, y + j, c, a); };
  Buf.prototype.canvas = function () {
    var cv = document.createElement('canvas'); cv.width = this.w; cv.height = this.h;
    if (this.w && this.h) cv.getContext('2d').putImageData(new ImageData(this.d, this.w, this.h), 0, 0);
    return cv;
  };
  // a dark outline around the opaque shape (not over pixels already set, e.g. a shadow)
  function outline(b, col, onlyEmpty) {
    var add = [];
    for (var y = 0; y < b.h; y++) for (var x = 0; x < b.w; x++) {
      var a = b.alpha(x, y);
      if (a === 255) continue;
      if (onlyEmpty && a) continue;
      var n = 0, src = null;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { if (b.alpha(x + d[0], y + d[1]) === 255 && !b.isShadow(x + d[0], y + d[1])) { n++; src = src || b.get(x + d[0], y + d[1]); } });
      if (n) add.push([x, y, src]);
    }
    add.forEach(function (p) { b.set(p[0], p[1], col || mix(mul(p[2], 0.42), [30, 22, 34], 0.45)); });
  }
  Buf.prototype.isShadow = function (x, y) { return this.sh && this.sh[y * this.w + x]; };
  // ASCII sprite: rows of characters, '.' transparent, others looked up in pal
  function ascii(rows, pal) {
    var b = new Buf(rows[0].length, rows.length);
    for (var y = 0; y < rows.length; y++) for (var x = 0; x < rows[y].length; x++) { var ch = rows[y].charAt(x); if (ch !== '.' && pal[ch]) b.set(x, y, pal[ch]); }
    return b;
  }
  function flipH(b) { var o = new Buf(b.w, b.h); for (var y = 0; y < b.h; y++) for (var x = 0; x < b.w; x++) { var i = (y * b.w + x) * 4, j = (y * b.w + (b.w - 1 - x)) * 4; for (var k = 0; k < 4; k++) o.d[j + k] = b.d[i + k]; } return o; }

  // ------------------------------------------------------------------ palette
  var PAL = {
    out: [44, 34, 40], shoe: [46, 36, 34], gold: C('#f2c13d'), goldL: C('#ffe58a'), metal: C('#a9b2c0'), metalD: C('#6b7484'),
    skin: [C('#f2c9a0'), C('#e0aa7c'), C('#b9845a'), C('#8a5a3c')],
    hair: [C('#3a2a22'), C('#6b4428'), C('#a8743a'), C('#e2c27c'), C('#26242a'), C('#8e3a24'), C('#cfcac2')],
    wood: C('#8a5a34'), woodL: C('#b07a48'), woodD: C('#5e3c24'),
    stone: C('#b8b2a8'), stoneL: C('#d8d2c6'), stoneD: C('#8a847c'),
    plaster: C('#efe2c8'), plasterD: C('#cdbb9a'), brick: C('#b4563c'), brickD: C('#86402e'),
    thatch: C('#c9a25a'), thatchL: C('#e0bd74'), thatchD: C('#9a7438'),
    glass: C('#8fc0de'), glassD: C('#5d8fb4'), lit: C('#ffd97a'), door: C('#6a4026'), doorD: C('#4a2a18'),
    snow: C('#f4f7fb'), snowS: C('#d6e2f0'), concrete: C('#a7a9ad'), concreteD: C('#808389'), concreteL: C('#c6c8cc')
  };

  // ------------------------------------------------------------------ the cast
  // shirt, shirt shade, pants, hair, skin index, hat, tool for 'hit', extras
  var CAST = {
    w1: { shirt: '#4f7fbf', pants: '#4a3f36', hair: 0, skin: 0 },
    w2: { shirt: '#b0583e', pants: '#3e4458', hair: 1, skin: 1 },
    w3: { shirt: '#5e8f56', pants: '#4a3f36', hair: 2, skin: 0, hat: 'cap', hatC: '#d0a940', tool: 'hammer' },
    w4: { shirt: '#c2ab78', pants: '#5a4a3a', hair: 4, skin: 2 },
    w5: { shirt: '#8a62a8', pants: '#3a3a48', hair: 5, skin: 1, hat: 'beanie', hatC: '#c84a3a' },
    w6: { shirt: '#d8d2c8', pants: '#3e5a8a', hair: 3, skin: 0 },
    w7: { shirt: '#f08a2c', pants: '#45474f', hair: 1, skin: 1, hat: 'hard', hatC: '#f6d23c', tool: 'hammer', vest: true },
    o1: { shirt: '#3e7a5a', pants: '#2e2e36', hair: 0, skin: 1, hat: 'bowler', hatC: '#3a2c24', vest: true },
    o2: { shirt: '#8e3446', pants: '#2e2e36', hair: 2, skin: 0 },
    o3: { shirt: '#2f4c86', pants: '#2a2a32', hair: 6, skin: 2, tie: '#e8c64a' },
    e1: { shirt: '#2a2a36', pants: '#1e1e26', hair: 4, skin: 0, hat: 'top', hatC: '#141418', chain: true, tie: '#c8343e' },
    e2: { shirt: '#7a3a86', pants: '#7a3a86', hair: 3, skin: 0, hat: 'wide', hatC: '#4a2050', robe: true, chain: true },
    gai: { shirt: '#5a6a86', pants: '#4a5468', robot: true, tool: 'hammer' },
    gper: { shirt: '#30364c', pants: '#22252f', hair: 0, skin: 1, tie: '#d83a3a' },
    gyou: { shirt: '#5c3c8a', pants: '#2a2236', hair: 2, skin: 0, tie: '#f2c13d' },
    pol: { shirt: '#2c4688', pants: '#1f2a4a', hair: 0, skin: 1, hat: 'police', hatC: '#1c2850', tool: 'baton', badge: true },
    sol: { shirt: '#5f6c3a', pants: '#4a5430', hair: 0, skin: 2, hat: 'helmet', hatC: '#4c5830', tool: 'hammer' },
    jud: { shirt: '#26232c', pants: '#26232c', hair: 6, skin: 0, hat: 'wig', hatC: '#f2f0ea', robe: true },
    prs: { shirt: '#c9ad78', pants: '#46424a', hair: 1, skin: 1, hat: 'cap', hatC: '#e8e6e0', badge: true },
    ins: { shirt: '#9a7a50', pants: '#3e362c', hair: 4, skin: 0, hat: 'fedora', hatC: '#5a4432', robe: true },
    inv: { shirt: '#7a8090', pants: '#3a3e48', hair: 6, skin: 0, tie: '#3a6ad8', brief: true },
    far: { shirt: '#d8cba0', pants: '#5a6a8a', hair: 1, skin: 2, hat: 'straw', hatC: '#e6c66a', tool: 'hoe' },
    cut: { shirt: '#b83a30', pants: '#3e3a36', hair: 5, skin: 1, hat: 'beanie', hatC: '#3a5a3a', tool: 'axe', plaid: true }
  };
  var ANIMS = { idle: [2, 2], walk: [4, 8], gift: [3, 6], pickup: [3, 6], lift: [2, 4], throw: [3, 8], hit: [4, 8], punch: [4, 8], hurt: [2, 6],
    grabgun: [2, 4], gunidle: [2, 2], shoot: [2, 8], phone: [2, 3], read: [2, 2], sit: [2, 2] };
  var DIRS = ['down', 'up', 'left', 'right'];
  var CW = 13, CH = 14, CX = 6, CY = 12;   // character frame, feet point

  function castCols(K) {
    var shirt = C(K.shirt);
    return {
      shirt: shirt, shirtD: mul(shirt, 0.74), shirtL: mix(shirt, WHITE, 0.18), pants: C(K.pants), pantsD: mul(C(K.pants), 0.8),
      skin: PAL.skin[K.skin || 0], skinD: mul(PAL.skin[K.skin || 0], 0.84), hair: PAL.hair[K.hair || 0], hat: K.hatC ? C(K.hatC) : null,
      hatD: K.hatC ? mul(C(K.hatC), 0.72) : null
    };
  }

  // One frame of one character. (X, Y) is the feet point in the buffer; +x is the way it faces for side views.
  function charFrame(b, X, Y, K, dir, anim, f) {
    var col = castCols(K), side = dir === 'left' || dir === 'right', up = dir === 'up', down = dir === 'down';
    var bob = 0, crouch = 0, lean = 0, legs = 'stand', arm = 'down', arm2 = 'down', tool = null, toolF = 0, item = null, pale = false;
    switch (anim) {
      case 'idle': break;
      case 'walk': legs = 'walk' + f; arm = f === 1 ? 'fwd' : f === 3 ? 'back' : 'down'; arm2 = f === 1 ? 'back' : f === 3 ? 'fwd' : 'down'; if (!side && (f === 1 || f === 3)) bob = -1; break;
      case 'gift': arm = f === 0 ? 'half' : 'out'; break;
      case 'pickup': crouch = f; arm = f ? 'low' : 'down'; arm2 = f ? 'low' : 'down'; break;
      case 'lift': arm = f ? 'up' : 'mid'; arm2 = arm; break;
      case 'throw': arm = ['back', 'high', 'out'][f]; lean = f === 0 ? -1 : f === 2 ? 1 : 0; break;
      case 'hit': tool = K.tool || 'hammer'; toolF = f; arm = 'tool'; if (f === 2) { crouch = 1; lean = 1; } break;
      case 'punch': arm = f % 2 ? 'out' : 'guard'; arm2 = 'guard'; lean = f % 2 ? 1 : 0; if (f === 3) { arm = 'guard'; arm2 = 'out'; } break;
      case 'hurt': lean = -1; pale = f === 0; arm = 'half'; arm2 = 'half'; break;
      case 'grabgun': arm = f ? 'gun' : 'low'; item = f ? 'gun' : null; break;
      case 'gunidle': arm = 'gun'; item = 'gun'; bob = f ? 0 : 0; break;
      case 'shoot': arm = 'gun'; item = f ? 'gun' : 'gunflash'; lean = f ? 0 : -1; break;
      case 'phone': arm = 'phone'; item = 'phone'; break;
      case 'read': arm = 'read'; arm2 = 'read'; item = 'paper'; bob = f ? 0 : 0; break;
      case 'sit': crouch = 2; legs = 'sit'; break;
    }
    var flip = dir === 'left';
    function P(dx, dy, c) { if (!c) return; if (pale) c = mix(c, WHITE, 0.55); b.set(X + (flip ? -dx : dx), Y + dy, c); }
    var by = bob + crouch;   // upper body offset (down = positive)
    var robe = K.robe;

    // ---- legs
    function legsDraw() {
      if (legs === 'sit') {
        if (side) { P(0, 0, col.pants); P(1, 0, col.pants); P(2, 0, PAL.shoe); }
        else { P(-1, 0, col.pants); P(1, 0, col.pants); }
        return;
      }
      if (robe) {
        // a long robe or dress to the ground, feet showing as they walk
        var w = side ? [-1, 0, 1] : [-1, 0, 1];
        w.forEach(function (x) { P(x, -1, x === 1 && !side ? col.shirtD : col.shirt); });
        if (legs === 'walk1' || legs === 'walk3') { P(side ? (legs === 'walk1' ? 1 : -1) : (legs === 'walk1' ? -1 : 1), 0, PAL.shoe); }
        else { P(side ? 0 : -1, 0, PAL.shoe); if (!side) P(1, 0, PAL.shoe); }
        return;
      }
      if (side) {
        if (legs === 'walk1' || legs === 'walk3') { P(-1, 0, PAL.shoe); P(1, 0, PAL.shoe); P(-1, -1, col.pantsD); P(1, -1, col.pants); P(0, -2, col.pants); }
        else { P(0, 0, PAL.shoe); P(1, 0, PAL.shoe); P(0, -1, col.pants); P(0, -2, col.pants); }
        return;
      }
      if (legs === 'walk1') { P(-1, -1, PAL.shoe); P(1, 0, PAL.shoe); P(1, -1, col.pants); P(-1, -2, col.pants); P(1, -2, col.pants); }
      else if (legs === 'walk3') { P(1, -1, PAL.shoe); P(-1, 0, PAL.shoe); P(-1, -1, col.pants); P(-1, -2, col.pants); P(1, -2, col.pants); }
      else { P(-1, 0, PAL.shoe); P(1, 0, PAL.shoe); P(-1, -1, col.pants); P(1, -1, col.pants); P(0, -2 + (bob < 0 ? 0 : 0), col.pants); }
    }
    // ---- torso rows -5..-2 (relative to by)
    function torso() {
      var t0 = -5 + by, lx = lean;
      for (var r = 0; r < 4; r++) {
        var y = t0 + r, l = r < 2 ? lx : 0;
        if (r === 3 && !robe) { P(-1 + l, y, col.pants); P(0 + l, y, col.pants); P(1 + l, y, col.pantsD); continue; }
        P(-1 + l, y, up ? col.shirtD : col.shirt); P(0 + l, y, col.shirt); P(1 + l, y, col.shirtD);
        if (K.plaid && (r + (side ? 1 : 0)) % 2 === 0) P(0 + l, y, mul(col.shirt, 0.6));
        if (K.vest && r < 2 && !up) { P(0 + l, y, side ? col.shirt : mix(col.shirt, WHITE, 0.5)); }
      }
      if (!up) {
        if (K.tie && !side) { P(0 + lx, t0, C(K.tie)); P(0 + lx, t0 + 1, C(K.tie)); }
        if (K.chain && !side) P(-1 + lx, t0 + 1, PAL.gold);
        if (K.badge && !side) P(-1 + lx, t0, PAL.gold);
        if (K.badge && side) P(1 + lx, t0, PAL.gold);
      }
      if (K.robot) { P(0 + lx, t0 + 1, up ? col.shirtD : C('#7fe0f0')); }
    }
    // ---- head rows -8..-6
    function head() {
      var h0 = -8 + by, l = lean;
      if (K.robot) {
        var m = PAL.metal, md = PAL.metalD, v = C('#5ff0ff');
        for (var yy = 0; yy < 3; yy++) for (var xx = -1; xx <= 1; xx++) P(xx + l, h0 + yy, xx === 1 ? md : m);
        if (down) { P(-1 + l, h0 + 1, v); P(0 + l, h0 + 1, v); P(1 + l, h0 + 1, v); }
        else if (side) { P(0 + l, h0 + 1, v); P(1 + l, h0 + 1, v); }
        P(0 + l, h0 - 1, md); P(0 + l, h0 - 2, C('#ff5a4a'));
        return;
      }
      var hair = col.hair, sk = col.skin, sd = col.skinD;
      if (up) { for (var y1 = 0; y1 < 3; y1++) for (var x1 = -1; x1 <= 1; x1++) P(x1 + l, h0 + y1, y1 === 2 && x1 === 0 ? mul(hair, 0.85) : hair); return; }
      if (side) {
        P(-1 + l, h0, hair); P(0 + l, h0, hair); P(1 + l, h0, hair);
        P(-1 + l, h0 + 1, hair); P(0 + l, h0 + 1, sk); P(1 + l, h0 + 1, sk); P(2 + l, h0 + 1, sd);
        P(-1 + l, h0 + 2, mul(hair, 0.85)); P(0 + l, h0 + 2, sk); P(1 + l, h0 + 2, sd);
        P(1 + l, h0 + 1, mix(sk, [40, 30, 30], 0.15));
        return;
      }
      P(-1 + l, h0, hair); P(0 + l, h0, hair); P(1 + l, h0, hair);
      P(-1 + l, h0 + 1, sk); P(0 + l, h0 + 1, sk); P(1 + l, h0 + 1, sd);
      P(-1 + l, h0 + 2, sk); P(0 + l, h0 + 2, sk); P(1 + l, h0 + 2, sd);
      if ((K.hair || 0) === 3 || (K.hair || 0) === 5) { P(-1 + l, h0 + 1, hair); }
    }
    function hat() {
      if (!K.hat) return;
      var h0 = -8 + by, l = lean, c = col.hat, cd = col.hatD;
      switch (K.hat) {
        case 'cap': P(-1 + l, h0, c); P(0 + l, h0, c); P(1 + l, h0, cd); P(-1 + l, h0 - 1, c); P(0 + l, h0 - 1, c); if (side) P(2 + l, h0, cd); else if (down) { P(-1 + l, h0 + 0, c); } break;
        case 'beanie': P(-1 + l, h0, c); P(0 + l, h0, c); P(1 + l, h0, cd); P(0 + l, h0 - 1, c); P(-1 + l, h0 - 1, cd); break;
        case 'hard': P(-1 + l, h0 - 1, c); P(0 + l, h0 - 1, c); P(1 + l, h0 - 1, cd); for (var x = -2; x <= 2; x++) P(x + l, h0, x === 2 ? cd : c); break;
        case 'straw': P(-1 + l, h0 - 1, c); P(0 + l, h0 - 1, c); P(1 + l, h0 - 1, cd); for (var x2 = -2; x2 <= 2; x2++) P(x2 + l, h0, x2 % 2 ? mix(c, WHITE, 0.2) : c); break;
        case 'helmet': P(-1 + l, h0 - 1, c); P(0 + l, h0 - 1, c); P(1 + l, h0 - 1, cd); for (var x3 = -2; x3 <= 2; x3++) P(x3 + l, h0, cd); break;
        case 'police': P(-1 + l, h0 - 1, c); P(0 + l, h0 - 1, PAL.gold); P(1 + l, h0 - 1, c); P(-1 + l, h0, cd); P(0 + l, h0, cd); P(1 + l, h0, cd); if (side) P(2 + l, h0, BLACK); break;
        case 'top': for (var y4 = -3; y4 <= -1; y4++) { P(-1 + l, h0 + y4, c); P(0 + l, h0 + y4, c); P(1 + l, h0 + y4, cd); } P(-1 + l, h0 - 1, C('#8a2a2a')); P(0 + l, h0 - 1, C('#8a2a2a')); for (var x4 = -2; x4 <= 2; x4++) P(x4 + l, h0, c); break;
        case 'bowler': P(-1 + l, h0 - 1, c); P(0 + l, h0 - 1, c); P(1 + l, h0 - 1, cd); for (var x5 = -2; x5 <= 2; x5++) P(x5 + l, h0, c); break;
        case 'fedora': P(-1 + l, h0 - 1, c); P(0 + l, h0 - 1, cd); P(1 + l, h0 - 1, c); for (var x6 = -2; x6 <= 2; x6++) P(x6 + l, h0, x6 === 0 ? mul(c, 0.6) : c); break;
        case 'wide': P(-1 + l, h0 - 1, c); P(0 + l, h0 - 1, c); P(1 + l, h0 - 1, cd); P(0 + l, h0 - 2, C('#e85a8a')); for (var x7 = -2; x7 <= 2; x7++) P(x7 + l, h0, c); break;
        case 'wig': for (var x8 = -1; x8 <= 1; x8++) P(x8 + l, h0 - 1, c); P(-2 + l, h0, c); P(2 + l, h0, c); P(-2 + l, h0 + 1, c); if (!side) P(2 + l, h0 + 1, c); P(-2 + l, h0 + 2, mul(c, 0.88)); break;
      }
    }
    // ---- arms: one helper per arm (front: +1 side, back: -1 side for down/up views)
    function armDraw(which, st) {
      var s = side ? 1 : which, base = -5 + by, sl = col.shirtD, hd = col.skin, l = lean;
      if (K.robot) { sl = PAL.metalD; hd = PAL.metal; }
      function A(pts) { pts.forEach(function (p, i) { P(p[0], p[1], i === pts.length - 1 ? hd : sl); }); }
      if (side) {
        switch (st) {
          case 'down': A([[0, base + 1], [0, base + 2], [0, base + 3]]); break;
          case 'fwd': A([[0, base + 1], [1, base + 2], [1, base + 3]]); break;
          case 'back': A([[0, base + 1], [-1, base + 2], [-1, base + 3]]); break;
          case 'half': A([[0, base + 1], [1, base + 2], [2, base + 2]]); break;
          case 'out': A([[1 + l, base + 1], [2 + l, base + 1], [3 + l, base + 1]]); break;
          case 'guard': A([[1, base + 1], [1, base + 2], [2, base + 1]]); break;
          case 'mid': A([[1, base + 1], [2, base], [2, base - 1]]); break;
          case 'up': A([[1, base], [1, base - 1], [1, base - 2], [1, base - 3]]); break;
          case 'high': A([[1, base], [2, base - 1], [3, base - 2]]); break;
          case 'back2': case 'back_': break;
          case 'low': A([[0, base + 1], [1, base + 2], [1, base + 3], [2, base + 4]]); break;
          case 'phone': A([[0, base + 1], [1, base], [1, base - 1]]); break;
          case 'read': A([[1, base + 1], [2, base + 2]]); break;
          case 'gun': A([[1, base + 1], [2, base + 1]]); break;
          case 'tool': break;
          default: A([[0, base + 1], [0, base + 2], [0, base + 3]]);
        }
        if (st === 'back' && anim === 'throw') { P(-1, base, sl); P(-2, base - 1, sl); P(-2, base - 2, hd); }
        return;
      }
      var x = 2 * s;
      switch (st) {
        case 'fwd': A([[x, base + 1], [x, base + 2]]); break;
        case 'back': A([[x, base + 1], [x, base + 2], [x, base + 3]]); break;
        case 'half': A([[x, base], [x + s, base - 1]]); break;
        case 'out': A([[x, base + 1], [x, base + 2], [x - s, base + 3]]); break;
        case 'guard': A([[x, base + 1], [x - s, base + 2]]); break;
        case 'mid': A([[x, base + 1], [x, base], [x, base - 1]]); break;
        case 'up': A([[x, base], [x, base - 1], [x, base - 2], [x, base - 3]]); break;
        case 'high': A([[x, base], [x, base - 1], [x + s, base - 2]]); break;
        case 'low': A([[x, base + 1], [x, base + 2], [x, base + 3], [x - s, base + 4]]); break;
        case 'phone': A([[x, base + 1], [x, base], [x, base - 1]]); break;
        case 'read': A([[x, base + 1], [x - s, base + 2]]); break;
        case 'gun': A([[x, base + 1], [x - s, base + 2]]); break;
        case 'tool': break;
        default: A([[x, base + 1], [x, base + 2], [x, base + 3]]);
      }
    }
    // ---- tools and items
    function toolDraw() {
      if (!tool) return;
      var base = -5 + by, hc = PAL.woodD, headC = tool === 'axe' ? C('#cfd6de') : tool === 'baton' ? C('#2a2a32') : tool === 'hoe' ? C('#8a8f96') : C('#7c8088');
      if (tool === 'baton') hc = C('#2a2a32');
      var sk = K.robot ? PAL.metal : col.skin, sl = K.robot ? PAL.metalD : col.shirtD;
      if (side) {
        // f0 raised behind the head, f1 overhead, f2 strike down in front, f3 recoil
        var poses = [
          { arm: [[0, base + 1], [-1, base], [-1, base - 1]], shaft: [[-2, base - 2], [-3, base - 3]], head: [[-4, base - 4], [-3, base - 4], [-4, base - 3]] },
          { arm: [[1, base], [1, base - 1], [1, base - 2]], shaft: [[1, base - 3], [1, base - 4]], head: [[0, base - 5], [1, base - 5], [2, base - 5]] },
          { arm: [[1, base + 1], [2, base + 2], [3, base + 2]], shaft: [[4, base + 3], [5, base + 4]], head: [[6, base + 4], [6, base + 5], [5, base + 5]] },
          { arm: [[1, base + 1], [2, base], [2, base - 1]], shaft: [[3, base - 2], [3, base - 3]], head: [[3, base - 4], [4, base - 4], [2, base - 4]] }
        ][toolF];
        poses.arm.forEach(function (p, i) { P(p[0], p[1], i === poses.arm.length - 1 ? sk : sl); });
        poses.shaft.forEach(function (p) { P(p[0], p[1], hc); });
        poses.head.forEach(function (p, i) { P(p[0], p[1], i === 0 && tool === 'axe' ? mul(headC, 0.7) : headC); });
        return;
      }
      var s = 1, x = 2;
      var pz = [
        { arm: [[x, base], [x, base - 1], [x, base - 2]], shaft: [[x, base - 3], [x, base - 4]], head: [[x - 1, base - 5], [x, base - 5], [x + 1, base - 5]] },
        { arm: [[x, base], [x, base - 1], [x, base - 2]], shaft: [[x - 1, base - 3], [x - 1, base - 4]], head: [[x - 2, base - 5], [x - 1, base - 5], [x, base - 5]] },
        { arm: [[x, base + 1], [x - 1, base + 2], [x - 1, base + 3]], shaft: [[x - 1, base + 4], [x - 1, base + 5]], head: [[x - 2, base + 6], [x - 1, base + 6], [x, base + 6]] },
        { arm: [[x, base + 1], [x, base], [x, base - 1]], shaft: [[x, base - 2], [x, base - 3]], head: [[x - 1, base - 4], [x, base - 4], [x + 1, base - 4]] }
      ][toolF];
      if (up) { pz = JSON.parse(JSON.stringify(pz)); }
      pz.arm.forEach(function (p, i) { P(p[0] * s, p[1], i === pz.arm.length - 1 ? sk : sl); });
      pz.shaft.forEach(function (p) { P(p[0], p[1], hc); });
      pz.head.forEach(function (p) { P(p[0], p[1], headC); });
    }
    function itemDraw() {
      var base = -5 + by, dk = C('#2a2a30');
      if (item === 'gun' || item === 'gunflash') {
        if (side) { P(2, base + 1, dk); P(3, base + 1, dk); P(4, base + 1, dk); P(1, base + 2, dk); if (item === 'gunflash') { P(5, base + 1, C('#fff2a0')); P(6, base + 1, C('#ffb03a')); P(5, base, C('#ffb03a')); } }
        else if (down) { P(-1, base + 2, dk); P(0, base + 2, dk); P(1, base + 1, dk); P(2, base, dk); if (item === 'gunflash') { P(0, base + 3, C('#fff2a0')); P(0, base + 4, C('#ffb03a')); } }
        else { P(1, base + 1, dk); P(2, base, dk); }
      } else if (item === 'phone') {
        if (side) { P(1, base - 2, C('#20242c')); P(2, base - 2, C('#7fd0ff')); }
        else if (down) P(2, base - 2, C('#20242c'));
      } else if (item === 'paper') {
        var w = C('#f6f2e6'), g = C('#a9a49a');
        if (side) { P(2, base + 1, w); P(3, base + 1, w); P(2, base + 2, g); P(3, base + 2, w); }
        else if (down) { P(-1, base + 2, w); P(0, base + 2, g); P(1, base + 2, w); P(-1, base + 3, w); P(0, base + 3, w); P(1, base + 3, g); }
      }
      if (K.brief && anim !== 'gift') { var bc = C('#5a3a22'); if (side) { P(0, base + 4, bc); P(1, base + 4, bc); P(0, base + 5, bc); P(1, base + 5, bc); } else { P(2, base + 4, bc); P(3, base + 4, bc); P(2, base + 5, bc); P(3, base + 5, bc); } }
    }

    // ---- paint in depth order
    if (up && arm !== 'tool') { armDraw(-1, arm2); armDraw(1, arm); }
    legsDraw();
    if (side && arm2 !== 'down' && anim === 'walk') { var bb = -5 + by; P(0 + (arm2 === 'fwd' ? 1 : -1), bb + 2, col.shirtD); }
    torso();
    head();
    hat();
    if (down && arm !== 'tool') { armDraw(-1, arm2); armDraw(1, arm); }
    if (side && arm !== 'tool') armDraw(1, arm);
    if (up && tool) toolDraw();
    if (!up && tool) toolDraw();
    if (down && tool) { armDraw(-1, 'down'); }
    if (side && tool) { /* front arm drawn with the tool */ }
    itemDraw();
  }

  // ------------------------------------------------------------------ emotes (speech bubbles)
  var EMO = {
    cash: { c: { g: C('#3aa05a'), G: C('#1f6a38') }, r: ['..g..', '.GGG.', '.G...', '..G..', '...G.', '.GGG.', '..g..'] },
    note: { c: { k: C('#262630') }, r: ['..kkk', '..k.k', '..k.k', 'kkk.k', 'kk.kk', '.....', '.....'] },
    angry: { c: { r: C('#e0343a') }, r: ['.r.r.', 'rr.rr', '.....', 'rr.rr', '.r.r.', '.....', '.....'] },
    tear: { c: { b: C('#3a8ae0'), B: C('#9ad0ff') }, r: ['..b..', '..b..', '.bBb.', 'bBbbb', 'bbbbb', '.bbb.', '.....'] },
    bang: { c: { r: C('#e0343a') }, r: ['..r..', '..r..', '..r..', '..r..', '.....', '..r..', '.....'] },
    drop: { c: { b: C('#5aa8e8') }, r: ['....b', '...bb', '..bbb', '..bbb', '...b.', '.....', '.....'] },
    heart: { c: { r: C('#e8445a'), R: C('#ff9aaa') }, r: ['.....', 'rr.rr', 'rRrrr', 'rrrrr', '.rrr.', '..r..', '.....'] },
    alarm: { c: { o: C('#f08a1c') }, r: ['o.o..', 'o.o..', 'o.o..', 'o.o..', '.....', 'o.o..', '.....'] },
    quest: { c: { k: C('#3a46c8') }, r: ['.kkk.', 'k...k', '...k.', '..k..', '.....', '..k..', '.....'] },
    gold: { c: { y: C('#f2c13d'), Y: C('#a8761c'), w: C('#fff2a8') }, r: ['.YYY.', 'YywyY', 'YyyyY', 'YyyyY', '.YYY.', '.....', '.....'] }
  };
  function emoteBuf(name, small) {
    var e = EMO[name], b = new Buf(11, 12), wc = C('#fbf8f0'), oc = C('#2a2630');
    if (small) {
      b.rect(3, 4, 5, 5, wc); [[3, 3], [4, 3], [5, 3], [6, 3], [7, 3]].forEach(function (p) { b.set(p[0], p[1], oc); });
      outline(b, oc);
      return b;
    }
    b.rect(1, 1, 9, 8, wc); b.rect(2, 0, 7, 1, wc); b.rect(2, 9, 7, 1, wc);
    b.set(4, 10, wc); b.set(5, 10, wc); b.set(5, 11, wc);
    outline(b, oc);
    if (e) for (var y = 0; y < e.r.length; y++) for (var x = 0; x < 5; x++) { var ch = e.r[y].charAt(x); if (ch !== '.' && e.c[ch]) b.set(3 + x, 2 + y, e.c[ch]); }
    return b;
  }

  // ------------------------------------------------------------------ vehicles, props and effects (ASCII)
  var VEH = {
    police: { pal: { k: C('#1e2230'), w: C('#f2f4f8'), W: C('#c8ccd6'), n: C('#2c4688'), N: C('#1c2c5a'), g: C('#9ad0f0'), r: C('#ff3b30'), b: C('#3b7bff'), t: C('#3a3e48') },
      rows: ['......rb.......', '....kkkkkkk....', '...kggwwwggk...', '..kwwwwwwwwwkk.', 'kkwwwwwwwwwwwwk', 'knnnnnnnnnnnnnk', 'kNNNNNNNNNNNNNk', '.kttk.....kttk.', '..kk.......kk..'] },
    ambulance: { pal: { k: C('#1e2230'), w: C('#f6f6f6'), W: C('#cfd2d8'), r: C('#e03a3a'), g: C('#9ad0f0'), t: C('#3a3e48') },
      rows: ['...r...........', '..kkkkkkkkkk...', '..kwwwwwwwwkkk.', '..kwwrwwwwwgwk.', '..kwrrrwwwwwwwk', '..kwwrwwwwwwwwk', '..kWWWWWWWWWWWk', '...kttk...kttk.', '....kk.....kk..'] },
    tank: { pal: { k: C('#262a1c'), o: C('#6a7a3c'), O: C('#4e5a2c'), l: C('#8a9a52'), t: C('#3a3a32'), T: C('#56564a') },
      rows: ['.....kkkk.......', '....kllllkkkkkkk', '....koooookkkkk.', '..kkkOOOOkk.....', '.kooooooooook...', 'kllllllllllllk..', 'kOOOOOOOOOOOOk..', 'ktTtTtTtTtTtTk..', '.kkkkkkkkkkkk...'] },
    digger: { pal: { k: C('#2a2420'), y: C('#f2b51c'), Y: C('#c88a10'), g: C('#9ad0f0'), t: C('#3a3a32'), T: C('#5a5a50'), m: C('#8a8a90') },
      rows: ['.........kk.....', '........kyyk....', '..kkkk...kyyk...', '..kggk....kyk...', '..kgykkkkkkkyk..', 'kkyyyyyyyyk.kyk.', 'kyyyyyyyyyk..km.', 'kYYYYYYYYYk.kmmk', 'ktTtTtTtTtk..kk.', '.kkkkkkkkk......'] }
  };
  var PROPS = {
    'prop.barrier': { pal: { k: C('#2a2226'), r: C('#e0343a'), w: C('#f6f2ea'), g: C('#5a5a60') }, rows: ['kkkkkkkkk', 'krrwwrrwk', 'kwwrrwwrk', 'kkkkkkkkk', '.g.....g.', '.g.....g.'] },
    'prop.safe': { pal: { k: C('#22242a'), g: C('#6e737e'), G: C('#4a4e58'), y: C('#f2c13d'), w: C('#c9ced8') }, rows: ['kkkkkkk', 'kwggggk', 'kgGyGgk', 'kgyGygk', 'kgGyGgk', 'kGGGGGk', 'kkkkkkk'] },
    'prop.lectern': { pal: { k: C('#2a1e16'), w: C('#8a5a34'), W: C('#b07a48'), r: C('#c83a3a') }, rows: ['kkkkkkk', 'kWWWWWk', '.kwwwk.', '.kwrwk.', '.kwwwk.', '.kwwwk.', 'kkkkkkk'] },
    'prop.crates': { pal: { k: C('#3a2614'), w: C('#a8783e'), W: C('#c99a5a'), d: C('#7a5428') }, rows: ['.kkkkk....', '.kWWWk....', '.kwdwkkkkk', '.kwwwkWWWk', 'kkkkkkwdwk', 'kWWWkkwwwk', 'kwdwkkkkkk', 'kkkkk.....'] },
    'prop.crate': { pal: { k: C('#3a2614'), w: C('#a8783e'), W: C('#c99a5a'), d: C('#7a5428') }, rows: ['kkkkk', 'kWWWk', 'kwdwk', 'kwwwk', 'kkkkk'] },
    'prop.well': { pal: { k: C('#2e2a2a'), s: C('#a9a39a'), S: C('#7e786f'), w: C('#5a8acb'), r: C('#8a5a34'), R: C('#b8823e') }, rows: ['..rrrrr..', '.rRRRRRr.', '..r...r..', '..r...r..', '.ksssssk.', 'kSwwwwwSk', 'kSsssssSk', '.kSSSSSk.'] },
    'prop.bench': { pal: { k: C('#3a2614'), w: C('#a8783e'), W: C('#c99a5a') }, rows: ['kWWWWWWk', 'kwwwwwwk', '.k....k.'] },
    'prop.cart': { pal: { k: C('#2a1e16'), w: C('#a8783e'), W: C('#c99a5a'), t: C('#3a3a32'), g: C('#7ab04a'), o: C('#e08a2a') }, rows: ['.gogog.', 'kWWWWWk', 'kwwwwwk', '.kt.tk.'] },
    'prop.logs': { pal: { k: C('#3a2414'), w: C('#8a5a34'), W: C('#c99a5a'), r: C('#e0c08a') }, rows: ['.kkkkkkk.', 'rwwwwwwwk', 'kkkkkkkkk', 'rwwwwwwwk', '.kkkkkkk.'] },
    'prop.sack': { pal: { k: C('#4a3a24'), w: C('#d8c08a'), W: C('#efd9a8') }, rows: ['.kk.', 'kWwk', 'kwwk', 'kkkk'] }
  };
  function fxFrames() {
    var out = {};
    // explosion: a bright core, an orange ball, then grey smoke
    var boom = [];
    for (var f = 0; f < 6; f++) {
      var b = new Buf(17, 17), r = [2, 4, 6, 7, 7, 6][f];
      for (var y = -8; y <= 8; y++) for (var x = -8; x <= 8; x++) {
        var d = Math.sqrt(x * x + y * y * 1.1) + (hash('bm' + f + ':' + x + ':' + y) % 100) / 70;
        if (d > r) continue;
        var c = f < 2 ? (d < r * 0.5 ? C('#fffbe0') : C('#ffd23a')) : f < 4 ? (d < r * 0.4 ? C('#ffe26a') : d < r * 0.75 ? C('#ff8a2a') : C('#c83a1c')) : (d < r * 0.6 ? C('#6a6670') : C('#8e8a94'));
        b.set(8 + x, 8 + y, c, f === 5 ? 0.7 : 1);
      }
      boom.push(b);
    }
    out.boom = boom;
    var flame = [], flameS = [];
    for (var k = 0; k < 3; k++) {
      var fb = new Buf(7, 10), fs = new Buf(5, 7);
      [[fb, 3, 9, 8], [fs, 2, 6, 5]].forEach(function (q) {
        var B = q[0], cx = q[1], by = q[2], hgt = q[3];
        for (var yy = 0; yy < hgt; yy++) {
          var w = Math.max(0, Math.round((1 - yy / hgt) * (cx + 0.6) - ((hash('fl' + k + yy) % 3) === 0 ? 1 : 0)));
          var sh = ((k + yy) % 3) - 1;
          for (var xx = -w; xx <= w; xx++) B.set(cx + xx + (yy > hgt / 2 ? sh : 0), by - yy, yy < hgt * 0.35 && Math.abs(xx) < w ? C('#fff0a0') : yy < hgt * 0.7 ? C('#ffa52a') : C('#e0482a'));
        }
      });
      flame.push(fb); flameS.push(fs);
    }
    out.flame = flame; out.flameS = flameS;
    var crow = [ascii(['k...k', '.kkk.', '..k..'], { k: C('#1a1a22') }), ascii(['.....', 'kkkkk', '..k..'], { k: C('#1a1a22') })];
    out.crow = crow;
    var drone = [ascii(['kk.kk', '.kgk.', 'kk.kk'], { k: C('#2a2e38'), g: C('#ff3b30') }), ascii(['.k.k.', 'kkgkk', '.k.k.'], { k: C('#2a2e38'), g: C('#6a1a18') })];
    out.drone = drone;
    return out;
  }

  // ------------------------------------------------------------------ atlas build
  function build() {
    var items = [];   // {name, buf, anchor}
    function add(name, buf, anchor) { items.push({ name: name, buf: buf, anchor: anchor }); }
    var anims = {};
    // the cast
    Object.keys(CAST).forEach(function (key) {
      var K = CAST[key];
      Object.keys(ANIMS).forEach(function (an) {
        var spec = ANIMS[an];
        DIRS.forEach(function (dir) {
          var names = [];
          for (var f = 0; f < spec[0]; f++) {
            var b = new Buf(CW, CH);
            charFrame(b, CX, CY, K, dir, an, f);
            // a soft outline keeps tiny people readable on grass and snow
            outline(b, null);
            var nm = 'ch.' + key + '.' + an + '.' + dir + '#' + f;
            add(nm, b);
            names.push(nm);
          }
          anims['ch.' + key + '.' + an + '.' + dir] = { frames: names, fps: spec[1] };
        });
      });
    });
    // emotes
    Object.keys(EMO).forEach(function (k) {
      add('emo.' + k + '#0', emoteBuf(k, true), [5, 12]);
      add('emo.' + k + '#1', emoteBuf(k, false), [5, 12]);
      anims['emo.' + k] = { frames: ['emo.' + k + '#0', 'emo.' + k + '#1'], fps: 8, durs: [70, 1500] };
    });
    // vehicles (right and left)
    Object.keys(VEH).forEach(function (k) {
      var v = VEH[k], b = ascii(v.rows, v.pal), fl = flipH(b);
      var a = [b.w >> 1, b.h];
      if (k === 'digger') { add('veh.digger', fl, a); add('veh.digger.l', fl, a); add('veh.digger.r', b, a); }
      else { add('veh.' + k + '.r', b, a); add('veh.' + k + '.l', fl, a); }
    });
    Object.keys(PROPS).forEach(function (k) { var p = PROPS[k], b = ascii(p.rows, p.pal); add(k, b, [b.w >> 1, b.h]); });
    var fx = fxFrames();
    fx.boom.forEach(function (b, i) { add('fx.boom#' + i, b, [8, 12]); });
    anims['fx.boom'] = { frames: fx.boom.map(function (b, i) { return 'fx.boom#' + i; }), fps: 9 };
    fx.flame.forEach(function (b, i) { add('fx.flame#' + i, b, [3, 10]); add('fx.fire#' + i, b, [3, 10]); });
    fx.flameS.forEach(function (b, i) { add('fx.flameS#' + i, b, [2, 7]); });
    anims['fx.flame'] = { frames: [0, 1, 2].map(function (i) { return 'fx.flame#' + i; }), fps: 9 };
    anims['fx.fire'] = { frames: [0, 1, 2].map(function (i) { return 'fx.fire#' + i; }), fps: 9 };
    anims['fx.flameS'] = { frames: [0, 1, 2].map(function (i) { return 'fx.flameS#' + i; }), fps: 10 };
    fx.crow.forEach(function (b, i) { add('fx.crow#' + i, b, [2, 2]); });
    anims['fx.crow'] = { frames: ['fx.crow#0', 'fx.crow#1'], fps: 6 };
    fx.drone.forEach(function (b, i) { add('fx.drone#' + i, b, [2, 2]); });
    anims['fx.drone'] = { frames: ['fx.drone#0', 'fx.drone#1'], fps: 10 };

    // shelf pack into one canvas
    items.sort(function (a, b) { return b.buf.h - a.buf.h || b.buf.w - a.buf.w; });
    var AW = 1024, x = 0, y = 0, rowH = 0, frames = {}, anchors = {};
    items.forEach(function (it) {
      if (x + it.buf.w + 1 > AW) { x = 0; y += rowH + 1; rowH = 0; }
      it.x = x; it.y = y; x += it.buf.w + 1; rowH = Math.max(rowH, it.buf.h);
    });
    var AH = y + rowH + 1, data = new Uint8ClampedArray(AW * AH * 4);
    items.forEach(function (it) {
      var b = it.buf;
      for (var r = 0; r < b.h; r++) data.set(b.d.subarray(r * b.w * 4, (r + 1) * b.w * 4), ((it.y + r) * AW + it.x) * 4);
      frames[it.name] = [it.x, it.y, b.w, b.h];
      if (it.anchor) anchors[it.name] = it.anchor;
    });
    var cv = document.createElement('canvas'); cv.width = AW; cv.height = AH;
    cv.getContext('2d').putImageData(new ImageData(data, AW, AH), 0, 0);
    return { json: { pack: 'village', tile: 8, frames: frames, anims: anims, anchors: anchors, charAnchor: [CX, CY] }, img: cv };
  }

  // ------------------------------------------------------------------ sprite-stacked buildings
  // A model is a voxel grid; vox() renders it as slices stacked 1 px apart (screen y = y - z): each visible voxel
  // shows its top face when nothing sits on it, else its front face. Faces get light from the top left.
  function vox(M, opt) {
    opt = opt || {};
    var w = M.w, d = M.d, h = M.h, ox = 2, oy = h + 1, W = w + 5, H = oy + d + 3;
    var b = new Buf(W, H); b.sh = new Uint8Array(W * H);
    var top = opt.stage != null ? Math.max(1, Math.round(h * opt.stage)) : h;
    function m(x, y, z) { return x < 0 || y < 0 || z < 0 || x >= w || y >= d || z >= top ? 0 : M.at(x, y, z); }
    // drop shadow of the footprint, to the lower right
    var shade = opt.snow ? [70, 96, 150] : [22, 40, 18], sa = opt.snow ? 0.26 : 0.3;
    for (var y = 0; y < d; y++) for (var x = 0; x < w; x++) {
      var any = false;
      for (var z = 0; z < Math.min(top, 4) && !any; z++) if (m(x, y, z)) any = true;
      if (!any) continue;
      for (var sx = 1; sx <= 2; sx++) { var px = ox + x + sx, py = oy + y + 1; if (!b.alpha(px, py)) { b.set(px, py, shade, sa); b.sh[py * W + px] = 1; } }
    }
    for (var zz = 0; zz < top; zz++) for (var yy = 0; yy < d; yy++) for (var xx = 0; xx < w; xx++) {
      var k = m(xx, yy, zz);
      if (!k) continue;
      var mat = M.pal[k] || M.pal[1], above = m(xx, yy, zz + 1), front = m(xx, yy + 1, zz);
      var c;
      if (!above) {
        c = mat.top;
        if (mat.slope && M.ridge != null) c = yy > M.ridge ? (mat.topF || mul(mat.top, 0.9)) : mat.top;
        if (opt.snow && mat.snowy !== false && !(mat.wall)) c = yy > (M.ridge == null ? -1 : M.ridge) && mat.slope ? PAL.snowS : PAL.snow;
        if (!front && !mat.slope && !opt.snow) c = mix(c, mat.front, 0.15);
      } else {
        c = !front ? mat.front : mul(mat.front, 0.8);
        // snow on a roof covers the slope rows too; only the eave keeps the roof colour
        if (opt.snow && mat.slope && m(xx, yy + 1, zz - 1)) c = mix(PAL.snowS, mat.front, 0.18);
        if (!m(xx - 1, yy, zz)) c = mix(c, WHITE, 0.08);
        else if (!m(xx + 1, yy, zz)) c = mul(c, 0.9);
      }
      if (M.paint) c = M.paint(xx, yy, zz, c, !above ? 'top' : 'front', opt) || c;
      var X = ox + xx, Y = oy + yy - zz;
      b.set(X, Y, c); if (b.sh) b.sh[Y * W + X] = 0;
    }
    if (opt.grey) for (var i = 0; i < b.d.length; i += 4) { if (!b.d[i + 3] || b.sh[i >> 2]) continue; var l = b.d[i] * 0.3 + b.d[i + 1] * 0.55 + b.d[i + 2] * 0.15; b.d[i] = l * 0.8 + 30; b.d[i + 1] = l * 0.8 + 30; b.d[i + 2] = l * 0.8 + 36; }
    outline(b, null);
    b.anchor = [ox + Math.floor(w / 2), oy + d];   // feet point: front centre of the footprint
    b.topY = oy - top + 1;
    return b;
  }
  function gable(w, d, wallH, ridgeH, wallAt, opts) {
    // walls inside a 1-voxel roof overhang on the sides; a gable roof along x
    opts = opts || {};
    var yc = (d - 1) / 2, h = wallH + ridgeH + (opts.extraH || 0);
    return {
      w: w, d: d, h: h, ridge: Math.floor(yc),
      at: function (x, y, z) {
        var inWall = x >= 1 && x <= w - 2 && y >= 1 && y <= d - 2;
        if (z < wallH) { if (!inWall) return opts.porch && opts.porch(x, y, z) || 0; return wallAt ? wallAt(x, y, z) : 2; }
        var dy = Math.abs(y - yc), zr = wallH + Math.round((yc + 0.5 - dy) * (ridgeH / (yc + 0.5)));
        if (z < zr) return 1;
        return opts.above ? opts.above(x, y, z) : 0;
      }
    };
  }
  function roofPal(roof, light) {
    var r = roof, rl = mix(roof, WHITE, light == null ? 0.2 : light), rd = mul(roof, 0.76);
    return { top: rl, topF: r, front: rd, slope: true };
  }
  var BCACHE = {};
  function building(kind, o) {
    o = o || {};
    var roof = o.roof || C('#c8503a');
    var key = [kind, roof.join(','), o.snow ? 1 : 0, o.stage == null ? 'x' : Math.round(o.stage * 8), o.grey ? 1 : 0, o.v || 0].join('|');
    if (BCACHE[key]) return BCACHE[key];
    var M = model(kind, roof, o), b = vox(M, { snow: o.snow, stage: o.stage, grey: o.grey });
    var cv = b.canvas();
    cv.ax = b.anchor[0]; cv.ay = b.anchor[1]; cv.topY = b.topY; cv.chimney = M.chimney ? [2 + M.chimney[0], M.h + 1 + M.chimney[1] - M.chimney[2]] : null;
    cv.fw = M.w; cv.fd = M.d;
    BCACHE[key] = cv;
    return cv;
  }
  function model(kind, roof, o) {
    var rp = roofPal(roof), v = o.v || 0, rnd = mulberry(hash(kind + ':' + v));
    var wallP = { top: PAL.plaster, front: PAL.plaster, wall: true }, wood = { top: PAL.woodL, front: PAL.wood, wall: true };
    var pal = { 1: rp, 2: wallP, 3: { top: PAL.glass, front: PAL.glass, wall: true }, 4: { top: PAL.door, front: PAL.door, wall: true }, 5: { top: PAL.woodD, front: PAL.woodD, wall: true },
      6: { top: PAL.stoneL, front: PAL.stone }, 7: { top: PAL.brick, front: PAL.brick }, 8: { top: PAL.lit, front: PAL.lit, wall: true }, 9: wood,
      10: { top: PAL.concreteL, front: PAL.concrete }, 11: { top: mix(roof, WHITE, 0.3), front: roof }, 12: { top: PAL.thatchL, front: PAL.thatchD, topF: PAL.thatch, slope: true },
      13: { top: C('#f2efe6'), front: C('#d8d2c6') }, 14: { top: PAL.gold, front: C('#c9962b') }, 15: { top: C('#2a2a30'), front: C('#202026') } };
    var M;
    switch (kind) {
      case 'hut': {
        // a small wooden hut with a thatched roof, tinted toward the nation colour
        var th = mix(PAL.thatch, roof, 0.28);
        pal[12] = { top: mix(th, WHITE, 0.15), topF: th, front: mul(th, 0.66), slope: true };
        M = gable(13, 9, 4, 5, function (x, y, z) { if (y === 7 && x === 5 && z < 3) return 4; if (y === 7 && x === 9 && z === 2) return 3; return 9; });
        var at0 = M.at; M.at = function (x, y, z) { var r = at0(x, y, z); return r === 1 ? 12 : r; };
        break;
      }
      case 'cottage': {
        M = gable(15, 10, 5, 5, function (x, y, z) {
          if (y !== 8) return 2;
          if (x === 4 && z < 4) return 4;
          if ((x === 9 || x === 10) && (z === 2 || z === 3)) return (v % 3 === 0) ? 8 : 3;
          if (x === 1 || x === 13) return 5;
          if (z === 0) return 5;
          return 2;
        }, { above: function (x, y, z) { return x === 11 && y === 2 && z < 13 ? 7 : 0; } });
        M.chimney = [11, 2, 12];
        break;
      }
      case 'house2': {
        M = gable(16, 11, 9, 5, function (x, y, z) {
          if (y !== 9) return 2;
          if (x === 7 && z < 4) return 4;
          if ((x === 3 || x === 4 || x === 11 || x === 12) && (z === 2 || z === 6)) return v % 2 ? 8 : 3;
          if ((x === 7 || x === 8) && z === 6) return 3;
          if (z === 4) return 5;
          if (x === 1 || x === 14) return 5;
          return 2;
        }, { above: function (x, y, z) { return x === 3 && y === 3 && z < 17 ? 7 : 0; } });
        M.chimney = [3, 3, 16];
        break;
      }
      case 'mansion': {
        pal[2] = { top: C('#fbf6ea'), front: C('#f4ecda'), wall: true };
        M = gable(26, 13, 10, 6, function (x, y, z) {
          if (y !== 11) return 2;
          if ((x === 12 || x === 13) && z < 5) return 4;
          if (x % 3 === 1 && x > 1 && x < 24 && (z === 2 || z === 3 || z === 6 || z === 7)) return v % 2 ? 8 : 3;
          if (z === 9) return 13;
          return 2;
        }, { porch: function (x, y, z) { return y === 12 && x >= 9 && x <= 16 && z < 8 && (x === 9 || x === 11 || x === 14 || x === 16) ? 13 : (y === 12 && x >= 9 && x <= 16 && (z === 0 || z === 8) ? 13 : 0); },
          above: function (x, y, z) { return (x === 5 || x === 20) && y === 3 && z < 20 ? 7 : 0; } });
        M.chimney = [5, 3, 19];
        break;
      }
      case 'block': {
        // state housing: an identical concrete block, flat roof, a band in the nation colour, rows of windows
        M = { w: 17, d: 10, h: 10, at: function (x, y, z) {
          if (x < 0 || x > 16 || y < 0 || y > 9) return 0;
          if (z === 9) return y === 0 || y === 9 || x === 0 || x === 16 ? 11 : (x === 12 && y === 4 ? 15 : 10);
          if (y === 9) { if (z === 8) return 11; if ((x === 8) && z < 3) return 4; if (x % 3 === 2 && x < 16 && (z === 2 || z === 5)) return v % 4 === 0 && z === 5 && x === 5 ? 8 : 3; }
          return 10;
        } };
        break;
      }
      case 'depot': {
        pal[2] = { top: PAL.concreteL, front: PAL.concrete, wall: true };
        M = gable(24, 12, 6, 4, function (x, y, z) {
          if (y !== 10) return 2;
          if (x >= 9 && x <= 14 && z < 5) return x === 9 || x === 14 ? 15 : (z % 2 ? 5 : 15);
          if (z === 4 && x % 4 === 2) return 3;
          return 2;
        });
        break;
      }
      case 'workshop': {
        // the co-op's shared workshop: a big red barn with double doors
        pal[2] = { top: C('#b8483a'), front: C('#a03e32'), wall: true };
        M = gable(20, 11, 6, 5, function (x, y, z) {
          if (y !== 9) return 2;
          if (x >= 8 && x <= 11 && z < 5) return (x + z) % 3 === 0 ? 13 : 5;
          if ((x === 3 || x === 16) && z === 3) return 13;
          return 2;
        });
        break;
      }
      case 'factory': {
        // a brick mill with a pitched roof, skylights and a tall chimney
        pal[2] = { top: mix(PAL.brick, WHITE, 0.15), front: PAL.brick, wall: true };
        M = gable(20, 11, 6, 4, function (x, y, z) {
          if (y !== 9) return 2;
          if (x >= 8 && x <= 10 && z < 4) return x === 9 ? 4 : 15;
          if (x % 3 === 1 && (z === 2 || z === 3)) return 3;
          if (z === 5) return 13;
          return 2;
        }, { above: function (x, y, z) { return x >= 15 && x <= 16 && y >= 2 && y <= 3 && z < 22 ? (z % 6 === 0 ? 13 : 7) : 0; } });
        M.h = 22;
        M.chimney = [15, 2, 21];
        break;
      }
      case 'hall': {
        // the town hall: a long stone hall with a roof in the nation colour and a clock tower with a spire
        pal[2] = { top: PAL.stoneL, front: PAL.stone, wall: true };
        var hw = 31, hd = 14, yc = (hd - 1) / 2;
        M = { w: hw, d: hd, h: 33, ridge: Math.floor(yc), at: function (x, y, z) {
          var tx = x >= 13 && x <= 17 && y >= 4 && y <= 8;
          if (tx) {
            if (z < 22) {
              if (y === 8 && x === 15 && z >= 16 && z <= 18) return 13;
              if (y === 8 && z === 17 && (x === 14 || x === 16)) return 13;
              if (y === 8 && z === 21) return 11;
              return 6;
            }
            var rr = 22 + (2 - Math.max(Math.abs(x - 15), Math.abs(y - 6))) * 4;
            return z < rr ? 1 : 0;
          }
          var inW = x >= 1 && x <= hw - 2 && y >= 1 && y <= hd - 2;
          if (z < 9) {
            if (!inW) { if (y === hd - 1 && x >= 11 && x <= 19 && z === 0) return 6; return 0; }
            if (y === hd - 2) {
              if (x >= 13 && x <= 17 && z < 5) return x === 15 || x === 14 || x === 16 ? (z < 4 ? 4 : 15) : 15;
              if (x % 4 === 2 && (z === 2 || z === 3 || z === 6)) return 3;
              if (z === 8) return 11;
              if (x === 1 || x === hw - 2) return 6;
            }
            return 2;
          }
          var dy = Math.abs(y - yc), zr = 9 + Math.round((yc + 0.5 - dy) * 0.8);
          return z < zr ? 1 : 0;
        } };
        break;
      }
      case 'court': {
        // white columns, a pediment, steps
        M = { w: 20, d: 10, h: 15, ridge: 4, at: function (x, y, z) {
          if (x < 0 || x > 19 || y < 0 || y > 9) return 0;
          if (z === 0) return 13;
          if (z < 9) { if (y >= 8) return (x % 3 === 1 && y === 8) ? 13 : 0; if (y === 7 && x >= 8 && x <= 11 && z < 5) return 4; return y >= 1 ? 6 : 0; }
          if (z === 9) return 13;
          var dy = Math.abs(y - 4.5), zr = 10 + Math.round((5 - dy) * 0.9);
          return y <= 9 && z < zr ? 13 : 0;
        } };
        pal[6] = { top: C('#e8e2d4'), front: C('#cfc8b8') };
        pal[13] = { top: C('#f7f4ec'), front: C('#e2dccc') };
        break;
      }
      case 'press': {
        pal[2] = { top: C('#a8b8c8'), front: C('#8fa2b8'), wall: true };
        M = { w: 15, d: 9, h: 9, at: function (x, y, z) {
          if (x < 0 || x > 14 || y < 0 || y > 8) return 0;
          if (z === 8) return y === 8 || x === 0 || x === 14 ? 15 : 10;
          if (y === 8 && z === 6 && x >= 3 && x <= 11) return 13;
          if (y === 8 && x === 7 && z < 3) return 4;
          if (y === 8 && (z === 3 || z === 4) && x % 3 === 1) return 3;
          return 2;
        } };
        break;
      }
      case 'stall': {
        // a market stall: an awning striped in the nation colour, goods on the counter
        M = { w: 9, d: 6, h: 7, at: function (x, y, z) {
          if (x < 0 || x > 8 || y < 0 || y > 5) return 0;
          if (z === 6 || (z === 5 && y >= 1 && y <= 4)) return x % 2 ? 11 : 13;
          if (z < 5 && (x === 0 || x === 8) && (y === 0 || y === 5)) return 5;
          if (z === 1 && y >= 3 && x >= 1 && x <= 7) return 9;
          if (z === 2 && y === 4 && x >= 1 && x <= 7) return [14, 3, 8, 14, 7, 3, 8][x - 1];
          return 0;
        } };
        break;
      }
      case 'windmill': {
        // a round stone tower with a cone roof; the sails are drawn live by the renderer
        M = { w: 9, d: 9, h: 22, at: function (x, y, z) {
          var dx = x - 4, dy = y - 4, r = z < 15 ? 3.9 - z * 0.06 : 0;
          if (z < 15) { if (dx * dx + dy * dy > r * r) return 0; if (y >= 7 && x === 4 && z < 3) return 4; if (y >= 7 && x === 4 && z === 8) return 3; return 13; }
          var rr = 4.2 - (z - 15) * 0.62;
          return dx * dx + dy * dy <= rr * rr ? 9 : 0;
        } };
        pal[13] = { top: C('#f0ead8'), front: C('#ddd2ba') };
        M.hub = [4 + 2, 22 + 1 + 8 - 13];
        break;
      }
      case 'ruin': {
        // broken walls, no roof, rubble
        M = { w: 15, d: 10, h: 4, at: function (x, y, z) {
          if (x < 1 || x > 13 || y < 1 || y > 8) return 0;
          var edge = x === 1 || x === 13 || y === 1 || y === 8;
          var hh = edge ? (hash('ru' + v + ':' + x + ':' + y) % 4) : (hash('rf' + v + x + y) % 5 === 0 ? 1 : 0);
          return z < hh ? (edge ? 6 : 9) : 0;
        } };
        pal[6] = { top: C('#a49c90'), front: C('#7e776c') };
        pal[9] = { top: C('#7a6a5a'), front: C('#5e5044') };
        break;
      }
      case 'scaffold': M = { w: 12, d: 8, h: 1, at: function () { return 0; } }; break;
      default: M = gable(12, 8, 4, 4);
    }
    M.pal = pal;
    return M;
  }

  // ------------------------------------------------------------------ trees and small things (2D, per season)
  // seasons: 0 spring, 1 summer, 2 autumn, 3 winter
  var LEAF = [
    [C('#5aa04a'), C('#7cc15a'), C('#3f7d38'), C('#a8dc78')],
    [C('#3d8a3e'), C('#58a64c'), C('#2b6a30'), C('#7cc264')],
    null, null
  ];
  var AUT = [[C('#e0862a'), C('#f2ac46'), C('#a85420'), C('#ffd27a')], [C('#c8452c'), C('#e2684a'), C('#8a2a1c'), C('#f2947a')], [C('#e2b52e'), C('#f6d457'), C('#a88220'), C('#fff09a')], [C('#b8a03a'), C('#d6be58'), C('#7a6a24'), C('#efe08a')]];
  var BLOSSOM = [C('#f2a8c0'), C('#fbd0de'), C('#c87a98'), C('#ffffff')];
  var PINE = [[C('#2f6e48'), C('#3f8a56'), C('#1f4e34')], [C('#28623e'), C('#367a4c'), C('#1a462e')], [C('#2c6440'), C('#3a7a4e'), C('#1e4a32')], [C('#2a5a40'), C('#3a7052'), C('#1c4030')]];
  var TRUNK = C('#6a4a30'), TRUNKD = C('#4a3220');
  var TCACHE = {};
  function treeBuf(kind, v, sea) {
    var rnd = mulberry(hash(kind + ':' + v)), b, pal, i;
    if (kind === 'pine') {
      var h = 9 + (v % 3) * 2, w = 7 + (v % 2) * 2, cx = w >> 1;
      b = new Buf(w + 3, h + 4); pal = PINE[sea];
      // shadow
      for (i = -2; i <= 3; i++) b.set(cx + i + 2, h + 2, [20, 34, 20], sea === 3 ? 0.18 : 0.3);
      b.sh = new Uint8Array(b.w * b.h);
      for (var y = 0; y < h; y++) {
        var tier = (y % 4), half = Math.max(0, Math.round((y / h) * cx + (tier === 3 ? 0.6 : 0) - (tier === 0 && y > 2 ? 0.7 : 0)));
        for (var x = -half; x <= half; x++) {
          var c = x < 0 ? pal[1] : x > 0 && x >= half - 0 ? pal[2] : pal[0];
          if (sea === 3 && (tier === 0 || (tier === 1 && Math.abs(x) < half)) && (x + y) % 3 !== 0) c = (x < 1) ? PAL.snow : PAL.snowS;
          b.set(cx + x + 1, y + 1, c);
        }
      }
      b.set(cx + 1, h + 1, TRUNK); b.set(cx + 1, h + 2, TRUNKD);
      outline(b, null, true);
      b.anchor = [cx + 1, h + 2];
      return b;
    }
    if (kind === 'leafy' || kind === 'blossom') {
      var r = 3 + (v % 3), W = r * 2 + 4, H = r * 2 + 6;
      b = new Buf(W + 2, H); b.sh = new Uint8Array(b.w * b.h);
      var cx2 = r + 2, cy = r + 1;
      for (i = -r; i <= r + 1; i++) b.set(cx2 + i + 1, cy + r + 2, [20, 34, 20], sea === 3 ? 0.16 : 0.3);
      // trunk
      b.set(cx2, cy + r, TRUNK); b.set(cx2, cy + r + 1, TRUNKD); b.set(cx2, cy + r + 2, TRUNKD);
      if (sea === 3 && kind !== 'evergreen') {
        // bare: a trunk and a few branches, snow along the tops
        var br = [[0, -1], [0, -2], [-1, -3], [1, -3], [-2, -4], [2, -4], [0, -3], [0, -4], [-1, -5], [1, -5], [-3, -5], [3, -4]];
        br.slice(0, 6 + r).forEach(function (p) { b.set(cx2 + p[0], cy + r + p[1], p[1] < -3 ? TRUNKD : TRUNK); });
        [[-1, -6], [1, -6], [-2, -5], [2, -5], [0, -5]].forEach(function (p, k) { if (k < r) b.set(cx2 + p[0], cy + r + p[1], PAL.snow); });
        outline(b, null, true);
        b.anchor = [cx2, cy + r + 2];
        return b;
      }
      pal = kind === 'blossom' && sea === 0 ? BLOSSOM : sea === 2 ? AUT[v % 4] : LEAF[sea] || LEAF[1];
      for (var yy = -r; yy <= r; yy++) for (var xx = -r - 1; xx <= r + 1; xx++) {
        var dd = (xx * xx) / ((r + 0.8) * (r + 0.8)) + (yy * yy) / ((r + 0.3) * (r + 0.3));
        var jag = (hash(kind + v + ':' + xx + ':' + yy) % 100) / 100;
        if (dd > 1 - jag * 0.18) continue;
        var lit = -xx * 0.5 - yy * 0.8, c2 = lit > r * 0.6 ? pal[3] : lit > -0.2 ? pal[1] : lit > -r * 0.7 ? pal[0] : pal[2];
        if ((xx * 7 + yy * 13 + v) % 11 === 0) c2 = pal[2];
        b.set(cx2 + xx, cy + yy, c2);
      }
      if (sea === 0 && kind === 'leafy' && v % 2 === 0) for (i = 0; i < r; i++) { var hh = hash('bl' + v + i); b.set(cx2 + (hh % (2 * r)) - r + 1, cy + ((hh >> 5) % (2 * r)) - r + 1, i % 2 ? C('#ffffff') : C('#ffd6e6')); }
      outline(b, null, true);
      b.anchor = [cx2, cy + r + 2];
      return b;
    }
    if (kind === 'sapling') {
      b = new Buf(5, 6); pal = sea === 2 ? AUT[0] : sea === 3 ? [TRUNK, TRUNK, TRUNKD, TRUNK] : LEAF[sea];
      b.set(2, 5, TRUNKD); b.set(2, 4, TRUNK); b.set(1, 3, pal[0]); b.set(3, 3, pal[1]); b.set(2, 2, pal[1]); b.set(1, 2, pal[0]); b.set(2, 1, sea === 3 ? PAL.snow : pal[3]);
      b.anchor = [2, 5]; return b;
    }
    if (kind === 'stump') {
      b = ascii(['.kkk.', 'kRrRk', 'kwwwk', '.kkk.'], { k: C('#3a2414'), R: sea === 3 ? PAL.snow : C('#e0c08a'), r: sea === 3 ? PAL.snow : C('#c99a5a'), w: C('#7a5230') });
      b.anchor = [2, 4]; return b;
    }
    if (kind === 'log') {
      b = ascii(['.kkkkkk.', 'rwwwwwwk', '.kkkkkk.'], { k: C('#3a2414'), w: C('#8a5a34'), r: C('#e0c08a') });
      if (sea === 3) b.set(3, 0, PAL.snow);
      b.anchor = [4, 3]; return b;
    }
    if (kind === 'bush') {
      pal = sea === 2 ? AUT[(v + 1) % 4] : sea === 3 ? [C('#6a7a5a'), PAL.snow, C('#4a5a40'), PAL.snow] : LEAF[sea];
      b = new Buf(7, 5); b.sh = new Uint8Array(35);
      [[1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [2, 0], [3, 0], [4, 0]].forEach(function (p) { b.set(p[0], p[1], p[1] === 0 || (p[0] < 3 && p[1] === 1) ? pal[1] : p[1] === 3 ? pal[2] : pal[0]); });
      if (sea === 0) b.set(3, 1, C('#ffd6e6'));
      outline(b, null, true);
      b.anchor = [3, 5]; return b;
    }
    if (kind === 'rock') {
      var rc = sea === 3 ? [C('#c8ccd4'), PAL.snow, C('#8a8e98')] : [C('#9a968e'), C('#c4c0b6'), C('#6e6a64')];
      b = ascii(v % 2 ? ['.lll..', 'llmmm.', 'mmmmdd', '.dddd.'] : ['.ll.', 'lmmd', 'mmdd'], { l: rc[1], m: rc[0], d: rc[2] });
      outline(b, null);
      b.anchor = [b.w >> 1, b.h]; return b;
    }
    return new Buf(1, 1);
  }
  function tree(kind, v, sea) {
    var key = kind + ':' + v + ':' + sea;
    if (TCACHE[key]) return TCACHE[key];
    var b = treeBuf(kind, v, sea), cv = b.canvas();
    cv.ax = b.anchor ? b.anchor[0] : b.w >> 1; cv.ay = b.anchor ? b.anchor[1] : b.h;
    TCACHE[key] = cv;
    return cv;
  }
  // a field: furrow strips, crops by season and growth. v picks the crop (FIELD_KIND): wheat, cabbages, a fenced
  // pasture (grass only: the renderer adds the fence and animals), lavender, pumpkins, hay with round bales, carrots.
  // Winter: bare soil under snow for every crop.
  var FIELD_KIND = ['wheat', 'cabbage', 'pasture', 'lavender', 'pumpkin', 'wheat', 'hay', 'pasture', 'carrot'];
  function fieldKind(v) { return FIELD_KIND[((v % 9) + 9) % 9]; }
  function field(sea, grow, v, w, h) {
    w = w || 18; h = h || 12;
    var kind = fieldKind(v), key = 'field:' + sea + ':' + Math.round(grow * 4) + ':' + kind + ':' + (v % 2) + ':' + w + 'x' + h;
    if (TCACHE[key]) return TCACHE[key];
    var b = new Buf(w + 2, h + 2), soil = sea === 3 ? C('#e4eaf2') : C('#7a5638'), furrow = sea === 3 ? C('#c4d0de') : C('#5e402a'), edge = sea === 3 ? C('#d0dae6') : C('#6a4a30');
    function rnd(x, y) { return (hash(key + x + ':' + y) % 100) / 100; }
    if (kind === 'pasture') {
      // grass shows through; a few darker tufts and, in autumn, a trough
      for (var py = 2; py < h; py++) for (var px = 2; px < w; px++) { var r0 = rnd(px, py); if (r0 < 0.05) b.set(px, py, sea === 3 ? C('#d4dee8') : sea === 2 ? C('#8a8040') : C('#4f7a3a')); }
      if (sea !== 3) { b.rect(w - 5, h - 3, 4, 2, C('#6a4a30')); b.rect(w - 4, h - 3, 2, 1, C('#5a8acb')); }
      var cvp = b.canvas(); cvp.ax = 1; cvp.ay = 1; TCACHE[key] = cvp; return cvp;
    }
    b.rect(1, 1, w, h, edge);
    b.rect(2, 2, w - 2, h - 2, soil);
    var y, x, row, g;
    if (sea === 3) {
      for (y = 0; y < h - 2; y++) { row = 2 + y; if (y % 2 === 1) { b.rect(2, row, w - 2, 1, furrow); continue; } for (x = 2; x < w; x++) if ((x + y) % 5 === 0) b.set(x, row, C('#b0bccb')); }
      var cvw = b.canvas(); cvw.ax = 1; cvw.ay = 1; TCACHE[key] = cvw; return cvw;
    }
    var young = sea === 0;
    for (y = 0; y < h - 2; y++) {
      row = 2 + y;
      if (y % 2 === 1) { b.rect(2, row, w - 2, 1, furrow); continue; }
      for (x = 2; x < w; x++) {
        g = rnd(x, y);
        if (g > grow + 0.15) continue;
        if (kind === 'wheat' || kind === 'hay') {
          var wc = young ? [C('#8cc85a'), C('#a8d878')] : sea === 1 ? (v % 2 ? [C('#c9b85a'), C('#e2d278')] : [C('#9ab84e'), C('#c8c86a')]) : [C('#d8b050'), C('#ecd080')];
          if (kind === 'hay' && sea >= 1) wc = [C('#c8ac5a'), C('#d8c078')];
          b.set(x, row, g < 0.45 ? wc[0] : wc[1]);
          if (!young && kind === 'wheat' && grow > 0.6) b.set(x, row - 1, wc[1]);
        } else if (kind === 'lavender') {
          if (x % 2) continue;
          var lc = young ? [C('#7e9a70'), C('#90aa80')] : sea === 1 ? [C('#8a6ab8'), C('#b096d8')] : [C('#7a6a8a'), C('#948aa0')];
          b.set(x, row, lc[0]); if (grow > 0.6) b.set(x, row - 1, lc[1]);
        } else if (kind === 'cabbage') {
          if (x % 3 !== 0) continue;
          var cc = young ? [C('#86b860'), C('#a8d07a')] : [C('#6e9e50'), C('#a6cc80')];
          b.set(x, row, cc[0]); if (grow > 0.5 && !young) { b.set(x + 1, row, cc[0]); b.set(x, row - 1, cc[1]); b.set(x + 1, row - 1, cc[0]); }
        } else if (kind === 'pumpkin') {
          b.set(x, row, (x + y) % 3 ? C('#5e8a3e') : C('#7aa84e'));
          if (!young && (hash(key + 'p' + x + y) % 7 === 0) && x < w - 1) { var pc = sea === 2 ? C('#e08a2a') : C('#e6c84a'); var pd = sea === 2 ? C('#b8641c') : C('#c8a83a'); b.set(x, row, pc); b.set(x + 1, row, pd); if (sea === 2) { b.set(x, row - 1, pc); b.set(x + 1, row - 1, pc); } }
        } else {   // carrots: feathery tops in rows
          if (x % 2) continue;
          b.set(x, row, young ? C('#8cc85a') : C('#6aa848')); if (grow > 0.6 && !young) b.set(x, row - 1, C('#94cc6a'));
          if (sea === 2 && x % 4 === 0) b.set(x, row, C('#e8823a'));
        }
      }
    }
    // round hay bales on a mown field in summer and autumn
    if (kind === 'hay' && sea >= 1) [[4, 4], [11, 7], [w - 5, 3]].forEach(function (q) {
      var bx = q[0], by = q[1], hb = C('#d8b860'), hd = C('#a88a40'), hl = C('#ecd48a');
      b.rect(bx, by, 4, 3, hb); b.rect(bx, by + 3, 4, 1, hd); b.set(bx + 1, by, hl); b.set(bx + 2, by, hl); b.set(bx + 3, by + 1, hd); b.set(bx, by + 1, hl);
    });
    var cv = b.canvas(); cv.ax = 1; cv.ay = 1;
    TCACHE[key] = cv;
    return cv;
  }

  window.VillageArt = {
    build: build, building: building, tree: tree, field: field, fieldKind: fieldKind, hash: hash, mulberry: mulberry,
    C: C, mix: mix, mul: mul, hex: hex, PAL: PAL, CAST: CAST, CHAR: { w: CW, h: CH, ax: CX, ay: CY },
    // low-level helpers for other art modules (packs/village/folk.js builds the story-scale cast and buildings with them)
    Buf: Buf, ascii: ascii, outline: outline, flipH: flipH, vox: vox, gable: gable, roofPal: roofPal
  };
})();
