/* The moving pictures of the safety page: a small stage for the project's own pixel art (packs/village, drawn by code, no image files).
 * A picture says who stands where at time t. The stage keeps the clock, draws only what is on the screen, and stops when somebody asks for less motion. */
(function () {
  'use strict';
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, all = [];
  let still = calm;
  const V = { mia: 1, joe: 2, lena: 6, zara: 3, rex: 0, wren: 4, noor: 7, tomas: 5, omar: 8, kira: 9 };

  // Grass, dirt and paving, the same recipe as the other pictures of the village (tools/village/scenes.html).
  function ground(W, H, road, seed) {
    const cv = document.createElement('canvas'), A = window.VillageArt, C = A.C, hash = A.hash; cv.width = W; cv.height = H;
    const g = cv.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const P = ['#6b8a4c', '#789856', '#86a660', '#93b16b'].map(C), D = ['#c4a074', '#b88e5e', '#d2b086'].map(C), K = ['#b8b2a8', '#a8a298', '#c8c2b6'].map(C), F = ['#e8cf62', '#e2a8bc'].map(C), I = ['#d9cdb4', '#cfc2a6', '#e2d8c2'].map(C);
    const lat = (i, j) => (hash(i * 374761 + j * 668265 + 99 + seed) % 1000) / 1000, s = (t) => t * t * (3 - 2 * t);
    const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = s(x - i), b = s(y - j); return lat(i, j) * (1 - a) * (1 - b) + lat(i + 1, j) * a * (1 - b) + lat(i, j + 1) * (1 - a) * b + lat(i + 1, j + 1) * a * b; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = hash(x * 7919 + y * 104729) % 1000, v = noise(x / 14, y / 14) * 0.62 + noise(x / 5 + 40, y / 5) * 0.26 + (k % 100) / 1000, r = road(x, y);
      let c = v > 0.55 ? P[3] : v > 0.4 ? P[2] : v > 0.3 ? P[1] : P[0];
      if (r === 1) c = k < 120 ? D[1] : k > 900 ? D[2] : D[0];
      if (r === 2) c = ((x >> 2) + (y >> 2)) % 2 ? K[0] : k < 300 ? K[1] : K[2];
      if (r === 3) c = (x % 16 === 0 || y % 10 === 0) ? I[1] : k > 900 ? I[2] : I[0];
      if (!r && k > 996) c = F[k % 2];
      const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); return cv;
  }

  class Stage {
    constructor(canvas, o) { this.cv = canvas; this.g = canvas.getContext('2d'); this.draw = o.draw; this.t = o.at || 0; this.seen = false; this.last = 0; this.size(o.W, o.H, o.road, o.seed || 0); all.push(this); watch.observe(canvas); }
    size(W, H, road, seed) { this.W = W; this.H = H; this.ground = ground(W, H, road || (() => 0), seed || 0); this.fit(); }
    fit() {
      const css = this.cv.clientWidth || this.W, k = Math.min(6, Math.max(1, Math.ceil(css * (window.devicePixelRatio || 1) / this.W - 0.05)));
      if (this.cv.width !== this.W * k || this.cv.height !== this.H * k) { this.cv.width = this.W * k; this.cv.height = this.H * k; }
      this.k = k; this.paint(0);
    }
    paint(dt) {
      const { g, k } = this, F = window.VillageFolk, list = [], low = [], high = [];
      const put = (c, x, y, z) => { list.push({ c, x, y, z: z == null ? y : z }); return c; };
      const s = {
        W: this.W, H: this.H, g, put, V, under: (f) => low.push(f), over: (f) => high.push(f),
        who: (x, y, q, z) => put(F.char(Object.assign({ look: 'villager', pose: 'stand', view: 'side', face: 'right', expr: 'neutral', tier: 1 }, q, { f: Math.floor(q && q.f || 0) })), x, y, z),
        prop: (n, x, y, z, f) => put(F.prop(n, f), x, y, z), say: (b, x, y) => put(F.bubble(b), x, y, 900), house: (n, x, y, q) => put(F.building(n, q || {}), x, y), tree: (x, y, v) => put(F.tree(v || 0), x, y), field: (x, y, w, h, v) => put(window.VillageArt.field(1, 1, v || 0, w, h), x, y, -5),
      };
      this.draw(s, this.t, dt);
      g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.drawImage(this.ground, 0, 0); low.forEach((f) => f(g));
      list.sort((a, b) => a.z - b.z).forEach((p) => g.drawImage(p.c, Math.round(p.x - (p.c.ax == null ? p.c.width / 2 : p.c.ax)), Math.round(p.y - (p.c.ay == null ? p.c.height : p.c.ay)))); high.forEach((f) => f(g));
    }
    again() { this.paint(0); }
  }
  const watch = window.IntersectionObserver ? new IntersectionObserver((es) => es.forEach((e) => { const s = all.find((x) => x.cv === e.target); if (s) { s.seen = e.isIntersecting; s.last = 0; } }), { rootMargin: '80px' }) : { observe: (cv) => setTimeout(() => all.forEach((s) => { if (s.cv === cv) s.seen = true; })) };
  function loop(now) {
    requestAnimationFrame(loop); if (still || document.hidden) return;
    all.forEach((s) => { if (!s.seen || s.last && now - s.last < 60) return; const dt = s.last ? Math.min(0.12, (now - s.last) / 1000) : 0; s.last = now; s.t += dt; s.paint(dt); });      // about 16 pictures a second is plenty for pixel art
  }
  let wait; window.addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => all.forEach((s) => s.fit()), 120); });

  // Somebody who walks along a path: where they are after d pixels.
  function along(path, d) {
    for (let i = 1; i < path.length; i++) {
      const [ax, ay] = path[i - 1], [bx, by] = path[i], l = Math.hypot(bx - ax, by - ay);
      if (d <= l || i === path.length - 1) { const q = l ? Math.min(1, d / l) : 1; return { x: ax + (bx - ax) * q, y: ay + (by - ay) * q, face: bx < ax - 0.5 ? 'left' : 'right', end: d >= l && i === path.length - 1 }; } d -= l;
    }
    return { x: path[0][0], y: path[0][1], face: 'right', end: true };
  }
  const long = (path) => path.reduce((s, p, i) => i ? s + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) : 0, 0);
  // Back and forth on a path, with a rest at both ends.
  function shuttle(path, t, speed, rest) {
    const l = long(path), way = l / speed, all2 = 2 * (way + rest), u = ((t % all2) + all2) % all2, back = u >= way + rest, v = back ? u - way - rest : u, d = Math.min(l, v * speed), p = along(back ? path.slice().reverse() : path, d);
    return Object.assign(p, { back, moving: v < way, f: v < way ? Math.floor(t * 6) % 4 : 0 });
  }
  window.Safety = { Stage, V, calm, along, long, shuttle, get still() { return still; }, pause(on) { still = on; all.forEach((s) => { s.last = 0; }); document.dispatchEvent(new CustomEvent('safety-pause')); }, ready: () => !!(window.VillageArt && window.VillageFolk) };
  requestAnimationFrame(loop);
})();
