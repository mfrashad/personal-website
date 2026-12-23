/*
 * The live pictures of site/bread.html. Drawn by code with the village pack (packs/village/art.js and folk.js), numbers from bread-math.js.
 * A Stage is one picture: things that stand still, people who walk, and loaves that fly from one pile to another.
 * Words in the text with data-do="scene.action" work the picture next to them. The same actions are on the picture's own controls.
 */
(function () {
  'use strict';
  var A = window.VillageArt, F = window.VillageFolk, B = window.BreadMath; if (!A || !F || !B) return;
  var C = A.C, H = A.hash, calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var V = { mia: 1, joe: 2, lena: 6, tomas: 5, rex: 0, noor: 7, omar: 8, kira: 9 }, NAME = { mia: 'Mia', joe: 'Joe', lena: 'Lena', tomas: 'Tomas', omar: 'Omar', kira: 'Kira', mayor: 'Mayor' };
  function $(s, r) { return (r || document).querySelector(s); } function all(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function r1(x) { var v = Math.round(x * 10) / 10; return String(Object.is(v, -0) ? 0 : v).replace('-', '−'); }
  var WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  function num(x) { var v = Math.round(x * 10) / 10; return v >= 0 && v === Math.floor(v) && v <= 12 ? WORDS[v] : r1(v); } function loaves(x) { return num(x) + (Math.round(x * 10) === 10 ? ' loaf' : ' loaves'); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  // ---------- small sprites that the pack doesn't have
  function sprite(rows, pal) { var o = {}; Object.keys(pal).forEach(function (k) { o[k] = C(pal[k]); }); var cv = A.ascii(rows, o).canvas(); return cv; }
  var LOAF = sprite(['.kkkkkk.', 'kLbLbLbk', 'kbbbbbdk', 'kbbbbddk', '.kkkkkk.'], { k: '#5a3418', b: '#d99a4e', L: '#f4cd8c', d: '#b87634' });
  var COAT = sprite(['..kk.kk..', '.kCcwcck.', 'kCccwccck', 'kCkcwckck', 'kCkcwckck', '.kkcwckk.', '..kCwck..', '..kCwck..', '..kkkkk..'], { k: '#26324e', c: '#4a74b8', C: '#6a94d4', w: '#e8e2d0' });

  function ground(g, w, h, road, seed) {
    var im = g.createImageData(w, h), d = im.data, P = ['#6b8a4c', '#789856', '#86a660', '#93b16b'].map(C), D = ['#c4a074', '#b88e5e', '#d2b086'].map(C), K = ['#b8b2a8', '#a8a298', '#c8c2b6'].map(C), FL = [C('#e8cf62'), C('#e2a8bc')];
    function lat(i, j) { return (H(i * 374761 + j * 668265 + 99 + (seed || 0)) % 1000) / 1000; }
    function vn(x, y) { var i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return lat(i, j) * (1 - a) * (1 - b) + lat(i + 1, j) * a * (1 - b) + lat(i, j + 1) * (1 - a) * b + lat(i + 1, j + 1) * a * b; }
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var k = H(x * 7919 + y * 104729) % 1000, v = vn(x / 14, y / 14) * 0.62 + vn(x / 5 + 40, y / 5) * 0.26 + (k % 100) / 1000, r = road ? road(x, y) : 0, c = v > 0.55 ? P[3] : v > 0.4 ? P[2] : v > 0.3 ? P[1] : P[0];
      if (r === 1) c = k < 120 ? D[1] : k > 900 ? D[2] : D[0]; if (r === 2) c = ((x >> 2) + (y >> 2)) % 2 ? K[0] : k < 300 ? K[1] : K[2]; if (!r && k > 996) c = FL[k % 2];
      var i = (y * w + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }

  // ---------- a stage
  var stages = [];
  function Stage(box, o) {
    var s = this; s.box = box; s.w = o.w || 240; s.h = o.h; s.cv = el('canvas'); s.cv.width = s.w; s.cv.height = s.h; s.g = s.cv.getContext('2d'); box.style.aspectRatio = s.w + ' / ' + s.h; box.appendChild(s.cv); s.over = el('div', 'over'); box.appendChild(s.over);
    s.bg = document.createElement('canvas'); s.bg.width = s.w; s.bg.height = s.h; ground(s.bg.getContext('2d'), s.w, s.h, o.road, o.seed); s.still = []; s.who = {}; s.piles = {}; s.fly = []; s.jobs = []; s.tags = {}; s.puffs = []; s.dirty = true; s.t = 0; stages.push(s);
  }
  Stage.prototype.thing = function (c, x, y, z) { this.still.push({ c: c, x: x, y: y, z: z == null ? y : z }); this.dirty = true; };
  Stage.prototype.house = function (k, x, y, q) { this.thing(F.building(k, q || {}), x, y); }; Stage.prototype.tree = function (x, y, v) { this.thing(F.tree(v), x, y); }; Stage.prototype.field = function (x, y, w, h, v) { this.thing(A.field(1, 1, v, w, h), x, y, -5); };
  Stage.prototype.place = function (e, x, y) { e.style.left = 100 * x / this.w + '%'; e.style.top = 100 * y / this.h + '%'; };
  /* a person, with a label under the feet. o.click makes the person a button */
  Stage.prototype.person = function (id, x, y, o) {
    var s = this, p = Object.assign({ id: id, x: x, y: y, hx: x, hy: y, tx: x, ty: y, v: V[id], look: 'villager', face: 'right', view: 'front', pose: 'stand', expr: 'neutral', tier: 1, speed: 62, n: 0 }, o || {}); s.who[id] = p;
    if (p.label !== false) { p.el = el(p.click ? 'button' : 'div', 'lab' + (p.click ? ' hit' : '')); if (p.click) { p.el.type = 'button'; p.el.addEventListener('click', function () { p.click(id); }); } p.nm = el('b', null, p.name || NAME[id] || ''); p.ct = el('i'); p.sm = el('small', null, p.note || ''); p.el.appendChild(p.nm); p.el.appendChild(p.ct); p.el.appendChild(p.sm); s.over.appendChild(p.el); if (p.count === false) p.ct.hidden = true; }
    if (p.pile !== false) s.pile(id, null, null, { of: p, cols: p.cols || 2 }); s.dirty = true; return p;
  };
  Stage.prototype.pile = function (id, x, y, o) { this.piles[id] = Object.assign({ id: id, x: x, y: y, n: 0, cols: 3, art: LOAF }, o || {}); return this.piles[id]; };
  Stage.prototype.tag = function (id, x, y, text, cls) { var t = this.tags[id]; if (!t) { t = this.tags[id] = el('span', 'tag ' + (cls || '')); this.over.appendChild(t); } if (cls != null) t.className = 'tag ' + cls; if (x != null) this.place(t, x, y); if (t.textContent !== text) { t.textContent = text; if (!calm) { t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop'); } } t.hidden = !text; return t; };
  Stage.prototype.at = function (id) { var q = this.piles[id]; if (!q) return { x: 0, y: 0 }; return q.of ? { x: q.of.x + 13, y: q.of.y - 2 } : { x: q.x, y: q.y }; };
  Stage.prototype.show = function (id, n) { var q = this.piles[id]; q.n = n; if (q.of && q.of.ct) q.of.ct.textContent = r1(n); this.dirty = true; };
  Stage.prototype.all = function (o) { var s = this; Object.keys(o).forEach(function (k) { if (s.piles[k]) s.show(k, o[k]); }); };
  /* loaves travel in steps: [[from, to, how many], ...], one list after the other. `end` is what everyone has afterwards */
  Stage.prototype.run = function (steps, end, done) {
    var s = this; s.stop(); s.end = end; s.done = done || null; if (calm) { s.finish(); return; }
    var i = 0; (function next() {
      if (i >= steps.length) { s.finish(); return; } var list = steps[i++].filter(function (m) { return m[2] > 1e-9; }), left = 0, wait = {};
      list.forEach(function (m, j) { var k = Math.max(1, Math.ceil(m[2] - 1e-9)), part = m[2] / k; for (var q = 0; q < k; q++) { left++; wait[m[0]] = (wait[m[0]] || 0) + 1; s.fly.push({ from: m[0], to: m[1], part: part, t: -(m[3] || 0) - wait[m[0]] * (list.length > 3 && k > 3 ? 0.035 : 0.055) - j * 0.02, dur: 0.42, art: m[4], land: function () { left--; if (!left) next(); } }); } }); if (!list.length) next();
    })(); s.dirty = true;
  };
  Stage.prototype.finish = function () { this.fly = []; if (this.end) this.all(this.end); this.end = null; var d = this.done; this.done = null; if (d) d(); this.dirty = true; };
  Stage.prototype.stop = function () { this.fly = []; this.jobs = []; this.end = null; this.done = null; };
  Stage.prototype.after = function (sec, f) { if (calm) { f(); return; } this.jobs.push({ t: sec, f: f }); };
  Stage.prototype.go = function (id, x, y, then) { var p = this.who[id]; p.tx = x; p.ty = y; p.then = then || null; if (calm) { p.x = x; p.y = y; if (then) then(); } this.dirty = true; };
  Stage.prototype.mood = function (id, n) { var p = this.who[id]; p.expr = n < 1.45 ? 'sad' : n >= 2.95 ? 'happy' : 'neutral'; p.tier = p.look !== 'villager' ? 1 : n < 1 ? 0 : n >= 6 ? 2 : p.rich ? 2 : 1; this.dirty = true; };
  Stage.prototype.puff = function (x, y) { if (!calm) this.puffs.push({ x: x, y: y, t: 0 }); };
  Stage.prototype.tick = function (dt) {
    var s = this, busy = false; s.t += dt;
    for (var j = s.jobs.length - 1; j >= 0; j--) { var job = s.jobs[j]; if (!job) continue; job.t -= dt; busy = true; if (job.t <= 0) { s.jobs.splice(j, 1); job.f(); } }
    Object.keys(s.who).forEach(function (id) { var p = s.who[id], dx = p.tx - p.x, dy = p.ty - p.y, d = Math.sqrt(dx * dx + dy * dy); p.moving = d > 0.5; if (p.moving) { busy = true; var st = Math.min(d, p.speed * dt); p.x += dx / d * st; p.y += dy / d * st; if (Math.abs(dx) > 1) p.face = dx > 0 ? 'right' : 'left'; if (st >= d - 0.5) { p.x = p.tx; p.y = p.ty; p.moving = false; var f = p.then; p.then = null; if (f) f(); } } if (p.busy) busy = true; });
    for (var i = s.fly.length - 1; i >= 0; i--) { var f = s.fly[i]; if (!f) continue; busy = true; var was = f.t; f.t += dt; if (was < 0 && f.t >= 0) { var q = s.piles[f.from]; if (q && !q.endless) s.show(f.from, Math.max(q.floor || 0, q.n - f.part)); f.a = s.at(f.from); f.b = s.at(f.to); } if (f.t >= f.dur) { s.fly.splice(i, 1); if (s.piles[f.to] && !s.piles[f.to].endless) s.show(f.to, s.piles[f.to].n + f.part); f.land(); } }
    for (var u = s.puffs.length - 1; u >= 0; u--) { busy = true; s.puffs[u].t += dt; if (s.puffs[u].t > 0.5) s.puffs.splice(u, 1); }
    if (busy) s.dirty = true; if (s.dirty) { s.draw(); s.dirty = false; }
  };
  Stage.prototype.draw = function () {
    var s = this, g = s.g, L = []; g.drawImage(s.bg, 0, 0); s.still.forEach(function (t) { L.push(t); });
    Object.keys(s.piles).forEach(function (id) {
      var q = s.piles[id]; if (q.hide || q.n <= 0.04) return; var x0 = q.of ? q.of.x + 8 : q.x - q.cols * 4, y0 = q.of ? q.of.y + 1 : q.y, n = q.n, k = 0, aw = q.art.width, ah = q.art.height, cols = q.of && n > 24 ? 7 : q.of && n > 8 ? Math.max(3, q.cols) : q.cols;
      while (n > 0.04 && k < 60) { var part = Math.min(1, n), c = k % cols, r = Math.floor(k / cols); L.push({ c: q.art, part: part, raw: true, x: x0 + c * (aw - 1), y: y0 - ah - r * (ah - 1), z: y0 + 0.01 * k }); n -= 1; k++; }
    });
    Object.keys(s.who).forEach(function (id) {
      var p = s.who[id]; if (p.gone) { if (p.el) p.el.hidden = true; return; } var o = { look: p.look, v: p.v, tier: p.tier, view: p.moving || p.side ? 'side' : p.view, face: p.face, pose: p.moving ? 'walk' : p.pose, f: p.moving ? Math.floor(s.t * 8) % 4 : p.f || 0, expr: p.expr, sash: p.sash };
      if (p.busy && !p.moving) { o.view = 'side'; o.pose = Math.floor(s.t * 5 + (p.v || 0)) % 2 ? 'take' : 'stand'; } var c = F.char(o); L.push({ c: c, x: p.x, y: p.y, z: p.y }); if (p.bub && !p.moving) L.push({ c: F.bubble(p.bub), x: p.x + 1, y: p.y + (c.top || -24) - 1, z: 900 });
      if (p.el) { p.el.hidden = false; s.place(p.el, p.x, p.y); }
    });
    L.sort(function (a, b) { return a.z - b.z; }).forEach(function (t) { if (t.raw) { var w = Math.max(1, Math.round(t.c.width * t.part)); g.drawImage(t.c, 0, 0, w, t.c.height, Math.round(t.x), Math.round(t.y), w, t.c.height); } else g.drawImage(t.c, Math.round(t.x - (t.c.ax == null ? t.c.width / 2 : t.c.ax)), Math.round(t.y - (t.c.ay == null ? t.c.height : t.c.ay))); });
    s.puffs.forEach(function (u) { var c = F.prop('puff', Math.min(3, Math.floor(u.t * 8))); g.drawImage(c, Math.round(u.x - c.ax), Math.round(u.y - c.ay)); });
    s.fly.forEach(function (f) { if (f.t < 0 || !f.a) return; var k = Math.min(1, f.t / f.dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, art = f.art || LOAF; g.drawImage(art, Math.round(f.a.x + (f.b.x - f.a.x) * e - 4), Math.round(f.a.y + (f.b.y - f.a.y) * e - 4 - Math.sin(Math.PI * k) * 16)); });
  };
  var last = 0; function loop(t) { var dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; stages.forEach(function (s) { if (s.seen !== false) s.tick(dt); }); requestAnimationFrame(loop); }
  if (window.IntersectionObserver) { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.__st.seen = e.isIntersecting; }); }, { rootMargin: '200px' }); }

  // ---------- one scene per figure
  var scenes = {}, todo = {};
  function scene(id, make) { todo[id] = make; }
  function open(id) { var fig = document.getElementById('p-' + id); if (!fig) return null; var api = { fig: fig, box: $('.stage', fig), says: $('.says', fig), do: {}, say: function (t) { if (api.says.textContent !== t) api.says.textContent = t; }, mark: function (on) { all('[data-do^="' + id + '."]').forEach(function (b) { var k = b.getAttribute('data-do').split('.')[1]; if (k in on) b.setAttribute('aria-pressed', String(!!on[k])); }); } }; todo[id](api); scenes[id] = api; if (io && api.st) { api.st.box.__st = api.st; io.observe(api.st.box); } return api; }
  var ROAD = function (x, y) { return y > 82 && y < 100 ? 1 : 0; };
  function farm(st, k) { st.house('cottage', 34, 60, { v: k == null ? 2 : k }); for (var i = 0; i < 3; i++) st.field(78 + i * 38, 32, 34, 22, [0, 3, 4][i]); st.tree(214, 54, 2); st.tree(228, 66, 4); st.tree(200, 40, 0); }
  var SPOT = { mia: [92, 50], joe: [112, 60], lena: [136, 50], tomas: [156, 60], omar: [178, 54] };
  function toWork(st, ids, then) { var left = ids.length; ids.forEach(function (id) { var p = st.who[id]; p.bub = null; st.go(id, SPOT[id][0], SPOT[id][1], function () { p.busy = true; st.after(1.1, function () { p.busy = false; if (!--left) then(); }); }); }); }
  function home(st, ids) { ids.forEach(function (id) { var p = st.who[id]; st.go(id, p.hx, p.hy); }); }
  function row(st, ids, x0, dx, y, o) { ids.forEach(function (id, i) { st.person(id, x0 + i * dx, y, Object.assign({}, o || {}, o && o.each ? o.each(id) : {})); }); }

  // 1. hand out the bread yourself
  var mine = null;
  scene('farm', function (a) {
    var st = a.st = new Stage(a.box, { h: 128, road: ROAD, seed: 5 }), left = 0, got = {}, started = false, U = B.FIVE; farm(st); st.pile('heap', 62, 74, { cols: 4 }); st.pile('field', 130, 46, { endless: true, hide: true }); var foot = $('.knobs', a.fig);
    row(st, U, 24, 44, 98, { each: function (id) { return { click: give, tier: id === 'omar' ? 2 : 1, rich: id === 'omar', note: id === 'omar' ? 'the owner' : 'made ' + B.MADE[id] }; } }); st.tag('own', 34, 5, 'Omar\'s farm', 'own'); U.forEach(function (p) { got[p] = 0; st.show(p, 0); });
    function harvest() { mine = null; st.stop(); started = true; left = 0; U.forEach(function (p) { got[p] = 0; st.show(p, 0); st.who[p].expr = 'neutral'; st.who[p].bub = null; }); st.show('heap', 0); foot.hidden = true; a.say('They\'re working on it...'); toWork(st, B.FOUR, function () { home(st, B.FOUR); st.run([[['field', 'heap', 12]]], { heap: 12 }, function () { left = 12; foot.hidden = false; a.say('Twelve loaves. Click on a person to give them one.'); }); }); }
    function give(id) {
      if (!started) { harvest(); return; } if (left <= 0) return; left--; got[id]++; st.fly.push({ from: 'heap', to: id, part: 1, t: 0 - 1e-6, dur: 0.35, land: function () { st.show(id, got[id]); st.show('heap', left); } }); if (calm) { st.fly = []; st.show(id, got[id]); st.show('heap', left); } st.dirty = true;
      U.forEach(function (p) { st.who[p].expr = got[p] >= 3 ? 'happy' : 'neutral'; });
      if (left) { a.say(cap(num(left)) + (left === 1 ? ' loaf' : ' loaves') + ' to go.'); return; } mine = Object.assign({}, got); U.forEach(function (p) { st.who[p].expr = got[p] < 2 ? 'sad' : got[p] >= 3 ? 'happy' : 'neutral'; }); a.say(verdict(got)); recap();
    }
    function verdict(g) {
      var none = B.FOUR.filter(function (p) { return !g[p]; }), w = B.FOUR.map(function (p) { return g[p]; }), same = Math.max.apply(null, w) === Math.min.apply(null, w), work = B.FOUR.every(function (p) { return g[p] === B.MADE[p]; });
      if (g.omar === 12) return 'All twelve go to Omar. He thinks you have excellent judgement.'; if (g.omar > 5) return 'Omar got ' + num(g.omar) + ' of the twelve loaves without making any. He thinks you have excellent judgement.';
      if (none.length) return cap(none.map(function (p) { return NAME[p]; }).join(' and ')) + ' got nothing. We\'ll come back to what happens to people who end up with nothing.';
      if (!g.omar && same) return 'Everyone who worked got the same, and the owner got nothing. Omar would like a word with you.'; if (!g.omar && work) return 'Everyone got exactly what they made. Omar would like to know who you think paid for the farm.'; if (!g.omar) return 'The workers got everything, and the owner got nothing. Omar would like a word with you.';
      if (same && Math.abs(g.omar - w[0]) <= 1) return 'You split it about evenly, including Omar, who didn\'t make any of it.'; if (Math.max.apply(null, w.concat(g.omar)) - Math.min.apply(null, w.concat(g.omar)) <= 1) return 'You split it about as evenly as you can split twelve loaves between five people.';
      return 'Good, there\'s your answer. Remember it, because we\'ll come back to it at the end.';
    }
    a.do.work = harvest; a.do.again = function () { if (!started) return; left = 12; mine = null; st.fly = []; U.forEach(function (p) { got[p] = 0; st.show(p, 0); st.who[p].expr = 'neutral'; }); st.show('heap', 12); a.say('Back to twelve loaves. Click on a person to give them one.'); recap(); };
    st.all({ heap: 0 }); foot.hidden = true; a.say('Click on "work" to start the season.');
  });

  // 2. one owner, one wage
  scene('wage', function (a) {
    var st = a.st = new Stage(a.box, { h: 128, road: ROAD, seed: 5 }), wage = 2, slider = $('input', a.fig), out = $('output', a.fig); farm(st); st.pile('field', 130, 46, { endless: true, hide: true }); st.tag('own', 34, 5, 'Omar\'s farm', 'own');
    row(st, B.FOUR, 28, 42, 98); st.person('omar', 204, 98, { tier: 2, rich: true, note: 'profit', cols: 3 }); st.who.omar.face = 'left';
    function text() { var o = B.owner(wage).get.omar; return wage === 0 ? 'Nobody gets paid, and Omar keeps all twelve loaves. At this point, it isn\'t really a job anymore.' : wage < 2 ? 'Everyone gets ' + loaves(wage) + ', which isn\'t enough to live on. Omar keeps ' + num(o) + '.' : wage === 2 ? 'Everyone gets two loaves, which is just enough to get by. Omar keeps the other four.' : wage < 3 ? 'Everyone gets ' + loaves(wage) + ', and Omar still keeps ' + num(o) + '.' : 'The workers get everything, and Omar gets nothing. He starts to wonder why he owns a farm.'; }
    function show(path) { var r = B.owner(wage), g = r.get; slider.value = wage; out.textContent = loaves(wage); B.FOUR.forEach(function (p) { st.mood(p, wage); }); st.who.omar.expr = g.omar >= 4 ? 'happy' : g.omar > 0 ? 'neutral' : 'sad'; st.who.omar.bub = null; a.say(text()); a.mark({ wage: path === 'wage', profit: path === 'profit' }); if (path) { B.FIVE.forEach(function (p) { st.show(p, 0); }); st.run([[['field', 'omar', 12]], B.FOUR.map(function (p) { return ['omar', p, wage]; })], g); } else { st.stop(); st.all(g); } }
    slider.addEventListener('input', function () { wage = +slider.value; show(); }); a.do.wage = function () { show('wage'); }; a.do.profit = function () { show('profit'); st.after(calm ? 0 : 1.9, function () { st.who.omar.bub = 'cash'; st.dirty = true; }); }; show();
  });

  // 3. two owners who need the same workers
  scene('hire', function (a) {
    var st = a.st = new Stage(a.box, { h: 128, road: ROAD, seed: 8 }), S = { omar: 2, kira: 2, open: true }, ids = ['mia', 'joe', 'lena', 'tomas', 'rex', 'noor'], at = {}, X = { omar: [50, 66, 82, 50, 66, 82], kira: [190, 174, 158, 190, 174, 158] }; st.house('cottage', 32, 58, { v: 2 }); st.house('house', 208, 58, { v: 1 }); st.field(64, 30, 38, 24, 0); st.field(138, 30, 38, 24, 4); st.tree(120, 48, 3);
    st.person('omar', 18, 98, { tier: 2, rich: true, note: 'profit', cols: 3 }); st.person('kira', 212, 98, { tier: 2, rich: true, note: 'profit', cols: 2, face: 'left' }); st.tag('o', 32, 4, 'Omar\'s farm', 'own'); st.tag('k', 215, 4, 'Kira\'s farm', 'own');
    ids.forEach(function (id, i) { var side = i < 3 ? 'omar' : 'kira'; at[id] = side; st.person(id, X[side][i % 3], 88 + (i % 2) * 12, { label: false, pile: false, speed: 80, face: side === 'omar' ? 'left' : 'right' }); });
    function seat() { var c = { omar: 0, kira: 0 }; ids.forEach(function (id, i) { var s = at[id], k = c[s]++, x = s === 'omar' ? 44 + (k % 3) * 17 + (k > 2 ? 8 : 0) : 192 - (k % 3) * 17 - (k > 2 ? 8 : 0); st.after(calm ? 0 : i * 0.12, function () { st.go(id, x, k > 2 ? 104 : 86, function () { st.who[id].face = s === 'omar' ? 'left' : 'right'; }); }); }); }
    function text(h) {
      if (!S.open) return S.omar <= 1 ? 'Kira is out of business. Omar pays ' + loaves(S.omar) + ', and people take it, because the alternative is nothing.' : 'Kira is out of business, so everyone works for Omar now. Try lowering his wage and see who leaves.';
      if (h.omar === 3) return S.omar >= 3 ? 'Both pay three loaves, and neither of them makes any profit. The workers are very happy with this arrangement.' : S.omar <= 1 ? 'Both pay ' + loaves(S.omar) + '. This only works for as long as neither of them tries to hire more people.' : 'Both pay ' + loaves(S.omar) + ', so there\'s no reason to switch.';
      var w = h.omar ? 'omar' : 'kira', l = h.omar ? 'Kira' : 'Omar', pr = w === 'omar' ? h.profitOmar : h.profitKira; return NAME[w] + ' pays better, so everyone works there. ' + (pr <= 0 ? 'Unfortunately, there\'s no profit left at that wage.' : NAME[w] + ' makes ' + loaves(pr) + ' of profit, and ' + l + ' owns a very quiet farm.');
    }
    function show() { st.stop(); var h = B.hire(S.omar, S.kira, S.open), n = h.omar, cur = ids.filter(function (id) { return at[id] === 'omar'; }).length; ids.forEach(function (id) { if (cur < n && at[id] === 'kira') { at[id] = 'omar'; cur++; } else if (cur > n && at[id] === 'omar') { at[id] = 'kira'; cur--; } }); seat(); st.all({ omar: Math.max(0, h.profitOmar), kira: Math.max(0, h.profitKira) }); ids.forEach(function (id) { st.mood(id, S[at[id]]); }); st.who.omar.expr = h.profitOmar >= 3 ? 'happy' : h.profitOmar > 0 ? 'neutral' : 'sad'; st.who.kira.expr = !S.open ? 'sad' : h.profitKira >= 3 ? 'happy' : h.profitKira > 0 ? 'neutral' : 'sad'; st.tag('k', null, null, S.open ? 'Kira\'s farm' : 'closed', S.open ? 'own' : 'off');
      ['omar', 'kira'].forEach(function (k) { $('[data-w="' + k + '"] output', a.fig).textContent = k === 'kira' && !S.open ? 'closed' : loaves(S[k]); var b = all('[data-w="' + k + '"] button', a.fig); b[0].disabled = S[k] <= 1 || (k === 'kira' && !S.open); b[1].disabled = S[k] >= 3 || (k === 'kira' && !S.open); }); a.say(text(h)); a.mark({ close: !S.open }); }
    function step(k, d) { S[k] = Math.max(1, Math.min(3, S[k] + d)); show(); } all('[data-w]', a.fig).forEach(function (w) { var k = w.getAttribute('data-w'), b = all('button', w); b[0].addEventListener('click', function () { step(k, -0.5); }); b[1].addEventListener('click', function () { step(k, 0.5); }); });
    a.do.less = function () { S.open = true; S.kira = Math.max(1.5, S.kira); S.omar = Math.max(1, S.kira - 0.5); show(); }; a.do.outbid = function () { S.open = true; if (S.kira >= 3) S.kira = 2; S.omar = Math.min(3, S.kira + 0.5); show(); }; a.do.answer = function () { S.open = true; if (S.omar >= 3) { S.kira = 3; } else S.kira = Math.min(3, S.omar + 0.5); show(); }; a.do.close = function () { S.open = !S.open; if (S.open) S.kira = 2; show(); }; show();
  });

  // 4. prices move workers
  scene('price', function (a) {
    var st = a.st = new Stage(a.box, { h: 118, road: ROAD, seed: 11 }), want = 2, makers = 1, ids = ['mia', 'joe', 'lena', 'tomas', 'rex', 'noor'], at = {}; st.house('cottage', 34, 60, { v: 2 }); st.house('house', 206, 60, { v: 1 }); st.tree(120, 62, 3); st.tag('b', 34, 5, 'bakery', 'plain'); st.tag('c', 214, 5, 'tailor', 'plain'); st.pile('bread', 80, 66, { cols: 4 }); st.pile('coats', 160, 66, { cols: 4, art: COAT });
    ids.forEach(function (id, i) { at[id] = i < 5 ? 'b' : 'c'; st.person(id, 60, 90, { label: false, pile: false, speed: 80, side: true }); });
    function seat(now) { var c = { b: 0, c: 0 }; ids.forEach(function (id) { var s = at[id], k = c[s]++, x = s === 'b' ? 14 + k * 16 : 226 - k * 16, y = 96 + (k % 2) * 6, p = st.who[id]; if (now) { p.x = p.tx = x; p.y = p.ty = y; p.face = s === 'b' ? 'right' : 'left'; } else st.go(id, x, y, function () { p.face = s === 'b' ? 'right' : 'left'; }); }); }
    function draw() { var p = B.price(want, makers); st.tag('pb', 80, 33, 'bread: ' + r1(p.bread) + ' coins', 'cost' + (p.bread > 3 ? ' up' : p.bread < 3 ? ' down' : '')); st.tag('pc', 160, 33, 'coats: ' + r1(p.coat) + ' coins', 'cost' + (p.coat > 3 ? ' up' : p.coat < 3 ? ' down' : '')); st.all({ bread: p.breadMade, coats: p.coatsMade }); $('.want', a.fig).textContent = 'The village wants ' + num(want) + ' coats and ' + num(p.breadWanted) + ' loaves this season. The workers don\'t know that.'; return p; }
    function next() { var p = draw(), n = B.move(want, makers); if (n === makers) { a.say(want > 6 ? 'There are enough coats for everyone again, and both prices are back to normal. Nobody gave a single order.' : 'Coats aren\'t in demand, so nearly everyone bakes. Both prices are back to normal, and nobody gave a single order.'); return; } var up = n > makers; a.say(up ? 'Coats are short, so they cost ' + r1(p.coat) + ' coins. Someone notices, and goes to work for the tailor.' : 'Nobody is buying coats, so the price drops to ' + r1(p.coat) + '. Someone goes back to baking.'); var id = up ? ids.filter(function (x) { return at[x] === 'b'; }).pop() : ids.filter(function (x) { return at[x] === 'c'; })[0]; st.after(1.1, function () { at[id] = up ? 'c' : 'b'; makers = n; seat(); st.after(1, next); }); }
    function season(w, k) { st.stop(); want = w; a.mark({ winter: k === 'winter', summer: k === 'summer' }); next(); } a.do.winter = function () { season(8, 'winter'); }; a.do.summer = function () { season(2, 'summer'); }; seat(true); draw(); a.mark({ summer: true, winter: false }); a.say('It\'s summer, and hardly anyone needs a coat.');
  });

  // 5. ten years of owning things
  scene('grow', function (a) {
    var st = a.st = new Stage(a.box, { h: 128, road: ROAD, seed: 14 }), Y = B.years(10), y = 0, X = [22, 62, 102, 142, 182, 220], built = 1, playing = false; st.still = []; st.person('omar', 58, 98, { tier: 2, rich: true, cols: 4, note: 'saved' }); st.person('mia', 168, 98, { note: 'saved', face: 'left' });
    function farms(n) { st.still = []; for (var i = 0; i < n; i++) st.house('cottage', X[i], 62, { v: 2 }); if (n > built) for (var k = built; k < n; k++) st.puff(X[k], 62); built = n; st.dirty = true; }
    function show() { var s = Y[y]; farms(s.farms); st.all({ omar: s.omar, mia: s.mia }); st.who.omar.expr = y ? 'happy' : 'neutral'; st.tag('yr', 120, 5, y ? 'after ' + num(y) + (y === 1 ? ' year' : ' years') : 'the first year', 'plain'); $('.f', a.fig).textContent = s.farms; $('.m', a.fig).textContent = '0'; $('.t', a.fig).textContent = s.made; a.mark({ year: false, ten: y === 10 });
      a.say(!y ? 'Both of them eat two loaves a year. Omar has four, and Mia has two.' : s.farms === 1 ? 'Mia ate everything she earned. Omar ate just as much as she did, and still has ' + loaves(s.omar) + ' left.' : y === 10 || s.farms === 6 ? 'After ' + num(y) + ' years, Omar owns six farms. Mia still works on the first one, and has saved nothing.' : Y[y - 1].farms < s.farms ? 'Omar buys another farm with his savings. He now owns ' + num(s.farms) + '.' : 'Omar owns ' + num(s.farms) + ' farms, and has ' + loaves(s.omar) + ' saved up for the next one.'); }
    a.do.year = function () { st.stop(); playing = false; y = y >= 10 ? 0 : y + 1; show(); }; a.do.ten = function () { st.stop(); if (y >= 10) y = 0; playing = true; show(); (function go() { if (y >= 10) { playing = false; return; } st.after(0.65, function () { y++; show(); go(); }); })(); if (calm) { y = 10; show(); } }; a.do.reset = function () { st.stop(); y = 0; show(); }; show();
  });

  // 6. taxes
  scene('tax', function (a) {
    var st = a.st = new Stage(a.box, { h: 128, road: ROAD, seed: 5 }), rate = 0, ill = null, slider = $('input', a.fig), out = $('output', a.fig); farm(st); st.pile('field', 130, 46, { endless: true, hide: true }); st.tag('own', 34, 5, 'Omar\'s farm', 'own'); st.pile('pot', 128, 78, { cols: 5 });
    B.FOUR.forEach(function (p, i) { st.person(p, 20 + i * 38, 98, { click: sick, note: 'click me' }); }); st.person('mayor', 172, 98, { look: 'governor', sash: true, name: 'Mayor', count: false, pile: false }); st.person('omar', 208, 98, { tier: 2, rich: true, cols: 3 });
    function sick(id) { ill = ill === id ? null : id; show(true); }
    function text(r) {
      var pct = Math.round(rate * 100), who = ill && NAME[ill]; if (!ill) return rate ? 'The mayor collects ' + loaves(r.pot) + ' and passes them on to whoever has the least. Omar still owns the farm. Now click on someone to give them the flu.' : 'Everyone is healthy, and there are no taxes. Click on someone to give them the flu.';
      if (!rate) return who + ' is ill and can\'t work, so there\'s no pay either. Without taxes, that\'s ' + who + '\'s problem.'; if (rate >= 0.5) return 'At ' + pct + '%, everyone ends up with ' + loaves(r.get[ill]) + ', whether they worked or not. That\'s great news for ' + who + ', and less great if you were hoping to be rewarded for working.';
      return who + ' is ill, but still gets ' + loaves(r.get[ill]) + '. ' + (r.get[ill] < 1.45 ? 'That isn\'t enough to live on, but it beats nothing.' : r.get.omar - r.get[ill] > 0.05 ? 'Omar still ends up with the most, and he still owns the farm.' : 'Omar ends up with the same as everyone else, but he still owns the farm.');
    }
    function show(path) { var r = B.welfare(rate, ill), p; slider.value = Math.round(rate * 100); out.textContent = Math.round(rate * 100) + '%'; B.FOUR.forEach(function (id) { p = st.who[id]; st.mood(id, r.get[id]); p.pose = id === ill ? 'slump' : 'stand'; p.bub = id === ill ? 'tear' : null; p.sm.textContent = id === ill ? 'has the flu' : ''; }); if (!ill && !rate) B.FOUR.forEach(function (id) { st.who[id].sm.textContent = 'click me'; }); st.who.omar.expr = r.get.omar >= 3 ? 'happy' : 'neutral'; a.say(text(r)); a.mark({ ill: !!ill, tax: rate > 0, half: rate >= 0.5 });
      if (!path) { st.stop(); st.all(r.get); st.show('pot', 0); return; } B.FIVE.forEach(function (id) { st.show(id, 0); }); st.show('pot', 0); var steps = [[['field', 'omar', r.made]], B.FOUR.map(function (id) { return ['omar', id, r.before[id]]; })]; if (rate) steps.push(B.FIVE.map(function (id) { return [id, 'pot', r.before[id] * rate]; }), B.FIVE.map(function (id) { return ['pot', id, r.got[id], 0.35]; })); st.run(steps, Object.assign({ pot: 0 }, r.get)); }
    slider.addEventListener('input', function () { rate = +slider.value / 100; show(); }); a.do.ill = function () { ill = ill ? null : 'tomas'; show(true); }; a.do.tax = function () { rate = 0.3; show(true); }; a.do.half = function () { rate = 0.5; if (!ill) ill = 'tomas'; show(true); }; show();
  });

  // 7. the workers buy the farm
  scene('coop', function (a) {
    var st = a.st = new Stage(a.box, { h: 128, road: ROAD, seed: 5 }), own = 'omar', split = 'same'; farm(st); st.pile('heap', 62, 74, { cols: 4 }); st.pile('field', 130, 46, { endless: true, hide: true }); st.tag('own', 34, 5, 'Omar\'s farm', 'own'); row(st, B.FOUR, 28, 42, 98, { each: function (id) { return { note: 'made ' + B.MADE[id] }; } }); st.person('omar', 204, 98, { tier: 2, rich: true, note: 'profit' });
    function show(path) { var o = st.who.omar, r = own === 'omar' ? B.owner(2) : B.coop(split, 1), g = Object.assign({ omar: 0, heap: 0 }, r.get); if (own === 'omar') { o.gone = false; st.go('omar', 204, 98); o.expr = 'happy'; } else if (!o.gone) { o.expr = 'angry'; st.go('omar', 256, 98, function () { o.gone = true; st.dirty = true; }); } st.piles.omar.hide = own !== 'omar'; B.FOUR.forEach(function (p) { st.mood(p, g[p]); }); st.tag('own', 34, 5, own === 'omar' ? 'Omar\'s farm' : 'the workers\' farm', 'own');
      a.say(own === 'omar' ? 'Omar owns the farm, pays two loaves each, and keeps four.' : split === 'same' ? 'Everyone gets three loaves, one more than under Omar. Mia made four, though, and she has noticed.' : 'Everyone gets what they made. Mia is happy with this, and Tomas would like to hold the vote again.'); a.mark({ buy: own !== 'omar', same: own !== 'omar' && split === 'same', work: own !== 'omar' && split === 'work' });
      if (!path) { st.stop(); st.all(g); return; } B.FIVE.forEach(function (p) { st.show(p, 0); }); st.show('heap', 0); var via = own === 'omar' ? 'omar' : 'heap'; st.run([[['field', via, 12]], B.FOUR.map(function (p) { return [via, p, r.get[p], 0.1]; })], g); if (own !== 'omar' && !o.gone && !calm) { o.tx = 256; o.ty = 98; } }
    a.do.buy = function () { own = own === 'omar' ? 'workers' : 'omar'; show(true); }; a.do.same = function () { own = 'workers'; split = 'same'; show(true); }; a.do.work = function () { own = 'workers'; split = 'work'; show(true); }; show();
  });

  // 8. good years and bad years, side by side
  scene('risk', function (a) {
    var st = a.st = new Stage(a.box, { h: 200, road: function (x, y) { return (y > 60 && y < 76) || (y > 160 && y < 176) ? 1 : 0; }, seed: 17 }), h = 1, X = [66, 102, 138, 174]; st.house('cottage', 32, 64, { v: 2 }); st.house('cottage', 32, 164, { v: 0 }); st.tag('a', 32, 8, 'Omar\'s farm', 'own'); st.tag('b', 32, 108, 'the co-op', 'own'); st.field(76, 16, 44, 22, 0); st.field(128, 16, 44, 22, 4); st.field(76, 116, 44, 22, 0); st.field(128, 116, 44, 22, 4); st.pile('fa', 124, 28, { endless: true, hide: true }); st.pile('fb', 124, 128, { endless: true, hide: true });
    B.FOUR.forEach(function (p, i) { st.person(p, X[i], 74, { name: NAME[p] }); }); st.person('omar', 210, 74, { tier: 2, rich: true, cols: 3 }); [['rex', 'Rex'], ['noor', 'Noor'], ['w1', 'Wren', 4], ['w2', 'Zara', 3]].forEach(function (q, i) { st.person(q[0], X[i], 174, { name: q[1], v: q[2] == null ? V[q[0]] : q[2] }); });
    function show(path) { var o = B.ownerHarvest(h), c = B.coop('same', h), each = c.get.mia, g = Object.assign({}, o.get, { rex: each, noor: each, w1: each, w2: each }), k = { rex: 1, noor: 1, w1: 1, w2: 1 }; g.omar = Math.max(0, o.get.omar); B.FOUR.forEach(function (p) { st.mood(p, 2); }); Object.keys(k).forEach(function (p) { st.mood(p, each); }); st.who.omar.expr = o.get.omar > 0 ? 'happy' : 'nervous'; st.who.omar.bub = o.get.omar < 0 ? 'sweat' : null;
      function end() { st.all(g); if (o.get.omar < 0) st.who.omar.ct.textContent = r1(o.get.omar); }
      a.say(h > 1 ? 'A good year, with eighteen loaves on each farm. Omar\'s workers get their two loaves as usual, and Omar gets ten. In the co-op, everyone gets four and a half.' : h < 1 ? 'A bad year, with only six loaves on each farm. Omar still owes his workers eight, so he has to take two from his own savings. In the co-op, everyone is down to one and a half.' : 'A normal year, with twelve loaves on each farm. Omar\'s workers get two each and he gets four. In the co-op, everyone gets three.'); a.mark({ good: h > 1, normal: h === 1, bad: h < 1 });
      if (!path) { end(); return; } Object.keys(g).forEach(function (p) { st.show(p, 0); }); st.run([[['fa', 'omar', o.made]].concat(Object.keys(k).map(function (p) { return ['fb', p, each]; })), B.FOUR.map(function (p) { return ['omar', p, 2]; })], g, end); if (calm) end(); }
    a.do.good = function () { h = 1.5; show(true); }; a.do.normal = function () { h = 1; show(true); }; a.do.bad = function () { h = 0.5; show(true); }; show();
  });

  // 9. everything goes through the storehouse
  scene('store', function (a) {
    var st = a.st = new Stage(a.box, { h: 142, road: function (x, y) { return y > 74 && y < 112 ? 2 : 0; }, seed: 9 }), mode = 'same', naps = [], takes = false, U = B.FIVE; st.house('hall', 120, 72); st.tree(18, 56, 2); st.tree(40, 46, 0); st.tree(224, 54, 4); st.field(170, 34, 34, 22, 0); st.pile('field', 187, 44, { endless: true, hide: true }); st.pile('store', 96, 92, { cols: 5 }); st.tag('own', 120, 29, 'everyone\'s storehouse', 'own');
    st.person('mayor', 134, 92, { look: 'governor', sash: true, label: false, cols: 3 }); row(st, U, 24, 45, 116, { each: function (id) { return { click: nap, note: 'click me' }; } });
    function nap(id) { var i = naps.indexOf(id); if (i < 0) naps.push(id); else naps.splice(i, 1); show(true); }
    function text(r) {
      var n = naps.length, who = n && NAME[naps[0]], each = r.get[U.filter(function (p) { return naps.indexOf(p) < 0; })[0]];
      if (takes) return 'The mayor takes a third before anyone else gets to see it' + (mode === 'same' && !n ? ', and tells everyone that it was a bad harvest. They get two loaves each.' : ', and tells everyone that it was a bad harvest.');
      if (n === 5) return 'Everyone stays in bed. There\'s nothing to divide, but at least it\'s divided equally.'; if (!n) return mode === 'same' ? 'Fifteen loaves, and everyone gets three. Now click on someone to let them take the season off.' : 'Everyone gets as much as they made: four for Mia, two for Tomas, and three for the rest.';
      if (mode === 'work') return n === 1 ? who + ' stays in bed, and gets nothing. Everyone else gets what they made.' : cap(num(n)) + ' people stay in bed, and get nothing.';
      return n === 1 ? who + ' stays in bed and still gets ' + loaves(r.get[naps[0]]) + '. Everyone else gets ' + num(each) + ' as well, and they had to work for it.' : cap(num(n)) + ' people stay in bed. Everyone gets ' + loaves(each) + ' now, including them.';
    }
    function show(path) { var r = B.store(mode, naps, takes), g = Object.assign({ store: 0, mayor: r.stolen }, r.get); U.forEach(function (p) { var w = st.who[p], z = naps.indexOf(p) >= 0; st.mood(p, g[p]); w.pose = z ? 'sit' : 'stand'; w.bub = z ? 'zzz' : null; w.sm.textContent = z ? 'in bed' : 'works'; if (z) w.expr = 'happy'; }); st.who.mayor.expr = takes ? 'smug' : 'neutral'; a.say(text(r)); a.mark({ same: mode === 'same', work: mode === 'work', take: takes, joe: naps.indexOf('joe') >= 0, everyone: naps.length === 5 });
      if (!path) { st.stop(); st.all(g); return; } U.concat('mayor', 'store').forEach(function (p) { st.show(p, 0); }); st.run([[['field', 'store', r.made]], takes ? [['store', 'mayor', r.stolen]] : [], U.map(function (p) { return ['store', p, r.get[p], 0.1]; })], g); }
    a.do.start = function () { mode = 'same'; naps = []; takes = false; show(true); }; a.do.joe = function () { var i = naps.indexOf('joe'); if (i < 0) naps.push('joe'); else naps.splice(i, 1); takes = false; show(true); }; a.do.everyone = function () { naps = naps.length === 5 ? [] : U.slice(); show(true); }; a.do.same = function () { mode = 'same'; show(true); }; a.do.work = function () { mode = 'work'; show(true); }; a.do.take = function () { takes = !takes; if (takes) { naps = []; mode = 'same'; } show(true); }; show();
  });

  // 10. you are the planner
  scene('plan', function (a) {
    var st = a.st = new Stage(a.box, { h: 118, road: ROAD, seed: 11 }), round = 0, makers = 3, help = 'none', short = null, miss = 0, done = false, ids = ['mia', 'joe', 'lena', 'tomas', 'rex', 'noor'], slider = $('input', a.fig), out = $('output', a.fig), info = $('.want', a.fig), btn = $('.go', a.fig); st.house('cottage', 34, 60, { v: 2 }); st.house('house', 206, 60, { v: 1 }); st.tag('b', 34, 5, 'bakery', 'plain'); st.tag('c', 214, 5, 'tailor', 'plain'); st.thing(F.prop('desk'), 120, 70); st.person('mayor', 120, 62, { look: 'governor', sash: true, label: false, pile: false }); st.pile('bread', 76, 66, { cols: 4 }); st.pile('coats', 164, 66, { cols: 4, art: COAT }); ids.forEach(function (id) { st.person(id, 60, 96, { label: false, pile: false, speed: 95, side: true }); });
    function seat(now) { ids.forEach(function (id, i) { var tail = i >= 6 - makers, k = tail ? 5 - i : i, x = tail ? 226 - k * 16 : 14 + k * 16, y = 96 + (k % 2) * 6, p = st.who[id]; p.bub = null; p.expr = 'neutral'; if (now) { p.x = p.tx = x; p.y = p.ty = y; p.face = tail ? 'left' : 'right'; } else if (p.tx !== x || p.ty !== y) st.go(id, x, y, function () { p.face = tail ? 'left' : 'right'; }); }); out.textContent = num(makers) + ' of six'; slider.value = makers; }
    function hint() { st.who.mayor.look = help === 'computer' ? 'ai' : 'governor'; st.dirty = true; var c = B.claims(round, short), t = B.plan(round, makers); info.textContent = help === 'ask' ? 'You asked everyone what they need. They say ' + num(c.coats) + ' coats and ' + loaves(c.bread) + ', although six people can only make twelve things in total.' : help === 'computer' ? 'The computer counted: the village needs ' + num(t.coatsWanted) + ' coats and ' + loaves(t.breadWanted) + '.' : 'Every worker makes two coats or two loaves, so there will be twelve things in total. Nobody has told you what the village needs.'; a.mark({ ask: help === 'ask', computer: help === 'computer' }); }
    function fresh() { done = false; st.who.mayor.bub = null; st.show('bread', 0); st.show('coats', 0); btn.textContent = 'Start the season'; hint(); seat(); }
    function start() { if (done) { round++; fresh(); a.say('A new season, and people\'s needs have changed. How many should make coats?'); return; } var r = B.plan(round, makers); done = true; btn.textContent = 'Next season'; st.run([[['x', 'bread', r.breadMade], ['y', 'coats', r.coatsMade, 0, COAT]]], { bread: r.breadMade, coats: r.coatsMade });
      var gap = r.shortCoats + r.shortBread; if (gap) miss++; short = r.shortCoats ? 'coats' : r.shortBread ? 'bread' : null; $('.score', a.fig).textContent = (round + 1 - miss) + ' of ' + (round + 1) + ' right'; ids.slice(0, Math.min(6, gap)).forEach(function (id) { st.who[id].expr = 'sad'; }); st.who.mayor.bub = gap ? 'sweat' : 'heart';
      var why = help === 'computer' ? 'The computer did tell you.' : help === 'ask' ? 'Nobody\'s answer would have told you that.' : 'You couldn\'t have known.', need = 'The village needed ' + num(r.coatsWanted) + ' coats and ' + loaves(r.breadWanted) + '. ';
      a.say(!gap ? (help === 'computer' ? 'Exactly right. It turns out that this job is easy, as long as something else knows everything.' : 'Exactly right! ' + need + 'Now do it again.') : r.shortCoats ? cap(num(r.shortCoats)) + ' people have no coat, and ' + loaves(r.shortCoats) + ' went stale. ' + need + why : 'The village is ' + loaves(r.shortBread) + ' short, and has ' + num(r.shortBread) + ' coats that nobody wants. ' + need + why); }
    st.pile('x', 34, 50, { endless: true, hide: true }); st.pile('y', 206, 50, { endless: true, hide: true }); slider.addEventListener('input', function () { if (done) { round++; done = false; st.stop(); st.show('bread', 0); st.show('coats', 0); btn.textContent = 'Start the season'; a.say('A new season, and people\'s needs have changed.'); } makers = +slider.value; st.who.mayor.bub = null; seat(); hint(); });
    btn.addEventListener('click', start); a.do.ask = function () { help = help === 'ask' ? 'none' : 'ask'; if (done) { round++; fresh(); } hint(); a.say(help === 'ask' ? 'People tend to round up a little when they talk to the mayor. Good luck.' : 'You stop asking.'); }; a.do.computer = function () { help = help === 'computer' ? 'none' : 'computer'; if (done) { round++; fresh(); } hint(); a.say(help === 'computer' ? 'Two units per worker, so divide the coats by two and you\'re done.' : 'You switch the computer off.'); }; seat(true); hint(); a.say('You\'re the mayor. How many people should make coats?');
  });

  // 11. three switches
  var KIND = {
    'private.prices.low': ['Capitalism', 'The United States is fairly close, although taxes add up to about a quarter of the economy even there.', 'Anyone can start something, and prices tell people what\'s needed.', 'What you get depends on what you own, and on whether you\'re able to work.'],
    'private.prices.high': ['A welfare state', 'Denmark, Sweden, and to some extent most of Western Europe.', 'You keep the market, and an illness doesn\'t ruin you.', 'Somebody has to pay for it, and at some point people may stop bothering to earn more.'],
    'workers.prices.low': ['Market socialism, with co-ops', 'Mondragon in Spain works like this, inside a capitalist country. Yugoslavia tried it with a whole one.', 'There\'s no owner to take a cut, and the workers have a say.', 'The workers also share the losses, and it\'s hard to find the money for a second farm.'],
    'workers.prices.high': ['Market socialism with a welfare state on top', 'I couldn\'t find a country that has tried this. The philosopher John Rawls thought that something like it could be a just society.', 'Nobody lives off owning things, and nobody falls through the cracks.', 'It has the problems of both, and as far as I know, it hasn\'t been tested on a large scale.'],
    'public.prices.low': ['Market socialism, the other kind', 'China\'s state-owned companies work roughly like this, next to a very large private sector.', 'The profits belong to everyone, at least on paper, and prices still tell people what\'s needed.', 'The people who run the companies answer to the government, which isn\'t the same as answering to everyone.'],
    'public.plan.low': ['Socialism, the planned kind', 'The Soviet Union, and most of Eastern Europe during the Cold War.', 'Nobody gets rich from owning things, and nobody has to be unemployed.', 'Someone has to know what everyone needs, and be trusted with the only key.'],
    'private.plan.low': ['A war economy', 'The US in World War II. Car companies stayed private, but in February 1942 the government had them stop making cars and build tanks and planes instead.', 'It\'s very good at making a lot of one thing in a hurry.', 'It\'s not much fun if you wanted a car.'],
    'workers.plan.low': ['A collective farm', 'The Soviet kolkhoz. On paper it belonged to its members, but the state decided how much they had to deliver, and at what price.', 'You own the farm together with your neighbours.', 'That doesn\'t mean much if someone else decides what happens to the bread.']
  };
  scene('build', function (a) {
    var st = a.st = new Stage(a.box, { h: 128, road: ROAD, seed: 5 }), S = { own: 'private', how: 'prices', tax: 'low' }; farm(st); st.pile('field', 130, 46, { endless: true, hide: true }); st.pile('heap', 62, 74, { cols: 4 }); st.pile('pot', 146, 78, { cols: 5 }); row(st, B.FOUR, 20, 38, 98); st.person('mayor', 168, 98, { look: 'governor', sash: true, name: 'Mayor', count: false }); st.person('omar', 208, 98, { cols: 3 });
    function show(path) {
      var r = B.build(S.own, S.how, S.tax), g = Object.assign({ heap: 0, pot: 0, mayor: r.sent }, r.get), key = S.own + '.' + S.how + '.' + S.tax, k = KIND[key] || KIND[S.own + '.' + S.how + '.low'], idle = !KIND[key], o = st.who.omar; o.rich = S.own === 'private'; B.FIVE.forEach(function (p) { st.mood(p, g[p]); }); st.tag('own', 34, 5, S.own === 'private' ? 'Omar\'s farm' : S.own === 'workers' ? 'the workers\' farm' : 'everyone\'s farm', 'own'); st.tag('how', 116, 5, S.how === 'prices' ? 'prices decide' : 'the mayor decides', 'cost'); st.tag('tax', 192, 5, r.sent ? 'the state takes a third' : S.how === 'plan' && S.own === 'public' ? 'all of it is shared' : S.tax === 'high' ? 'high taxes' : 'low taxes', 'tax'); st.who.mayor.bub = S.how === 'plan' ? 'quest' : null;
      $('.kind b', a.fig).textContent = k[0]; all('.kind dd', a.fig).forEach(function (d, i) { d.textContent = k[i + 1]; }); $('.kind p', a.fig).textContent = idle ? (r.sent ? 'The tax switch doesn\'t change anything here, because the deliveries already are the tax.' : S.how === 'plan' ? 'The tax switch doesn\'t change the name here. When someone else already decides what gets made and who gets it, taxes are a detail.' : 'The tax switch doesn\'t change the name here, because the ownership is what makes it socialism.') : ''; ['own', 'how', 'tax'].forEach(function (q) { all('[data-s^="' + q + '="]', a.fig).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-s') === q + '=' + S[q])); }); });
      if (!path) { st.all(g); return; } B.FIVE.concat('heap', 'pot', 'mayor').forEach(function (p) { st.show(p, 0); }); var via = S.own === 'private' ? 'omar' : S.own === 'workers' ? 'heap' : 'pot', steps = [[['field', via, 15]]]; if (r.sent) steps.push([[via, 'mayor', r.sent]]); steps.push(B.FIVE.filter(function (p) { return p !== via; }).map(function (p) { return [via, p, r.before[p]]; })); if (r.rate) steps.push(B.FIVE.map(function (p) { return [p, 'pot', r.before[p] * r.rate]; }), B.FIVE.map(function (p) { return ['pot', p, r.got[p], 0.3]; })); st.run(steps, g); }
    all('[data-s]', a.fig).forEach(function (b) { b.addEventListener('click', function () { var kv = b.getAttribute('data-s').split('='); S[kv[0]] = kv[1]; show(true); }); }); function set(o, h, t) { return function () { S = { own: o, how: h, tax: t }; show(true); }; } a.do.dk = set('private', 'prices', 'high'); a.do.ussr = set('public', 'plan', 'low'); a.do.us = set('private', 'prices', 'low'); show();
  });

  // ---------- the reader's own answer, at the end
  var SAYS = { capitalism: 'That\'s closest to <b>capitalism</b>, where the workers get a wage and the owner keeps what\'s left.', coop: 'That\'s closest to <b>market socialism</b>, where the workers own the farm and divide everything between them.', coopwork: 'That\'s closest to <b>market socialism</b>, in the version where everyone gets what they made.', socialism: 'That\'s closest to <b>socialism</b>, at least the version where everyone gets the same.', lord: 'That\'s more for the owner than most capitalists would dare to ask for. The closest match is probably <b>feudalism</b>, which we didn\'t cover.', own: 'That doesn\'t look like any of the four. You may have invented <b>a new system</b>, although I\'d like to hear from the others before we try it.' };
  function recap() { var b = $('#mine'); if (!b) return; if (!mine) { b.innerHTML = 'You haven\'t handed out your twelve loaves yet. <a href="#start">Go back and do it</a>, I\'ll wait.'; return; } b.innerHTML = 'At the start, you gave ' + B.FIVE.map(function (p, i) { return (i === 4 ? 'and ' : '') + NAME[p] + ' ' + num(mine[p]).replace('no', 'none'); }).join(', ') + '. ' + SAYS[B.closest(mine)]; }

  function start() {
    Object.keys(todo).forEach(open); recap();
    document.addEventListener('click', function (e) { var b = e.target.closest('[data-do]'); if (!b) return; var k = b.getAttribute('data-do').split('.'), s = scenes[k[0]]; if (!s || !s.do[k[1]]) return; s.st.seen = true; s.do[k[1]](); if (!s.fig.contains(b)) { var f = s.fig.getBoundingClientRect().height < innerHeight - 90 ? s.fig : s.box; f.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); } });
    requestAnimationFrame(loop);
  }
  window.Bread = { scenes: scenes, stages: stages, Stage: Stage, farm: farm, ROAD: ROAD, SPOT: SPOT };   // bread-loop.js draws the same farm on cards that link here
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
