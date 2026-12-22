/* AI Nation: story-scale art for the village pack ("folk"). Drawn by code, no image files.
 *
 * The village pack's own cast is 9 px tall: right for a whole map, too small to show who hands what to whom on a
 * phone. Folk are the same style (flat colours, dark soft outline, light from the top left, VillageArt palette) at
 * about 24 px, with faces (eyes, brows, mouths), outfits that change with wealth, and poses for the story scenes.
 * Buildings are voxel models rendered by VillageArt.vox (the same sprite-stacking look), sized to the folk.
 *
 *   VillageFolk.char(o) -> canvas   o: { look, tier, v, view:'front'|'side', face:'right'|'left', pose, f, expr,
 *                                         sash, cuffs, hat:false }
 *       looks  villager tycoon governor candidate ai journalist police judge inspector clerk
 *       tier   villagers only: 0 poor (muddy patched clothes, torn hem, bare feet), 1 plain, 2 well off (jacket,
 *              collar, buttons, cap or hat)
 *       poses  stand walk(f 0-3) give take push point cheer sign slump sit beg cuffed photo write gavel(f 0-1)
 *              carry vote wave inspect
 *       expr   neutral happy sad angry nervous shocked smug
 *     canvas.ax/ay  feet point; canvas.hand [dx,dy] the front hand (for held props) relative to the feet;
 *     canvas.top    dy of the top of the head or hat; canvas.cam [dx,dy] the camera lens (pose photo)
 *   VillageFolk.prop(name, f) -> canvas (ax, ay = bottom centre)   bag envelope coin sparkle ballot ballotbox desk
 *       board chest cuffs sash bowl hammer cardboard xmark check bars puff(f 0-3) paper newspaper tray
 *   VillageFolk.bubble(kind) -> canvas   heart cash angry tear sweat quest bang xmark zzz note
 *   VillageFolk.building(kind, o) -> canvas (ax, ay = front centre of the footprint; door, cell, sign rects)
 *       hut cottage house mansion factory hall court jail press stage
 *       o: { roof:[r,g,b], gold, v, stage (0-1 partly built), cracked, wall }
 *   VillageFolk.tree(v) -> canvas      VillageFolk.villager(i) -> look options for street villager i
 * All deterministic and cached by key.
 */
(function () {
  'use strict';
  var VA = window.VillageArt;
  if (!VA || !VA.vox) return;
  var C = VA.C, mix = VA.mix, mul = VA.mul, PAL = VA.PAL, Buf = VA.Buf, outline = VA.outline, hash = VA.hash, ascii = VA.ascii;
  var WHITE = [255, 255, 255], INK = [40, 32, 40];

  // ------------------------------------------------------------------ looks
  var SKIN = [C('#f2c9a0'), C('#e0aa7c'), C('#c08a5e'), C('#8a5a3c')];
  var HAIR = [C('#3a2a22'), C('#6b4428'), C('#a8743a'), C('#e2c27c'), C('#26242a'), C('#8e3a24'), C('#cfcac2')];
  var VSHIRTS = ['#4f7fbf', '#b0583e', '#5e8f56', '#c2a060', '#8a62a8', '#3e8a8a', '#c86a8a', '#6a7aa8', '#a8823e', '#5a9a6a'];
  var VPANTS = ['#4a3f36', '#3e4458', '#4a3f36', '#5a4a3a', '#3a3a48', '#46424a'];
  var STYLES = ['short', 'long', 'short', 'scarf', 'bun', 'short', 'long', 'scarf', 'short', 'bun'];
  var SCARF = ['#d86a6a', '#5a8ad8', '#e0b84a', '#7ab07a', '#b07ad8'];
  var LOOKS = {
    tycoon: { shirt: '#2a2630', pants: '#1e1c24', hair: 4, skin: 0, hat: 'top', hatC: '#18161c', band: '#b8323a', vshirt: true, tie: '#c8343e', chain: true, belly: true, shoeShine: true },
    governor: { shirt: '#2f4c86', pants: '#26304a', hair: 6, skin: 1, vshirt: true, tie: '#e8c64a', shoeShine: true },
    candidate: { shirt: '#2f8a72', pants: '#2e3a48', hair: 1, skin: 2, style: 'long', vshirt: true, shoeShine: true },
    ai: { robot: true, shirt: '#4a5a78', pants: '#343c50', vshirt: true, tie: '#5ff0ff' },
    robot: { robot: true, shirt: '#d08a3a', pants: '#5a5f6a', vshirt: true, tie: '#fff0c8' },
    journalist: { shirt: '#c9ad78', coat: true, pants: '#46424a', hair: 0, skin: 2, hat: 'news', hatC: '#6a5a4a', strap: true },
    police: { shirt: '#2c4688', pants: '#1f2a4a', hair: 0, skin: 3, hat: 'police', hatC: '#1c2850', badge: true, belt: true },
    judge: { shirt: '#26232c', robe: true, hair: 6, skin: 0, hat: 'wig', hatC: '#f2f0ea', jabot: true },
    inspector: { shirt: '#8a6a44', coat: true, pants: '#3e362c', hair: 4, skin: 0, hat: 'fedora', hatC: '#4a3a2a' },
    clerk: { shirt: '#d8d2c8', pants: '#3e5a8a', hair: 2, skin: 1, tie: '#3a6ad8' }
  };
  function villager(i) {
    var h = hash('vil' + i);
    return { shirt: VSHIRTS[i % VSHIRTS.length], pants: VPANTS[(h >> 3) % VPANTS.length], hair: [0, 1, 4, 5, 2, 0, 1, 3, 4, 5][i % 10],
      skin: [0, 1, 2, 1, 3, 0, 2, 1, 3, 2][i % 10], style: STYLES[i % STYLES.length], scarf: SCARF[i % SCARF.length] };
  }
  function resolve(o) {
    var K = o.look === 'villager' || !LOOKS[o.look] ? villager(o.v || 0) : LOOKS[o.look];
    var tier = o.look === 'villager' || !LOOKS[o.look] ? (o.tier == null ? 1 : o.tier) : 2;
    var shirt = C(K.shirt), pants = C(K.pants || '#3a3a48');
    var c = {
      K: K, tier: tier, skin: SKIN[K.skin || 0], hair: HAIR[K.hair || 0], shirt: shirt, pants: pants, shoe: C('#3a2c26'),
      hat: K.hatC ? C(K.hatC) : null, style: K.style || 'short', scarf: K.scarf ? C(K.scarf) : null
    };
    if (tier === 0) {
      // poor: the shirt fades to mud, two patches, a torn hem, worn trousers, bare feet
      c.shirt = mix(mix(shirt, C('#8a7a62'), 0.62), [90, 80, 70], 0.1);
      c.pants = mix(pants, C('#6a5a48'), 0.5);
      c.patchA = mix(C('#b89a6a'), shirt, 0.2); c.patchB = mix(C('#6a5a8a'), c.shirt, 0.35);
      c.shoe = mul(c.skin, 0.8); c.poor = true;
      if (c.scarf) c.scarf = mix(c.scarf, C('#8a7a62'), 0.6);
    } else if (tier === 2 && (o.look === 'villager' || !LOOKS[o.look])) {
      c.shirt = mix(shirt, WHITE, 0.08); c.jacket = true; c.shoeShine = true;
      if (c.style === 'short' && (o.v || 0) % 2 === 0) c.hatK = 'flatcap';
    }
    if (K.shoeShine) c.shoeShine = true;
    c.shirtD = mul(c.shirt, 0.76); c.shirtL = mix(c.shirt, WHITE, 0.16); c.pantsD = mul(c.pants, 0.8);
    c.skinD = mul(c.skin, 0.84); c.mouth = mix(mul(c.skin, 0.5), C('#8a2a2a'), 0.35);
    return c;
  }

  // ------------------------------------------------------------------ one character frame
  var CW = 36, CHH = 48, CX = 18, CY = 44;
  function paint(b, o, c) {
    var K = c.K, side = o.view === 'side', pose = o.pose || 'stand', f = o.f || 0, expr = o.expr || 'neutral';
    var sit = pose === 'sit' || pose === 'beg', by = sit ? 6 : 0, hd = 0;
    if (pose === 'slump') { by = 1; hd = 1; }
    var robe = !!K.robe, coat = !!K.coat;
    function P(x, y, col) { if (col) b.set(CX + x, CY + y, col); }
    function R(x0, y0, x1, y1, col) { for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) P(x, y, col); }
    var t0 = -14 + by, t1 = -7 + by, h0 = -22 + by + hd;
    var hand = [0, t0 + 7], cam = null;
    var tie = K.tie ? C(K.tie) : null, gold = PAL.gold, white = C('#f4f0e6'), metal = C('#b8c0cc'), metalD = C('#6e7684');

    // ---- legs and feet
    function legs() {
      var sh = c.shoe, shL = c.shoeShine ? mix(sh, WHITE, 0.35) : sh;
      if (sit) {
        if (side) { R(-3, -2, 3, -1, c.pants); R(4, -2, 5, 0, sh); P(5, -2, shL); }
        else { R(-4, -2, 3, -1, c.pants); P(-1, -1, c.pantsD); P(0, -1, c.pantsD); R(-4, 0, -2, 0, sh); R(1, 0, 3, 0, sh); }
        return;
      }
      if (robe) { R(side ? -3 : -4, -6, side ? 2 : 3, -1, c.shirt); if (!side) R(-1, -6, 0, -1, mul(c.shirt, 0.85)); R(side ? -2 : -3, 0, side ? 3 : -1, 0, sh); if (!side) R(1, 0, 3, 0, sh); return; }
      if (side) {
        var walk = pose === 'walk' && (f === 1 || f === 3);
        if (walk) {
          var back = f === 1 ? c.pantsD : c.pants, front = f === 1 ? c.pants : c.pantsD;
          R(-2, -6, 1, -5, c.pants);
          R(-3, -4, -2, -2, back); R(-4, -1, -2, 0, sh);          // back leg
          R(1, -4, 2, -2, front); R(2, -1, 4, 0, sh); P(4, -1, shL);   // front leg
        } else {
          R(-2, -6, 1, -2, c.pants); P(-2, -4, c.pantsD); P(-2, -3, c.pantsD);
          R(-2, -1, 2, 0, sh); P(2, -1, shL);
        }
        if (c.poor) { P(walk ? 1 : 0, -2, c.skin); P(walk ? 2 : 1, -2, c.skin); }
        return;
      }
      // front
      R(-3, -6, 2, -2, c.pants); R(-1, -3, 0, -2, c.pantsD);
      if (pose === 'walk' && (f === 1 || f === 3)) { var l = f === 1 ? -1 : 0; R(-3, -1, -1, l, sh); R(0, -1, 2, l === -1 ? 0 : -1, sh); }
      else { R(-3, -1, -1, 0, sh); R(0, -1, 2, 0, sh); if (c.shoeShine) { P(-3, -1, shL); P(0, -1, shL); } }
      if (c.poor) { R(-3, -2, -2, -2, c.skin); }   // a torn trouser leg
    }
    // ---- torso
    function torso() {
      var x0 = side ? -3 : -4, x1 = side ? 2 : 3;
      for (var y = t0; y <= t1; y++) for (var x = x0; x <= x1; x++) {
        var col = c.shirt;
        if (!side && x === x1) col = c.shirtD;
        if (side && x === x0) col = c.shirtD;
        if (y === t0 && (x === x0 || x === x1)) continue;       // round shoulders
        P(x, y, col);
      }
      if (K.belly && side) { R(x1 + 1, t0 + 3, x1 + 1, t0 + 6, c.shirt); }
      if (K.belly && !side) { P(x0 - 1, t0 + 4, c.shirt); P(x1 + 1, t0 + 4, c.shirtD); P(x0 - 1, t0 + 5, c.shirt); P(x1 + 1, t0 + 5, c.shirtD); }
      if (coat || robe) { // long coat down over the thighs
        var cy1 = robe ? -1 : -4;
        for (var yy = t1 + 1; yy <= cy1; yy++) for (var xx = x0; xx <= x1; xx++) P(xx, yy, (!side && xx === x1) || (side && xx === x0) ? c.shirtD : c.shirt);
        if (!side && coat) R(-1, t0 + 2, -1, cy1, c.shirtD);   // the coat's opening
      }
      if (side) {
        if (K.vshirt || c.jacket) { P(x1, t0, white); P(x1, t0 + 1, white); }
        if (tie) { P(x1, t0 + 1, tie); P(x1, t0 + 2, tie); P(x1, t0 + 3, tie); }
        if (K.badge) R(x1 - 1, t0 + 2, x1 - 1, t0 + 3, gold);
        if (K.belt) { R(x0, t1, x1, t1, C('#1a1a22')); P(x1, t1, gold); }
        if (K.jabot) { P(x1, t0, white); P(x1, t0 + 1, white); P(x1, t0 + 2, white); }
        if (K.strap) { for (var s = 0; s < 6; s++) P(x0 + Math.round(s * (x1 - x0) / 5), t0 + s, C('#3a2a1e')); }
        if (c.patchA) { R(x0 + 1, t0 + 2, x0 + 2, t0 + 3, c.patchA); }
        if (c.poor) for (var hx = x0; hx <= x1; hx += 2) P(hx, t1, c.pants);
        if (o.sash) for (var r = 0; r < 8; r++) { var sx = x0 + Math.round(r * (x1 - x0) / 7); P(sx, t0 + r, C('#d83a3a')); P(sx + (r < 7 ? 0 : -1), t0 + r + (r < 7 ? 1 : 0), C('#d83a3a')); P(sx - 1, t0 + r, gold); }
        if (K.robot) P(x1, t0 + 3, C('#7fe0f0'));
        return;
      }
      if (K.vshirt || c.jacket) {
        R(-2, t0, 1, t0, white); R(-1, t0 + 1, 0, t0 + 1, white);
        if (c.jacket && !tie) { P(-1, t0 + 3, gold); P(-1, t0 + 5, gold); }
      }
      if (tie) R(-1, t0 + 1, 0, t0 + 4, tie), P(-1, t0 + 5, mul(tie, 0.8));
      if (K.badge) R(-3, t0 + 1, -2, t0 + 2, gold);
      if (K.belt) { R(x0, t1 - 1, x1, t1 - 1, C('#1a1a22')); R(-1, t1 - 1, 0, t1 - 1, gold); }
      if (K.chain) { P(-3, t0 + 3, gold); P(-2, t0 + 4, gold); P(-1, t0 + 4, gold); P(1, t0 + 3, gold); }
      if (K.jabot) { R(-1, t0, 0, t0 + 2, white); }
      if (K.strap) for (var s2 = 0; s2 < 8; s2++) P(-4 + s2, t0 + s2, C('#3a2a1e'));
      if (K.robot) R(-1, t0 + 2, 0, t0 + 3, C('#7fe0f0'));
      if (c.patchA) { R(-3, t0 + 2, -2, t0 + 3, c.patchA); R(1, t0 + 5, 2, t0 + 5, c.patchB); }
      if (c.poor) for (var hx2 = x0; hx2 <= x1; hx2 += 2) P(hx2, t1, c.pants);
      if (o.sash) for (var r2 = 0; r2 < 8; r2++) { var sx2 = -4 + r2; P(sx2, t0 + r2, C('#d83a3a')); P(sx2 + 1, t0 + r2, C('#d83a3a')); P(sx2 + 2, t0 + r2, gold); }
      if (c.scarf && !o.hatOff) { R(-4, t0, 3, t0, c.scarf); R(-3, t0 + 1, 2, t0 + 1, mul(c.scarf, 0.85)); }
    }
    // ---- head
    function head() {
      var sk = c.skin, sd = c.skinD, hr = c.hair, ey = INK;
      if (expr === 'angry') { sk = mix(sk, C('#e05040'), 0.16); }
      if (K.robot) {
        var m = C('#b8c0cc'), md = C('#7e8696'), vis = expr === 'angry' ? C('#ff5a4a') : expr === 'sad' ? C('#5a8ae0') : expr === 'happy' ? C('#6af0a0') : C('#5ff0ff');
        if (side) { R(-3, h0, 4, h0 + 7, m); R(-3, h0, -3, h0 + 7, md); R(1, h0 + 3, 4, h0 + 4, vis); }
        else { R(-4, h0, 3, h0 + 7, m); R(3, h0, 3, h0 + 7, md); R(-3, h0 + 3, 2, h0 + 4, vis); if (expr === 'happy') { P(-2, h0 + 3, m); P(1, h0 + 3, m); } }
        P(0, h0 - 1, md); P(0, h0 - 2, md); P(0, h0 - 3, C('#ff5a4a'));
        return;
      }
      if (side) {
        R(-3, h0, 4, h0 + 7, sk); P(-3, h0, null); P(-3, h0 + 7, sd); P(4, h0 + 7, null);
        R(-1, h0 + 6, 3, h0 + 7, sk);
        P(5, h0 + 5, sk);                                          // nose
        R(-3, h0, 4, h0 + 2, hr); R(-3, h0 + 3, -1, h0 + 5, hr); P(-3, h0, null);
        if (c.style === 'long') { R(-3, h0 + 6, -2, h0 + 9, hr); }
        if (c.style === 'bun') { R(-4, h0 + 1, -4, h0 + 2, hr); R(-5, h0 + 1, -5, h0 + 2, mul(hr, 0.85)); }
        P(-1, h0 + 5, sd);                                         // ear
        // eye, brow, mouth
        P(2, h0 + 4, ey); P(2, h0 + 5, ey);
        if (expr === 'angry') { P(1, h0 + 3, ey); P(2, h0 + 3, null); P(3, h0 + 3, ey); }
        if (expr === 'sad') P(3, h0 + 3, ey);
        if (expr === 'shocked') P(2, h0 + 3, ey);
        var mo = c.mouth;
        if (expr === 'happy' || expr === 'smug') { P(3, h0 + 6, mo); P(4, h0 + 6, mo); P(4, h0 + 5, mo); if (expr === 'happy') P(1, h0 + 6, C('#f0a0a0')); }
        else if (expr === 'sad') { P(3, h0 + 7, mo); P(4, h0 + 7, mo); P(2, h0 + 6, C('#7ab8f0')); }
        else if (expr === 'shocked') { P(3, h0 + 6, mo); P(4, h0 + 6, mo); P(3, h0 + 7, mo); P(4, h0 + 7, mo); }
        else if (expr === 'nervous') { P(3, h0 + 7, mo); P(4, h0 + 6, mo); }
        else { P(3, h0 + 7, mo); P(4, h0 + 7, mo); }
        if (c.style === 'scarf' && !o.hatOff) {
          var scf = c.scarf || C('#5a8ad8'), scd = mul(scf, 0.82);
          R(-4, h0 - 1, 4, h0 + 2, scf); R(-4, h0 + 3, -1, h0 + 8, scd); R(-1, h0 + 3, -1, h0 + 7, scf); P(5, h0 + 1, null);
        }
        return;
      }
      // front
      R(-4, h0, 3, h0 + 7, sk); R(3, h0 + 1, 3, h0 + 7, sd);
      P(-4, h0, null); P(3, h0, null); P(-4, h0 + 7, null); P(3, h0 + 7, null);
      R(-4, h0, 3, h0 + 2, hr); P(-4, h0, null); P(3, h0, null);
      P(-4, h0 + 3, hr); P(3, h0 + 3, mul(hr, 0.85));
      if (c.style === 'long') { R(-5, h0 + 2, -5, h0 + 9, hr); R(4, h0 + 2, 4, h0 + 9, mul(hr, 0.85)); P(-4, h0 + 4, hr); P(3, h0 + 4, mul(hr, 0.85)); }
      if (c.style === 'bun') { R(-1, h0 - 2, 0, h0 - 1, hr); }
      if (o.pose === 'slump') {
        P(-2, h0 + 5, ey); P(1, h0 + 5, ey);
        P(-1, h0 + 7, c.mouth); P(0, h0 + 7, c.mouth);
      } else {
        P(-2, h0 + 4, ey); P(-2, h0 + 5, ey); P(1, h0 + 4, ey); P(1, h0 + 5, ey);
        if (expr === 'happy') { P(-2, h0 + 4, sk); P(1, h0 + 4, sk); }   // smiling eyes
      }
      var m2 = c.mouth;
      switch (expr) {
        case 'happy': P(-2, h0 + 6, m2); P(1, h0 + 6, m2); P(-1, h0 + 7, m2); P(0, h0 + 7, m2); P(-3, h0 + 6, C('#f0a0a0')); P(2, h0 + 6, C('#f0a0a0')); break;
        case 'smug': P(-1, h0 + 7, m2); P(0, h0 + 7, m2); P(1, h0 + 6, m2); P(1, h0 + 3, ey); break;
        case 'sad': P(-1, h0 + 6, m2); P(0, h0 + 6, m2); P(-2, h0 + 7, m2); P(1, h0 + 7, m2); P(-3, h0 + 3, ey); P(2, h0 + 3, ey); P(-2, h0 + 6, C('#7ab8f0')); break;
        case 'angry': P(-2, h0 + 7, m2); P(-1, h0 + 7, m2); P(0, h0 + 7, m2); P(1, h0 + 7, m2); P(-3, h0 + 3, ey); P(-2, h0 + 3, null); P(-1, h0 + 3, ey); P(0, h0 + 3, ey); P(2, h0 + 3, ey); break;
        case 'nervous': P(-2, h0 + 7, m2); P(-1, h0 + 6, m2); P(0, h0 + 7, m2); P(1, h0 + 6, m2); break;
        case 'shocked': P(-1, h0 + 6, m2); P(0, h0 + 6, m2); P(-1, h0 + 7, m2); P(0, h0 + 7, m2); break;
        default: if (o.pose !== 'slump') { P(-1, h0 + 7, m2); P(0, h0 + 7, m2); }
      }
      if (c.style === 'scarf' && !o.hatOff) {
        var sc = c.scarf || C('#5a8ad8'), scd2 = mul(sc, 0.82);
        R(-5, h0 - 1, 4, h0 + 1, sc); R(-5, h0 + 2, -4, h0 + 8, sc); R(3, h0 + 2, 4, h0 + 8, scd2); R(-3, h0 + 8, 2, h0 + 8, sc);
        P(-5, h0 - 1, null); P(4, h0 - 1, null);
      }
    }
    var hatTop = h0 - (c.style === 'bun' ? 2 : 0);
    function hat() {
      var k = o.hatOff ? null : (K.hat || c.hatK);
      if (!k) return;
      var hc = c.hat || C('#5a4a3a'), hdk = mul(hc, 0.72), x0 = side ? -3 : -4, x1 = side ? 4 : 3;
      switch (k) {
        case 'top': R(x0 + 1, h0 - 7, x1 - 1, h0 - 1, hc); R(x0 + 1, h0 - 2, x1 - 1, h0 - 2, C(K.band || '#b8323a')); R(x0 - 1, h0, x1 + 1, h0, hc); R(x1 - 1, h0 - 7, x1 - 1, h0 - 1, hdk); hatTop = h0 - 7; break;
        case 'police': R(x0, h0 - 3, x1, h0, hc); R(x0, h0 + 1, x1 + (side ? 1 : 0), h0 + 1, C('#141420')); R(side ? 1 : -1, h0 - 2, side ? 2 : 0, h0 - 1, gold); hatTop = h0 - 3; break;
        case 'news': R(x0, h0 - 2, x1, h0 + 1, hc); R(x0 + 1, h0 - 2, x1 - 1, h0 - 2, mix(hc, WHITE, 0.15)); if (side) R(x1, h0 + 1, x1 + 2, h0 + 1, hdk); else R(x0 + 1, h0 + 2, x1 - 1, h0 + 2, hdk); hatTop = h0 - 2; break;
        case 'fedora': R(x0 + 1, h0 - 4, x1 - 1, h0 - 1, hc); R(x0 + 1, h0 - 1, x1 - 1, h0 - 1, C('#2a1e16')); R(x0 - 1, h0, x1 + 1, h0, hdk); hatTop = h0 - 4; break;
        case 'wig': R(x0, h0 - 2, x1, h0 + 1, hc); if (!side) { R(-6, h0 + 1, -5, h0 + 8, hc); R(4, h0 + 1, 5, h0 + 8, mul(hc, 0.9)); for (var y = h0 + 2; y <= h0 + 8; y += 2) { P(-6, y, mul(hc, 0.82)); P(5, y, mul(hc, 0.8)); } }
          else { R(-5, h0, -3, h0 + 8, hc); for (var y2 = h0 + 1; y2 <= h0 + 8; y2 += 2) P(-5, y2, mul(hc, 0.82)); } hatTop = h0 - 2; break;
        case 'flatcap': R(x0, h0 - 1, x1, h0 + 1, hc); if (side) R(x1, h0 + 1, x1 + 2, h0 + 1, hdk); else R(x0, h0 + 2, x1, h0 + 2, hdk); hatTop = h0 - 1; break;
      }
    }
    // ---- arms: front view uses both, side view the near arm (+ the far arm, darker, for some poses)
    function arm(pts, handPts, sleeve, hc2) { pts.forEach(function (p) { P(p[0], p[1], sleeve || c.shirtD); }); handPts.forEach(function (p) { P(p[0], p[1], hc2 || (K.robot ? C('#b8c0cc') : c.skin)); }); }
    function sq(x, y) { return [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]]; }
    function col(x, y0, y1) { var a = []; for (var y = y0; y <= y1; y++) { a.push([x, y]); a.push([x + 1, y]); } return a; }
    function frontArms() {
      var sl = c.shirtD, sl2 = mul(c.shirt, 0.9);
      if (c.jacket || K.coat || K.robe) sl2 = c.shirt;
      var L = -6, Rx = 4;
      if (K.belly) { L = -7; Rx = 5; }
      switch (pose) {
        case 'cheer': case 'sign':
          arm(col(L - 1, t0 - 7, t0), sq(L - 1, t0 - 9), sl2); arm(col(Rx + 1, t0 - 7, t0), sq(Rx + 1, t0 - 9), sl);
          hand = [Rx + 2, t0 - 9]; break;
        case 'wave':
          arm(col(L, t0 + 1, t0 + 5), sq(L, t0 + 6), sl2);
          arm(col(Rx + 1 + (f % 2), t0 - 6, t0), sq(Rx + 1 + (f % 2), t0 - 8), sl); hand = [Rx + 2, t0 - 8]; break;
        case 'cuffed': case 'beg':
          if (pose === 'beg') {
            arm(col(L, t0 + 1, t0 + 5), sq(L, t0 + 6), sl2);
            arm([[Rx, t0 + 1], [Rx + 1, t0 + 1], [Rx, t0 + 2], [Rx + 1, t0 + 2], [Rx - 1, t0 + 3], [Rx, t0 + 3], [Rx - 1, t0 + 4], [Rx, t0 + 4]], sq(Rx - 2, t0 + 5), sl);
            hand = [Rx - 1, t0 + 6]; break;
          }
          arm([[L, t0 + 1], [L + 1, t0 + 1], [L, t0 + 2], [L + 1, t0 + 2], [L + 1, t0 + 3], [L + 2, t0 + 3], [L + 2, t0 + 4], [L + 3, t0 + 4]], [[-2, t0 + 5], [-1, t0 + 5], [-2, t0 + 6], [-1, t0 + 6]], sl2);
          arm([[Rx, t0 + 1], [Rx + 1, t0 + 1], [Rx, t0 + 2], [Rx + 1, t0 + 2], [Rx - 1, t0 + 3], [Rx, t0 + 3], [Rx - 2, t0 + 4], [Rx - 1, t0 + 4]], [[0, t0 + 5], [1, t0 + 5], [0, t0 + 6], [1, t0 + 6]], sl);
          if (o.cuffs) { R(-3, t0 + 5, -2, t0 + 5, metal); R(1, t0 + 5, 2, t0 + 5, metal); P(-1, t0 + 4, metalD); P(0, t0 + 4, metalD); P(-3, t0 + 6, metalD); P(2, t0 + 6, metalD); }
          hand = [-1, t0 + 6]; break;
        case 'vote':
          arm(col(L, t0 + 1, t0 + 5), sq(L, t0 + 6), sl2);
          arm([[Rx, t0 + 1], [Rx + 1, t0 + 1], [Rx, t0], [Rx + 1, t0], [Rx, t0 - 1], [Rx + 1, t0 - 1]], sq(Rx, t0 - 3), sl); hand = [Rx + 1, t0 - 3]; break;
        default:   // stand, slump, sit, walk (front)
          var sw = pose === 'walk' ? (f === 1 ? 1 : f === 3 ? -1 : 0) : 0, dy = pose === 'slump' ? 1 : 0;
          arm(col(L, t0 + 1 + dy, t0 + 5 + dy - (sw > 0 ? 1 : 0)), sq(L, t0 + 6 + dy - (sw > 0 ? 1 : 0)), sl2);
          arm(col(Rx, t0 + 1 + dy, t0 + 5 + dy - (sw < 0 ? 1 : 0)), sq(Rx, t0 + 6 + dy - (sw < 0 ? 1 : 0)), sl);
          hand = [Rx + 1, t0 + 7 + dy];
      }
    }
    function sideArm(far) {
      var sl = far ? mul(c.shirtD, 0.8) : c.shirtD, hc2 = far ? c.skinD : null;
      if (K.robot) { hc2 = far ? C('#7e8696') : C('#b8c0cc'); }
      switch (pose) {
        case 'walk':
          var s = (f === 1 ? 1 : f === 3 ? -1 : 0) * (far ? -1 : 1);
          if (s > 0) arm([[0, t0 + 1], [1, t0 + 1], [0, t0 + 2], [1, t0 + 2], [1, t0 + 3], [2, t0 + 3], [1, t0 + 4], [2, t0 + 4]], sq(2, t0 + 5), sl, hc2);
          else if (s < 0) arm([[-1, t0 + 1], [0, t0 + 1], [-1, t0 + 2], [0, t0 + 2], [-2, t0 + 3], [-1, t0 + 3], [-2, t0 + 4], [-1, t0 + 4]], sq(-3, t0 + 5), sl, hc2);
          else arm(col(-1, t0 + 1, t0 + 5), sq(-1, t0 + 6), sl, hc2);
          if (!far) hand = s > 0 ? [3, t0 + 6] : s < 0 ? [-2, t0 + 6] : [0, t0 + 7];
          return;
        case 'give': case 'take': case 'push': case 'inspect':
          var hy = pose === 'take' ? t0 + 2 : t0 + 2, ex = far ? -1 : 0;
          arm([[-1 + ex, hy], [0 + ex, hy], [1 + ex, hy], [2 + ex, hy], [3 + ex, hy], [-1 + ex, hy + 1], [0 + ex, hy + 1], [1 + ex, hy + 1], [2 + ex, hy + 1], [3 + ex, hy + 1]],
            pose === 'push' ? [[4 + ex, hy - 1], [5 + ex, hy - 1], [4 + ex, hy], [5 + ex, hy], [4 + ex, hy + 1], [5 + ex, hy + 1]] : sq(4 + ex, hy), sl, hc2);
          if (!far) hand = [5, hy + 1];
          return;
        case 'point':
          arm([[0, t0 + 1], [1, t0 + 1], [1, t0], [2, t0], [3, t0 - 1], [4, t0 - 1], [2, t0 + 1], [3, t0]], [[5, t0 - 2], [6, t0 - 2], [5, t0 - 1], [6, t0 - 1], [7, t0 - 2]], sl, hc2);
          if (!far) hand = [6, t0 - 2];
          return;
        case 'cheer': case 'sign':
          arm(col(0, t0 - 6, t0 + 1), sq(0, t0 - 8), sl, hc2); if (!far) hand = [1, t0 - 8]; return;
        case 'cuffed':
          if (far) return;
          arm([[-1, t0 + 1], [0, t0 + 1], [-1, t0 + 2], [0, t0 + 2], [0, t0 + 3], [1, t0 + 3], [1, t0 + 4], [2, t0 + 4]], sq(2, t0 + 5), sl);
          if (o.cuffs) { R(2, t0 + 5, 3, t0 + 5, metal); P(4, t0 + 5, metalD); P(4, t0 + 6, metal); }
          hand = [3, t0 + 6]; return;
        case 'photo':
          if (far) return;
          arm([[0, t0 + 1], [1, t0 + 1], [1, t0], [2, t0], [2, t0 - 1], [3, t0 - 1]], sq(3, t0 - 3), sl);
          // the camera in front of the face
          var cy = h0 + 2;
          R(3, cy, 8, cy + 4, C('#2a2a32')); R(4, cy - 1, 5, cy - 1, C('#2a2a32')); R(7, cy + 1, 8, cy + 3, C('#9ad0f0')); P(8, cy + 1, WHITE); P(3, cy, C('#5a5a66'));
          cam = [9, cy + 2]; hand = [4, t0 - 2];
          return;
        case 'write':
          if (far) return;
          var wx = f % 2;
          arm([[0, t0 + 1], [1, t0 + 1], [0, t0 + 2], [1, t0 + 2], [1, t0 + 3], [2, t0 + 3], [2, t0 + 4], [3, t0 + 4]], sq(3 + wx, t0 + 5), sl);
          P(5 + wx, t0 + 3, C('#2a2a30')); P(5 + wx, t0 + 4, C('#2a2a30'));
          hand = [4 + wx, t0 + 6]; return;
        case 'gavel':
          if (far) return;
          var wood = C('#7a4a2a'), woodL = C('#a8703e');
          if (f === 0) {
            arm([[0, t0 + 1], [1, t0 + 1], [0, t0], [1, t0], [1, t0 - 1], [2, t0 - 1], [1, t0 - 2], [2, t0 - 2]], sq(2, t0 - 4), sl);
            R(4, t0 - 4, 6, t0 - 4, wood); R(6, t0 - 7, 8, t0 - 2, woodL); R(8, t0 - 7, 8, t0 - 2, wood);
            hand = [3, t0 - 4];
          } else {
            arm([[0, t0 + 1], [1, t0 + 1], [1, t0 + 2], [2, t0 + 2], [3, t0 + 2], [4, t0 + 2], [3, t0 + 3], [4, t0 + 3]], sq(5, t0 + 2), sl);
            R(7, t0 + 3, 9, t0 + 3, wood); R(9, t0 + 1, 12, t0 + 5, woodL); R(12, t0 + 1, 12, t0 + 5, wood);
            hand = [6, t0 + 3];
          }
          return;
        case 'carry':
          if (far) return;
          arm([[0, t0 + 1], [1, t0 + 1], [1, t0], [2, t0], [1, t0 - 1], [2, t0 - 1]], sq(1, t0 - 3), sl); hand = [1, t0 - 4]; return;
        case 'vote':
          if (far) return;
          arm([[0, t0 + 1], [1, t0 + 1], [1, t0 + 2], [2, t0 + 2], [2, t0 + 3], [3, t0 + 3]], sq(3, t0 + 4), sl); hand = [4, t0 + 4]; return;
        case 'slump':
          if (far) return;
          arm(col(-1, t0 + 2, t0 + 6), sq(-1, t0 + 7), sl); hand = [0, t0 + 8]; return;
        default:
          if (far) return;
          arm(col(-1, t0 + 1, t0 + 5), sq(-1, t0 + 6), sl, hc2); hand = [0, t0 + 7];
      }
    }

    // ---- paint in depth order
    if (side) {
      if (pose === 'walk' || pose === 'push' || pose === 'take' || pose === 'cheer' || pose === 'sign') sideArm(true);
      legs(); torso(); head(); hat(); sideArm(false);
    } else {
      legs(); torso(); head(); hat(); frontArms();
    }
    return { hand: hand, top: hatTop, cam: cam };
  }

  var CACHE = {};
  function canvasOf(b) { var cv = b.canvas(); return cv; }
  function char(o) {
    o = o || {};
    var key = ['ch', o.look, o.tier, o.v, o.view, o.face, o.pose, o.f, o.expr, o.sash ? 1 : 0, o.cuffs ? 1 : 0, o.hatOff ? 1 : 0].join('|');
    if (CACHE[key]) return CACHE[key];
    var c = resolve(o), b = new Buf(CW, CHH);
    var m = paint(b, o, c);
    outline(b, null);
    var left = o.view === 'side' && o.face === 'left';
    if (left) b = VA.flipH(b);
    var cv = canvasOf(b);
    cv.ax = left ? CW - 1 - CX : CX; cv.ay = CY;
    cv.hand = [left ? -m.hand[0] : m.hand[0], m.hand[1]];
    cv.top = m.top - 1;
    cv.cam = m.cam ? [left ? -m.cam[0] : m.cam[0], m.cam[1]] : null;
    CACHE[key] = cv;
    return cv;
  }

  // ------------------------------------------------------------------ props (ASCII, bottom-centre anchor)
  var K_ = C('#2a2228');
  var PROPS = {
    bag: { pal: { k: K_, w: C('#d8b878'), W: C('#efd8a0'), d: C('#a8844e'), t: C('#8a5a34'), g: C('#2f8a4a'), G: C('#1f6a38') },
      rows: ['....ttt....', '...tkkkt...', '....kWk....', '..kkWWWkk..', '.kWWWWWWdk.', 'kWWWWgWWWdk', 'kWWWgggWWdk', 'kWWWgWWWWdk', 'kWWWgggWWdk', 'kWWWWWgWWdk', 'kWWWgggWWdk', 'kWWWWgWWddk', '.kddddddddk', '..kkkkkkk..'] },
    sack: { pal: { k: K_, w: C('#d8b878'), W: C('#efd8a0'), d: C('#a8844e'), t: C('#8a5a34'), y: C('#f2c13d'), Y: C('#a8761c') },
      rows: ['.....ttt......', '....tkkkt.....', '.....kWk......', '...kkWWWkk....', '..kWWWWWWWk...', '.kWWWWWWWWWk..', 'kWWWWyyyWWWdk.', 'kWWWyYWWyWWWdk', 'kWWWyWyyWWWWdk', 'kWWWWyyWyWWWdk', 'kWWWyWWWyWWWdk', 'kWWWWyyyWWWddk', '.kWWWWWWWWddk.', '..kddddddddk..', '...kkkkkkkk...'] },
    envelope: { pal: { k: K_, w: C('#f6f2e6'), g: C('#c8c2b0'), m: C('#2f8a4a') },
      rows: ['kkkkkkkkk', 'kgwwwwwgk', 'kwgwwwgwk', 'kwwgwgwmk', 'kwwwgwwmk', 'kkkkkkkkk'] },
    coin: { pal: { y: C('#f2c13d'), Y: C('#a8761c'), w: C('#fff2a8') }, rows: ['.yy.', 'ywyY', 'yyyY', '.YY.'] },
    ballot: { pal: { k: K_, w: C('#fbf8f0'), b: C('#3a6ad8') }, rows: ['kkkkk', 'kwwwk', 'kwwbk', 'kbwbk', 'kwbwk', 'kkkkk'] },
    ballotbox: { pal: { k: K_, w: C('#a8783e'), W: C('#c99a5a'), d: C('#7a5428'), b: C('#3a6ad8'), B: C('#2a4ab0'), s: C('#1a1214'), x: C('#fbf8f0') },
      rows: ['kkkkkkkkkkkkkkkk', 'kWWWWWWWWWWWWWWk', 'kWWWWWssssWWWWWk', 'kWWWWWWWWWWWWWWk', 'kkkkkkkkkkkkkkkk', 'kwwwwwwwwwwwwwdk', 'kbbbbbbbbbbbbbBk', 'kbbbbbbbbbbxbbBk', 'kbbbbbbbbbxbbbBk', 'kbbbbxbbbxbbbbBk', 'kbbbbbxbxbbbbbBk', 'kbbbbbbxbbbbbbBk', 'kbbbbbbbbbbbbbBk', 'kwwwwwwwwwwwwwdk', 'kddddddddddddddk', 'kkkkkkkkkkkkkkkk'] },
    desk: { pal: { k: C('#2a1e16'), w: C('#8a5a34'), W: C('#b07a48'), L: C('#c99a5a'), d: C('#5e3c24') },
      rows: ['kkkkkkkkkkkkkkkkkkkkkkkk', 'kLLLLLLLLLLLLLLLLLLLLLLk', 'kWWWWWWWWWWWWWWWWWWWWWWk', 'kkkkkkkkkkkkkkkkkkkkkkkk', 'kwwwwwwwwwwwwwwwwwwwwwdk', 'kwdddwwwwwwwwwwwwwdddwdk', 'kwwwwwwwwwwwwwwwwwwwwwdk', 'kwdddwwwwwwwwwwwwwdddwdk', 'kwwwwwwwwwwwwwwwwwwwwwdk', 'kddddddddddddddddddddddk', 'kdk..................kdk', 'kdk..................kdk', 'kkk..................kkk'] },
    board: { pal: { k: C('#2a1e16'), w: C('#8a5a34'), W: C('#b07a48'), c: C('#dcc08a'), C: C('#c8a874'), d: C('#5e3c24') },
      rows: ['kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', 'kWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWk', 'kWkkkkkkkkkkkkkkkkkkkkkkkkkkkkWk', 'kWkccccCccccccccCcccccccccCcckWk', 'kWkcCccccccCccccccccCccccccccckWk'.slice(0, 32), 'kWkccccccccccccCcccccccccccCckWk', 'kWkcccCcccccccccccccCccccccccckWk'.slice(0, 32), 'kWkcccccccccCcccccccccccccccckWk', 'kWkcCccccccccccccCcccccccCccckWk', 'kWkcccccccCcccccccccccccccccckWk', 'kWkccccccccccccccccCcccccccccckWk'.slice(0, 32), 'kWkcccCcccccccccccccccccCcccckWk', 'kWkccccccccccCcccccccccccccccckWk'.slice(0, 32), 'kWkkkkkkkkkkkkkkkkkkkkkkkkkkkkWk', 'kddddddddddddddddddddddddddddddk', 'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', '...kdk..................kdk.....'.slice(0, 32), '...kdk..................kdk.....'.slice(0, 32), '...kdk..................kdk.....'.slice(0, 32), '...kdk..................kdk.....'.slice(0, 32), '...kkk..................kkk.....'.slice(0, 32)] },
    chest: { pal: { k: K_, w: C('#8a5a34'), W: C('#b07a48'), d: C('#5e3c24'), y: C('#f2c13d'), Y: C('#a8761c'), m: C('#a9b2c0') },
      rows: ['..yyYyy.yyYy..', '.yYyyyYyyyyYy.', 'kkkkkkkkkkkkkk', 'kWWWWWWWWWWWWk', 'kmmmmmmmmmmmmk', 'kwwwwwwyywwwwk', 'kwwwwwwYYwwwwk', 'kwwwwwwwwwwwwk', 'kmmmmmmmmmmmmk', 'kddddddddddddk', 'kkkkkkkkkkkkkk'] },
    cuffs: { pal: { k: K_, m: C('#c8d0dc'), M: C('#7e8696') }, rows: ['.mmm...mmm.', 'mk.MMMMMk.m', 'm.m.....m.m', '.mm.....mm.'] },
    sash: { pal: { r: C('#d83a3a'), R: C('#a82a2a'), y: C('#f2c13d') }, rows: ['yr......', 'yrr.....', '.yrr....', '..yrr...', '...yrr..', '....yrr.', '.....yrr', '......yR'] },
    bowl: { pal: { k: K_, w: C('#9aa2ac'), W: C('#e2e6ea'), d: C('#5a626c') }, rows: ['kkkkkkkk', 'kddddddk', 'kWWWWWWk', '.kwwwwk.', '..kkkk..'] },
    hammer: { pal: { k: K_, m: C('#8a929e'), M: C('#6a727e'), w: C('#a8783e') }, rows: ['kkkk.....', 'kmMkkkkkk', 'kmMkwwwwk', 'kkkkkkkkk'] },
    cardboard: { pal: { k: K_, c: C('#d2b27a'), C: C('#b8955e') }, rows: ['kkkkkkkkkkkkkkkkkk', 'kccccccccccccccCck', 'kccccccccccccccccC'.slice(0, 17) + 'k', 'kccccccccccccccccck', 'kcccccccccccccccCck', 'kccccccccccccccccck', 'kCcccccccccccccccck', 'kkkkkkkkkkkkkkkkkk'] },
    xmark: { pal: { k: C('#4a0e12'), r: C('#e8343a'), R: C('#ff6a6a') },
      rows: ['kkk.....kkk', 'kRrk...kRrk', 'krrrk.krrrk', '.krrrkrrrk.', '..krrrrrk..', '...krrrk...', '..krrrrrk..', '.krrrkrrrk.', 'krrrk.krrrk', 'krrk...krrk', 'kkk.....kkk'] },
    check: { pal: { k: C('#0e3a1a'), g: C('#3ac85a'), G: C('#8af0a0') },
      rows: ['.........kkk', '........kGgk', '.......kggk.', 'kkk...kggk..', 'kGgk.kggk...', '.kggkggk....', '..kgggk.....', '...kgk......', '....k.......'] },
    paper: { pal: { k: K_, w: C('#fbf8f0'), g: C('#b8b2a4') }, rows: ['kkkkkkk', 'kwwwwwk', 'kwgggwk', 'kwwwwwk', 'kwggwwk', 'kwwwwwk', 'kkkkkkk'] },
    newspaper: { pal: { k: K_, w: C('#f2eee0'), g: C('#8a867c'), d: C('#2a2a30') }, rows: ['kkkkkkkkkk', 'kddddddddk', 'kwwwwwwwwk', 'kggwwgggwk', 'kggwwwwwwk', 'kwwwwgggwk', 'kkkkkkkkkk'] },
    tray: { pal: { k: K_, w: C('#8a5a34'), W: C('#b07a48') }, rows: ['kkkkkkkkkkkk', 'kWWWWWWWWWWk', 'kkkkkkkkkkkk'] },
    stool: { pal: { k: K_, w: C('#8a5a34'), W: C('#b07a48') }, rows: ['kkkkkkkk', 'kWWWWWWk', 'kkkkkkkk', '.kw..wk.', '.kw..wk.', '.kk..kk.'] },
    stage: { pal: { k: C('#2a1e16'), w: C('#8a5a34'), W: C('#b07a48'), L: C('#c99a5a'), r: C('#c83a3a'), R: C('#a82a2a'), y: C('#f2c13d') },
      rows: ['kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', 'kLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLk', 'kWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWk', 'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', 'krrRyrrRyrrRyrrRyrrRyrrRyrrRyrrRyrrRyrrk', 'krrRrrrRrrrRrrrRrrrRrrrRrrrRrrrRrrrRrrrk', 'kRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRk', 'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk', 'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk'] }
  };
  function bars(w, h, open) {
    var b = new Buf(w, h), iron = C('#3a3e48'), ironL = C('#7a8292');
    for (var x = 0; x < w; x++) { b.set(x, 0, iron); b.set(x, 1, ironL); b.set(x, h - 1, iron); b.set(x, Math.floor(h / 2), iron); }
    for (var xx = 1; xx < w; xx += 3) for (var y = 0; y < h; y++) { b.set(xx, y, iron); if (y % 4 === 1) b.set(xx, y, ironL); }
    return b;
  }
  function puff(f) {
    var r = [3, 5, 6, 6][f], a = [1, 1, 0.8, 0.45][f], b = new Buf(17, 15), wc = C('#fbf8f0'), sh = C('#d8d2c6');
    [[8, 8, r], [4, 9, r - 1], [12, 9, r - 1], [8, 5, r - 1]].forEach(function (q) {
      for (var y = -q[2]; y <= q[2]; y++) for (var x = -q[2]; x <= q[2]; x++) if (x * x + y * y <= q[2] * q[2] + 1) b.set(q[0] + x, q[1] + y, y > q[2] * 0.4 ? sh : wc, a);
    });
    return b;
  }
  function sparkle(f) {
    var b = new Buf(9, 9), w = C('#fffbe0'), y = C('#f2c13d'), r = [1, 3, 4, 2][f];
    for (var i = -r; i <= r; i++) { b.set(4 + i, 4, Math.abs(i) < 2 ? w : y); b.set(4, 4 + i, Math.abs(i) < 2 ? w : y); }
    if (f === 2) { b.set(3, 3, y); b.set(5, 5, y); b.set(3, 5, y); b.set(5, 3, y); }
    return b;
  }
  function prop(name, f) {
    var key = 'p|' + name + '|' + (f || 0);
    if (CACHE[key]) return CACHE[key];
    var b;
    if (name === 'bars') b = bars(f && f.w || 20, f && f.h || 16);
    else if (name === 'puff') b = puff(f || 0);
    else if (name === 'sparkle') b = sparkle(f || 0);
    else { var p = PROPS[name]; if (!p) throw new Error('no prop ' + name); b = ascii(p.rows.map(function (r) { return r.slice(0, p.rows[0].length); }), p.pal); if (name !== 'xmark' && name !== 'check' && name !== 'sash') outline(b, null); }
    var cv = b.canvas(); cv.ax = b.w >> 1; cv.ay = b.h;
    CACHE[key] = cv;
    return cv;
  }

  // ------------------------------------------------------------------ speech-bubble emotes
  var ICON = {
    heart: { c: { r: C('#e8445a'), R: C('#ff9aaa') }, r: ['.rr.rr.', 'rRrrrrr', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'] },
    cash: { c: { g: C('#2f8a4a'), G: C('#1f6a38') }, r: ['...g...', '.GGGGG.', '.G.g...', '.GGGGG.', '...g.G.', '.GGGGG.', '...g...'] },
    angry: { c: { r: C('#e0343a') }, r: ['.r...r.', 'rr...rr', '.......', '.......', '.......', 'rr...rr', '.r...r.'] },
    tear: { c: { b: C('#3a8ae0'), B: C('#9ad0ff') }, r: ['...b...', '...b...', '..bBb..', '.bBbbb.', '.bbbbb.', '.bbbbb.', '..bbb..'] },
    sweat: { c: { b: C('#5aa8e8'), B: C('#bfe4ff') }, r: ['.....b.', '....bb.', '...bBb.', '...bbb.', '....b..', '.b.....', 'bBb....'] },
    quest: { c: { k: C('#3a46c8') }, r: ['.kkkkk.', 'kk...kk', '.....kk', '...kkk.', '...kk..', '.......', '...kk..'] },
    bang: { c: { r: C('#e0343a') }, r: ['..rrr..', '..rrr..', '..rrr..', '...r...', '...r...', '.......', '..rrr..'] },
    xmark: { c: { r: C('#e0343a') }, r: ['rr...rr', '.rr.rr.', '..rrr..', '...r...', '..rrr..', '.rr.rr.', 'rr...rr'] },
    zzz: { c: { k: C('#3a46c8') }, r: ['...kkkk', '.....k.', '....kkk', 'kkk....', '..k....', '.k.....', 'kkk....'] },
    note: { c: { k: C('#262630') }, r: ['...kkkk', '...k..k', '...k..k', '...k..k', '.kkk.kk', 'kkkkkkk', '.kk.kk.'] },
    smile: { c: { y: C('#f2c13d'), k: C('#4a3a10') }, r: ['.yyyyy.', 'yyyyyyy', 'yykyky.'.slice(0, 7), 'yyyyyyy', 'ykyyyky', 'yykkkyy', '.yyyyy.'] }
  };
  function bubble(kind) {
    var key = 'b|' + kind;
    if (CACHE[key]) return CACHE[key];
    var b = new Buf(15, 15), wc = C('#fbf8f0'), oc = C('#2a2630');
    b.rect(1, 1, 13, 10, wc); b.rect(2, 0, 11, 1, wc); b.rect(2, 11, 11, 1, wc);
    b.set(6, 12, wc); b.set(7, 12, wc); b.set(7, 13, wc);
    outline(b, oc);
    var e = ICON[kind];
    if (e) for (var y = 0; y < e.r.length; y++) for (var x = 0; x < 7; x++) { var ch = e.r[y].charAt(x); if (ch !== '.' && e.c[ch]) b.set(4 + x, 2 + y, e.c[ch]); }
    var cv = b.canvas(); cv.ax = 7; cv.ay = 15;
    CACHE[key] = cv;
    return cv;
  }

  // ------------------------------------------------------------------ buildings (voxel models at folk scale)
  // material ids follow art.js: 1 roof 2 wall 3 glass 4 door 5 dark wood 6 stone 7 brick 8 lit window 9 wood
  // 10 concrete 11 roof band 12 thatch 13 white trim 14 gold 15 dark opening
  function palFor(roof, o) {
    var rp = VA.roofPal(roof);
    var pal = { 1: rp, 2: { top: PAL.plaster, front: PAL.plaster, wall: true }, 3: { top: PAL.glass, front: PAL.glass, wall: true }, 4: { top: PAL.door, front: PAL.door, wall: true },
      5: { top: PAL.woodD, front: PAL.woodD, wall: true }, 6: { top: PAL.stoneL, front: PAL.stone }, 7: { top: PAL.brick, front: PAL.brick, wall: true }, 8: { top: PAL.lit, front: PAL.lit, wall: true },
      9: { top: PAL.woodL, front: PAL.wood, wall: true }, 10: { top: PAL.concreteL, front: PAL.concrete }, 11: { top: mix(roof, WHITE, 0.3), front: roof }, 12: { top: PAL.thatchL, front: PAL.thatchD, topF: PAL.thatch, slope: true },
      13: { top: C('#f7f4ec'), front: C('#e6e0d0') }, 14: { top: PAL.gold, front: C('#c9962b') }, 15: { top: C('#2a2a30'), front: C('#202026'), wall: true }, 16: { top: C('#4a6ab0'), front: C('#3a5aa0'), wall: true } };
    if (o && o.gold) pal[1] = { top: C('#ffe27a'), topF: C('#f2c13d'), front: C('#c9962b'), slope: true };
    return pal;
  }
  function inRect(x, z, r) { return x >= r[0] && x < r[0] + r[2] && z >= r[1] && z < r[1] + r[3]; }
  function onEdge(x, z, r) { return x === r[0] || x === r[0] + r[2] - 1 || z === r[1] || z === r[1] + r[3] - 1; }
  // a gabled building from a spec: front-wall door, windows (framed), trim rows, corner posts, chimney, porch
  function gableSpec(s) {
    var fy = s.d - 2;
    var M = VA.gable(s.w, s.d, s.wallH, s.ridgeH, function (x, y, z) {
      if (y !== fy) return s.wall;
      if (s.door && inRect(x, z, s.door)) return onEdge(x, z, [s.door[0], s.door[1], s.door[2], s.door[3] + 1]) && z === s.door[3] - 1 ? 5 : (x === s.door[0] || x === s.door[0] + s.door[2] - 1 ? 5 : s.doorMat || 4);
      for (var i = 0; i < (s.windows || []).length; i++) { var r = s.windows[i]; if (inRect(x, z, r)) return onEdge(x, z, r) ? (s.frame || 5) : (s.lit && (x + z + i) % 7 === 0 ? 8 : 3); }
      if (s.trim && s.trim.indexOf(z) >= 0) return s.trimMat || 5;
      if (s.posts && (x === 1 || x === s.w - 2)) return s.posts;
      if (s.base && z === 0) return s.base;
      return s.wall;
    }, { porch: s.porch, above: s.chimney ? function (x, y, z) { var ch = s.chimney; return x >= ch[0] && x < ch[0] + 3 && y >= ch[1] && y < ch[1] + 2 && z < ch[2] ? 7 : 0; } : null });
    if (s.chimney) M.h = Math.max(M.h, s.chimney[2]);
    return M;
  }
  function flatSpec(s) {
    // a flat-roofed block: parapet band, front-wall openings like gableSpec
    var fy = s.d - 1;
    return { w: s.w, d: s.d, h: s.h, at: function (x, y, z) {
      if (x < 0 || x >= s.w || y < 0 || y >= s.d) return 0;
      if (z === s.h - 1) return x === 0 || x === s.w - 1 || y === 0 || y === s.d - 1 ? s.parapet || 11 : s.roofMat || 10;
      if (y !== fy) return s.wall;
      if (s.sign && inRect(x, z, s.sign)) return s.signMat || 13;
      if (s.door && inRect(x, z, s.door)) return x === s.door[0] || x === s.door[0] + s.door[2] - 1 || z === s.door[3] - 1 ? 5 : s.doorMat || 4;
      if (s.cell && inRect(x, z, s.cell)) return onEdge(x, z, s.cell) ? 5 : 15;
      for (var i = 0; i < (s.windows || []).length; i++) { var r = s.windows[i]; if (inRect(x, z, r)) return onEdge(x, z, r) ? (s.frame || 5) : 3; }
      if (s.trim && s.trim.indexOf(z) >= 0) return s.trimMat || 13;
      if (s.base && z === 0) return s.base;
      return s.wall;
    } };
  }
  function model(kind, o) {
    var v = o.v || 0, roof = o.roof || C(['#c8503a', '#3a6ab0', '#5a8a4a', '#a8603a', '#7a4a8a'][v % 5]), M, s;
    var pal = palFor(roof, o);
    switch (kind) {
      case 'hut':
        pal[12] = { top: mix(PAL.thatchL, roof, 0.12), topF: mix(PAL.thatch, roof, 0.12), front: mul(PAL.thatch, 0.66), slope: true };
        s = { w: 30, d: 16, wallH: 11, ridgeH: 9, wall: 9, door: [8, 0, 7, 10], windows: [[18, 4, 5, 4]], posts: 5 };
        M = gableSpec(s);
        var at0 = M.at; M.at = function (x, y, z) { var r = at0(x, y, z); return r === 1 ? 12 : r; };
        break;
      case 'cottage':
        s = { w: 36, d: 18, wallH: 13, ridgeH: 10, wall: 2, door: [7, 0, 7, 12], windows: [[18, 4, 6, 5], [26, 4, 6, 5]], posts: 5, base: 6, chimney: [26, 4, 28] };
        M = gableSpec(s); break;
      case 'house':
        pal[2] = { top: mix(PAL.brick, WHITE, 0.2), front: mix(PAL.brick, WHITE, 0.1), wall: true };
        s = { w: 40, d: 20, wallH: 22, ridgeH: 11, wall: 2, door: [17, 0, 7, 12], windows: [[5, 4, 7, 6], [28, 4, 7, 6], [5, 14, 7, 5], [16, 14, 8, 5], [28, 14, 7, 5]], trim: [11, 12], trimMat: 13, posts: 13, base: 6, chimney: [6, 4, 38] };
        M = gableSpec(s); break;
      case 'mansion':
        pal[2] = { top: C('#fbf6ea'), front: C('#f4ecda'), wall: true };
        s = { w: 58, d: 24, wallH: 24, ridgeH: 13, wall: 2, door: [24, 0, 10, 14], windows: [[4, 4, 6, 7], [13, 4, 6, 7], [39, 4, 6, 7], [48, 4, 6, 7], [4, 15, 6, 6], [13, 15, 6, 6], [26, 16, 6, 5], [39, 15, 6, 6], [48, 15, 6, 6]], trim: [12, 23], trimMat: 13, posts: 13, base: 6, chimney: [8, 5, 42], lit: true,
          porch: function (x, y, z) { if (y < 22 || x < 20 || x > 37) return 0; if (y === 23 && (x === 20 || x === 24 || x === 33 || x === 37) && z < 20) return 13; if (z === 20 || z === 21) return y === 23 || x === 20 || x === 37 ? 13 : 0; if (z === 0) return 6; return 0; } };
        M = gableSpec(s); break;
      case 'factory':
        pal[2] = { top: mix(PAL.brick, WHITE, 0.15), front: PAL.brick, wall: true };
        s = { w: 64, d: 24, wallH: 18, ridgeH: 9, wall: 2, door: [25, 0, 14, 14], doorMat: o.closed ? 5 : 15, windows: [[4, 7, 6, 6], [13, 7, 6, 6], [44, 7, 6, 6], [53, 7, 6, 6]], trim: [16], trimMat: 13, base: 6, chimney: [52, 5, 46] };
        M = gableSpec(s); break;
      case 'hall':
        pal[2] = { top: PAL.stoneL, front: PAL.stone, wall: true };
        var hw = 74, hdp = 26, yc = (hdp - 1) / 2;
        M = { w: hw, d: hdp, h: 62, ridge: Math.floor(yc), at: function (x, y, z) {
          var tx = x >= 31 && x <= 42 && y >= 7 && y <= 16;
          if (tx) {
            if (z < 44) {
              if (y === 16 && z >= 34 && z <= 41 && x >= 33 && x <= 40) return (x === 36 || x === 37) && z >= 37 ? 15 : (z === 37 && x >= 37) ? 15 : 13;
              if (y === 16 && z === 43) return 11;
              return 6;
            }
            var rr = 44 + (6 - Math.max(Math.abs(x - 36.5), Math.abs(y - 11.5))) * 3;
            return z < rr ? 1 : 0;
          }
          var inW = x >= 1 && x <= hw - 2 && y >= 1 && y <= hdp - 2;
          if (z < 24) {
            if (!inW) {
              // a columned porch and steps in front of the door
              if (y === hdp - 1 && x >= 26 && x <= 47) { if (z === 0) return 6; if ((x === 26 || x === 31 || x === 42 || x === 47) && z < 20) return 13; if (z >= 20 && z <= 21) return 13; }
              return 0;
            }
            if (y === hdp - 2) {
              if (x >= 32 && x <= 41 && z < 15) return x === 32 || x === 41 || z === 14 ? 5 : 4;
              if (((x - 4) % 9 < 6) && (x < 26 || x > 47) && ((z >= 5 && z <= 11) || (z >= 15 && z <= 20))) return (x - 4) % 9 === 0 || (x - 4) % 9 === 5 || z === 5 || z === 11 || z === 15 || z === 20 ? 13 : 3;
              if (z === 23 || z === 13) return 13;
              if (x === 1 || x === hw - 2) return 13;
            }
            return 2;
          }
          var dy = Math.abs(y - yc), zr = 24 + Math.round((yc + 0.5 - dy) * 0.95);
          return z < zr ? 1 : 0;
        } };
        break;
      case 'court':
        M = { w: 56, d: 22, h: 36, ridge: 10, at: function (x, y, z) {
          if (x < 0 || x > 55 || y < 0 || y > 21) return 0;
          if (y >= 19) { if (z <= 21 - y) return 13; }
          if (z < 3) return y <= 18 ? 13 : 0;
          if (z < 25) {
            if (y >= 16 && y <= 18) return (x % 7 === 3 || x % 7 === 4) && y === 17 ? 13 : 0;
            if (y === 15 && x >= 23 && x <= 32 && z < 17) return x === 23 || x === 32 || z === 16 ? 5 : 4;
            return y >= 1 && y <= 15 ? 6 : 0;
          }
          if (z === 25 || z === 26) return y <= 18 ? 13 : 0;
          var dy = Math.abs(x - 27.5), zr = 27 + Math.round((28 - dy) * 0.3);
          return y <= 18 && z < zr ? (y === 18 && z > 27 && z < zr - 1 && dy < 27 - (z - 27) * 2.4 ? 6 : 13) : 0;
        } };
        pal[6] = { top: C('#e8e2d4'), front: C('#d6cfbe') };
        pal[13] = { top: C('#f7f4ec'), front: C('#e6e0d0') };
        break;
      case 'jail':
        pal[2] = { top: C('#9aa0aa'), front: C('#868c98'), wall: true };
        pal[4] = { top: C('#3a5aa0'), front: C('#2c4688'), wall: true };
        pal[13] = { top: C('#e8eef8'), front: C('#dce4f2'), wall: true };
        s = { w: 54, d: 20, h: 30, wall: 2, parapet: 16, roofMat: 10, door: [5, 0, 9, 15], cell: [19, 1, 30, 22], sign: [5, 24, 44, 4], signMat: 13, base: 6, trim: [] };
        M = flatSpec(s); break;
      case 'press':
        pal[2] = { top: C('#b8c4d4'), front: C('#9aaabf'), wall: true };
        s = { w: 44, d: 18, h: 22, wall: 2, parapet: 15, door: [5, 0, 8, 14], windows: [[17, 3, 22, 10]], sign: [4, 16, 36, 4], signMat: 13, base: 6 };
        M = flatSpec(s); break;
      default:
        s = { w: 30, d: 16, wallH: 11, ridgeH: 9, wall: 2, door: [8, 0, 7, 10] };
        M = gableSpec(s);
    }
    M.pal = pal; M.spec = s;
    return M;
  }
  function building(kind, o) {
    o = o || {};
    var key = ['bld', kind, o.roof ? o.roof.join(',') : '', o.gold ? 1 : 0, o.v || 0, o.stage == null ? 'x' : Math.round(o.stage * 10), o.cracked ? 1 : 0, o.closed ? 1 : 0].join('|');
    if (CACHE[key]) return CACHE[key];
    var M = model(kind, o), b = VA.vox(M, { stage: o.stage == null ? null : Math.max(0.05, o.stage) });
    var s = M.spec, ox = 2, ax = b.anchor[0], ay = b.anchor[1];
    if (o.cracked) {
      // cracks down the front wall and a hole in the roof
      var rnd = VA.mulberry(hash('crack' + kind + (o.v || 0)));
      for (var k = 0; k < 3; k++) {
        var x = Math.floor(ax - M.w / 2 + 4 + rnd() * (M.w - 8)), y = ay - 6 - Math.floor(rnd() * 6);
        for (var i = 0; i < 9; i++) { if (b.alpha(x, y) === 255) b.set(x, y, C('#3a2a22')); x += rnd() < 0.5 ? -1 : 1; y -= 1; }
      }
      var hx = ax + 4, hy = b.topY + 6;
      for (var yy = 0; yy < 3; yy++) for (var xx = 0; xx < 5 - yy; xx++) if (b.alpha(hx + xx, hy + yy) === 255) b.set(hx + xx, hy + yy, C('#3a2a22'));
    }
    var cv = b.canvas();
    cv.ax = ax; cv.ay = ay; cv.topY = b.topY; cv.fw = M.w; cv.fd = M.d;
    // rects relative to the anchor, in px: front wall face at height z is at dy = -2 - z (gable) or -1 - z (flat)
    var fz = M.ridge != null && kind !== 'court' && kind !== 'hall' ? -2 : -1;
    if (kind === 'hall') fz = -2;
    function rect(r) { return r ? { x: ox + r[0] - ax, y: fz - (r[1] + r[3] - 1), w: r[2], h: r[3] } : null; }
    if (s) { cv.door = rect(s.door); cv.cell = rect(s.cell); cv.sign = rect(s.sign); cv.chim = s.chimney ? { x: ox + s.chimney[0] + 1 - ax, y: -(s.chimney[2] + s.chimney[1]) - 0 + (M.d - ax * 0) - M.d } : null; }
    if (kind === 'hall') cv.door = { x: ox + 33 - ax, y: -2 - 14, w: 8, h: 15 };
    if (kind === 'court') cv.door = { x: ox + 24 - ax, y: -2 - 16 - 3, w: 8, h: 16 };
    if (s && s.chimney) { var ch = s.chimney; cv.chim = { x: ox + ch[0] + 1 - ax, y: (b.anchor[1] - M.d + ch[1]) - ch[2] - ay } ; }
    CACHE[key] = cv;
    return cv;
  }

  // ------------------------------------------------------------------ trees (round canopy, folk scale)
  function tree(v) {
    var key = 't|' + v;
    if (CACHE[key]) return CACHE[key];
    var rnd = VA.mulberry(hash('ftree' + v)), w = 26, h = 34, b = new Buf(w, h);
    var L = [C('#4f8a3e'), C('#66a24c'), C('#3d7032'), C('#8ac266')], trunk = C('#6a4a30'), trunkD = C('#4a3220');
    var sh = [22, 40, 18];
    for (var x = 4; x < 22; x++) b.set(x, h - 2, sh, 0.3), b.set(x + 1, h - 1, sh, 0.2);
    b.rect(11, h - 12, 4, 10, trunk); b.rect(14, h - 12, 1, 10, trunkD);
    var blobs = [[13, 12, 9], [8, 15, 6], [18, 15, 6], [13, 7, 6]];
    blobs.forEach(function (q, i) {
      for (var y = -q[2]; y <= q[2]; y++) for (var xx = -q[2]; xx <= q[2]; xx++) {
        var d = xx * xx + y * y; if (d > q[2] * q[2]) continue;
        var lx = (xx + y) / q[2];
        var c = lx < -0.55 ? L[3] : lx < 0.1 ? L[1] : lx < 0.7 ? L[0] : L[2];
        if ((hash('tl' + v + i + xx + ':' + y) % 13) === 0) c = L[2];
        b.set(q[0] + xx, q[1] + y, c);
      }
    });
    outline(b, null);
    var cv = b.canvas(); cv.ax = 13; cv.ay = h - 2;
    CACHE[key] = cv;
    return cv;
  }

  window.VillageFolk = { char: char, prop: prop, bubble: bubble, building: building, tree: tree, villager: villager, LOOKS: LOOKS, FRAME: { w: CW, h: CHH, ax: CX, ay: CY } };
})();
