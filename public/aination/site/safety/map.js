/* The map of the risks. A few villagers are on their way to a country with a good AI in charge, and three side roads lead somewhere else.
 * Pick a place, and they walk there while its text opens. All texts are in index.html, so the page also works without this file.
 *   <div id="map" class="mp wide tc"> <canvas> </div>   <div id="places"> <article class="place" id="r-..." data-street=".." data-sign=".."> ... </div> */
(function () {
  'use strict';
  const box = document.getElementById('map'), shelf = document.getElementById('places'); if (!box || !shelf || !window.Safety) return;
  const S = window.Safety, places = [...shelf.querySelectorAll('.place')], ids = places.map((p) => p.id.slice(2)), el = (tag, cls, text, into) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (into) into.append(e); return e; };
  const STREETS = { lose: 'We lose control', harm: 'Someone does harm', power: 'Someone takes power' }, on = (street) => places.filter((p) => p.dataset.street === street).map((p) => p.id.slice(2));

  // ---------- where everything is, for a wide and for a narrow screen. All numbers are pixels of the picture, and each of them is two on the screen.
  function wide(W) {
    const at = {}, way = {}, road = [], main = 138, up = 60, down = 216, j1 = 84, j2 = Math.round(W * 0.375), start = [34, main], goal = [W - 46, main];
    const street = (list, root, corner, xs, y) => { list.forEach((id, i) => { at[id] = [xs[i], y]; way[id] = [...root, corner, ...xs.slice(0, i + 1).filter((x) => xs[i] < corner[0] ? x === xs[i] : x >= corner[0]).map((x) => [x, y])]; }); };
    const step = (W - 74 - j1 - 36) / 4; street(on('lose'), [start, [j1, main]], [j1, up], [0, 1, 2, 3].map((i) => Math.round(j1 + 26 + i * step)), up);
    street(on('harm'), [start, [j1, main]], [j1, down], [j1 - 42, j1 + 42], down);
    const s3 = (W - 36 - j2 - 13) / 4; street(on('power'), [start, [j1, main], [j2, main]], [j2, down], [0, 1, 2, 3, 4].map((i) => Math.round(j2 + 13 + i * s3)), down);
    at.start = start; at.goal = goal; way.start = [start]; way.goal = [start, [j1, main], [j2, main], goal];
    road.push([[-10, main], goal], [[j1, up], [j1, down]], [[j1, up], [at[on('lose')[3]][0] + 14, up]], [[at[on('harm')[0]][0] - 14, down], [at[on('harm')[1]][0] + 14, down]], [[j2, main], [j2, down]], [[j2, down], [at[on('power')[4]][0] + 14, down]]);
    return { W, H: 262, at, way, road, cell: { lose: Math.round(step) - 2, harm: 80, power: Math.round(s3) - 2, start: 60, goal: 88 }, signs: { lose: [j1 + 11, main - 21], harm: [j1 + 11, main + 10], power: [j2 + 11, main + 10] }, trees: [[8, 40], [30, 24], [62, 32], [14, 74], [50, 82], [W * 0.43, 129], [W * 0.62, 124], [W * 0.7, 130], [W - 12, 40], [W - 98, 34], [8, 256], [W * 0.655, 166]], cottages: [[20, 124, 2], [57, 117, 3]] };
  }
  function narrow(W) {
    const at = {}, way = {}, road = [], signs = {}, x0 = 13, right = W - 6, cw = (W - 24) / 2, col = [Math.round(23 + cw * 0.5), Math.round(23 + cw * 1.5)], start = [50, 44]; let y = 44, trunk = [start, [x0, y]]; way.start = [start]; at.start = start;
    for (const s of ['lose', 'harm', 'power']) {
      const list = on(s), rows = Math.ceil(list.length / 2); y += s === 'lose' ? 30 : 24; signs[s] = [x0 + 12, y - 5]; y += 60; trunk = [...trunk, [x0, y]]; let path = trunk;
      for (let r = 0; r < rows; r++) {                      // the first row goes to the right, and the others come back from the end of it
        const ry = y + r * 77; if (r) path = [...path, [right, ry]]; let p = path;
        list.slice(r * 2, r * 2 + 2).forEach((id, i, two) => { at[id] = [col[r ? 1 - i : i], ry]; p = [...p, at[id]]; way[id] = p; if (i === two.length - 1) road.push(r ? [[at[id][0] - 12, ry], [right, ry]] : [[x0, ry], [rows > 1 ? right : at[id][0] + 14, ry]]); });
        if (!r) path = [...p, [right, ry]];
      }
      if (rows > 1) road.push([[right, y], [right, y + (rows - 1) * 77]]); y += (rows - 1) * 77 + 26;
    }
    const goal = [Math.round(W * 0.55), y + 92]; at.goal = goal; way.goal = [...trunk, [x0, goal[1]], goal]; road.push([[x0, 44], [x0, goal[1]]], [[x0, goal[1]], [W + 10, goal[1]]], [[x0, 44], [W + 10, 44]]);
    return { W, H: goal[1] + 34, at, way, road, cell: { lose: cw - 2, harm: cw - 2, power: cw - 2, start: 60, goal: 88 }, signs, trees: [[W - 14, 30], [W - 34, 24], [W - 14, goal[1] - 24], [W * 0.24, goal[1] - 28], [40, goal[1] - 112], [66, goal[1] - 126]], cottages: [[82, 30, 2], [122, 26, 3]] };
  }

  // ---------- the little scenes. Each of them stands on the grass above its road.
  let talk; const TALK = () => talk || (talk = Object.assign(window.VillageArt.ascii(['.kkkkkkkkkkkkk.', 'kwwwwwwwwwwwwwk', 'kwwwwwwwwwwwwwk', 'kwwbbwwbbwwbbwk', 'kwwbbwwbbwwbbwk', 'kwwwwwwwwwwwwwk', 'kwwwwwwwwwwwwwk', '.kkkkwkkkkkkkk.', '....kwk........', '.....k.........'], { k: window.VillageArt.C('#2a2a2a'), w: window.VillageArt.C('#fffdf3'), b: window.VillageArt.C('#4a5a78') }).canvas(), { ax: 5, ay: 10 }));
  const seq = (t, n, each) => Math.floor(t / each) % n;
  const SCENE = {
    start: () => {},
    fast(s, x, y, t) {                                      // every AI builds the next ones, faster every time
      const u = t % 7.5, n = u < 2.4 ? 1 : u < 4.2 ? 2 : u < 5.4 ? 4 : 8, spots = [[-19, 2], [-7, 2], [5, 2], [17, 2], [-13, -7], [-1, -7], [11, -7], [23, -7]];
      for (let i = 0; i < n; i++) s.who(x - 2 + spots[i][0], y + spots[i][1], { look: 'ai', pose: i < n / 2 && n < 8 ? 'push' : 'stand', view: n === 8 ? 'front' : 'side' });
      if (n < 8) s.prop('sparkle', x - 2 + spots[n - 1][0] + 11, y - 6, 300, seq(t, 2, 0.25));
    },
    slow(s, x, y, t) {                                      // the robot does the work, and people sit down
      const a = S.shuttle([[x - 22, y - 5], [x + 6, y - 5]], t, 13, 0.8); s.who(a.x, a.y, { look: 'robot', pose: 'carry', face: a.face, f: a.f }); s.who(x + 10, y + 2, { v: s.V.tomas, view: 'front', pose: 'sit' }); s.who(x + 23, y + 2, { v: s.V.zara, view: 'front', pose: 'sit' }); if (t % 5 > 1.5) s.say('zzz', x + 18, y - 20);
    },
    talk(s, x, y, t) {                                      // one AI talks, and one person after the other is convinced
      const n = seq(t, 5, 1.3); s.who(x - 20, y, { look: 'ai', pose: n < 4 ? 'point' : 'stand' }); ['mia', 'joe', 'noor'].forEach((p, i) => s.who(x + 1 + i * 11, y + (i % 2) * 3 - 1, { v: s.V[p], face: 'left', expr: i < n ? 'happy' : 'neutral' })); s.put(TALK(), x - 18, y - 24, 900); if (n > 2) s.say('heart', x + 14, y - 24);
    },
    cover(s, x, y, t) {                                     // the inspector writes that everything is fine
      s.who(x - 17, y, { look: 'robot', expr: 'nervous' }); s.who(x + 8, y, { look: 'ai', face: 'left', pose: 'write' }); s.prop('paper', x + 21, y - 2 - Math.max(0, Math.sin(t * 2)) * 3, 200); s.say('heart', x - 4, y - 25 - (seq(t, 2, 0.6)));
    },
    open(s, x, y, t) {                                      // a chest that is open to everybody
      s.prop('chest', x - 4, y); s.prop('sparkle', x - 4, y - 10, 300, seq(t, 2, 0.3)); s.who(x - 22, y + 1, { v: s.V.lena, pose: 'take', expr: 'happy' }); s.who(x + 13, y - 3, { v: s.V.rex, face: 'left', pose: 'take', expr: 'happy' }); s.who(x + 27, y + 2, { look: 'tycoon', face: 'left', pose: t % 4 < 2 ? 'stand' : 'take', expr: 'smug' }); if (t % 4 > 2) s.say('bang', x + 27, y - 32);
    },
    key(s, x, y, t) {                                       // the same chest with a guard
      s.prop('chest', x + 12, y); s.who(x + 26, y - 1, { look: 'police', face: 'left', expr: 'smug', pose: t % 5 > 3 ? 'take' : 'stand' }); s.who(x - 6, y, { look: 'police', face: 'left', pose: 'push' }); s.who(x - 24, y + 1, { v: s.V.wren, expr: 'sad' }); if (t % 5 > 3) s.say('cash', x + 26, y - 27); else s.say('quest', x - 24, y - 26);
    },
    coup(s, x, y, t) {                                      // machines stand in front of the ballot box
      s.who(x - 21, y, { look: 'governor', pose: 'point', sash: true, expr: 'smug' }); [0, 1, 2].forEach((i) => s.who(x - 6 + i * 9, y - 2 + (i % 2) * 3, { look: 'robot', pose: 'walk', f: (seq(t, 4, 0.2) + i) % 4 })); s.prop('ballotbox', x + 24, y + 3, 500); s.prop('xmark', x + 24, y - 5, 501);
    },
    loyal(s, x, y, t) {                                     // everybody waits in line, one gets it under the table
      const u = t % 4.5; s.prop('desk', x - 6, y + 4); s.who(x - 6, y - 3, { look: 'ai', view: 'front' }); s.who(x - 25, y + 2, { v: s.V.mia, expr: u > 2 ? 'sad' : 'neutral' }); s.who(x + 21, y + 1, { look: 'tycoon', face: 'left', pose: 'take', expr: 'smug' }); if (u < 2) s.prop('envelope', x + 1 + u * 7, y - 6, 400); else s.say('heart', x + 21, y - 33);
    },
    needless(s, x, y, t) {                                  // the protest has nobody to annoy
      const a = S.shuttle([[x + 2, y - 7], [x + 24, y - 7]], t, 14, 0.5); s.who(a.x, a.y, { look: 'robot', pose: 'carry', face: a.face, f: a.f }); s.prop('sack', x + 26, y + 3); s.prop('sack', x + 18, y + 5); s.who(x + 5, y + 2, { look: 'governor', view: 'front', sash: true, expr: 'neutral' }); s.who(x - 14, y + 1, { v: s.V.joe, pose: 'sign', expr: 'angry', f: seq(t, 2, 0.4) }); s.who(x - 24, y - 3, { v: s.V.zara, pose: 'cheer', expr: 'angry' }); if (t % 3 < 1.6) s.say('angry', x - 18, y - 31);
    },
    forever(s, x, y, t) {                                   // it doesn't get old, and it sees every meeting
      s.prop('stool', x - 2, y); s.who(x - 2, y - 6, { look: 'ai', view: 'front', sash: true, expr: 'smug' }); s.who(x - 21, y + 1, { look: 'robot', pose: 'photo' }); s.who(x + 20, y + 1, { v: s.V.noor, view: 'side', face: t % 3 < 1.5 ? 'left' : 'right', expr: 'nervous' }); if (t % 3 < 0.35) s.prop('sparkle', x - 11, y - 14, 300, 1); if (t % 6 > 3) s.say('sweat', x + 21, y - 26);
    },
    grab(s, x, y, t) {                                      // somebody changes one line behind its back
      const u = t % 4.5; s.who(x + 2, y - 1, { look: 'ai', view: 'front', sash: true, expr: u > 2.6 ? 'nervous' : 'happy' }); s.who(x - 20 + Math.min(7, u * 5), y, { look: 'tycoon', pose: 'push', expr: 'smug' }); s.who(x + 22, y + 1, { v: s.V.lena, face: 'left', expr: u > 2.6 ? 'shocked' : 'happy' }); s.prop('paper', x - 4, y - 12, 400); s.say(u > 2.6 ? 'cash' : 'heart', x + 3, y - 28);
    },
    goal(s, x, y, t) {
      s.house('hall', x, y - 20); s.who(x, y - 6, { look: 'ai', view: 'front', sash: true, expr: 'happy' }); s.who(x - 25, y - 5, { v: s.V.mia, expr: 'happy', pose: 'wave' }); s.who(x + 24, y - 6, { v: s.V.joe, face: 'left', expr: 'happy' }); s.who(x + 36, y - 3, { v: s.V.omar, face: 'left', expr: 'happy', pose: 'cheer' }); s.say('heart', x, y - 31 - seq(t, 2, 0.7));
    },
  };

  // ---------- the travellers
  const GROUP = [{ v: S.V.mia }, { v: S.V.rex }, { v: S.V.zara }, { v: S.V.omar }], GAP = 10;
  let map, stage, now = 'start', trail, gone = 0, total = 0, signs = {}, buttons = {};
  function route(a, b) {                                    // back to the last place that both ways share, and on from there
    const p = map.way[a], q = map.way[b]; let n = 0; while (n < p.length && n < q.length && p[n][0] === q[n][0] && p[n][1] === q[n][1]) n++;
    return [...p.slice(Math.max(0, n - 1)).reverse(), ...q.slice(n)];
  }
  // At the end of a way, the others line up behind the first one.
  const before = (p) => { const [a, b] = p.length > 1 ? [p[p.length - 2], p[p.length - 1]] : [[p[0][0] - 1, p[0][1]], p[0]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(a[0] - b[0]) / l, (a[1] - b[1]) / l]; };
  function go(id) {
    const far = trail ? trail.slice(-1)[0] : map.at.start, way = route(now, id); now = id; if (S.still) { settle(); return; }
    const d = trail ? before(trail) : [-1, 0]; trail = [[far[0] + d[0] * GAP * 4, far[1] + d[1] * GAP * 4], ...way]; gone = GAP * 4; total = S.long(trail);
  }
  function settle() { const p = map.way[now], d = before(p), e = p[p.length - 1]; trail = [[e[0] + d[0] * GAP * 4, e[1] + d[1] * GAP * 4], e]; total = gone = GAP * 4; }

  function draw(s, t, dt) {
    if (!map) return; const speed = Math.max(120, (total - GAP * 4) / 2.6); if (gone < total) gone = Math.min(total, gone + dt * speed); const moving = gone < total;
    map.trees.forEach((p, i) => s.tree(p[0], p[1], i)); map.cottages.forEach((c) => s.house('cottage', c[0], c[1], { v: c[2] }));
    Object.keys(map.at).forEach((id, i) => SCENE[id] && SCENE[id](s, map.at[id][0], map.at[id][1] - 11, t + i * 1.7));
    if (now !== 'start' && !moving) { const [x, y] = map.at[now]; s.over((g) => { g.fillStyle = '#fff7d6'; g.strokeStyle = '#2a2a2a'; g.lineWidth = 1; const top = Math.round(y - (now === 'goal' ? 92 : 54) + Math.sin(t * 4) * 1.5); g.beginPath(); g.moveTo(x - 4.5, top - 0.5); g.lineTo(x + 4.5, top - 0.5); g.lineTo(x, top + 6); g.closePath(); g.fill(); g.stroke(); }); }
    GROUP.forEach((p, i) => { const a = S.along(trail, Math.max(0, gone - i * GAP)); s.who(a.x + (moving ? 0 : [4, 5, 6, 7][i]), a.y + 6 + (i % 2) * 2, { v: p.v, pose: moving ? 'walk' : 'stand', f: moving ? Math.floor(t * 9 + i) % 4 : 0, view: moving ? 'side' : 'front', face: a.face, expr: now === 'goal' && !moving ? 'happy' : 'neutral' }, a.y + 60); });
  }

  // ---------- the signs, the texts and the picture itself
  const cv = el('canvas', null, null, box), layer = el('div', 'mp-signs', null, box); cv.setAttribute('aria-hidden', 'true');
  Object.keys(STREETS).forEach((k) => { signs[k] = el('span', 'mp-street ' + k, STREETS[k], layer); });
  places.forEach((p) => { const id = p.id.slice(2), b = el('button', 'mp-stop ' + (p.dataset.street || id), null, layer); b.type = 'button'; el('span', null, p.dataset.sign, b); b.setAttribute('aria-controls', p.id); b.onclick = () => open(id, true); buttons[id] = b; });
  const tools = el('div', 'mp-tools', null, null), stop = el('button', null, null, tools); stop.type = 'button'; box.after(tools);
  const label = () => { stop.textContent = S.still ? 'Play the pictures' : 'Pause the pictures'; }; stop.onclick = () => { S.pause(!S.still); label(); }; label();

  function road(m) {
    return (x, y) => {
      const [gx, gy] = m.at.goal, a = (x - gx) / 46, b = (y - gy + 3) / 15; if (a * a + b * b < 1) return 2;
      return m.road.some(([p, q]) => { const l = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2, u = Math.max(0, Math.min(1, ((x - p[0]) * (q[0] - p[0]) + (y - p[1]) * (q[1] - p[1])) / l)), dx = x - p[0] - u * (q[0] - p[0]), dy = y - p[1] - u * (q[1] - p[1]); return dx * dx + dy * dy < 44; }) ? 1 : 0;
    };
  }
  function build() {
    const css = box.clientWidth, big = css >= 860, W = Math.round(big ? css / 2 : Math.min(css, 520) / 2); if (map && map.W === W) return;
    map = big ? wide(W) : narrow(W); box.classList.toggle('tall', !big); box.style.setProperty('--mw', W * 2 + 'px'); box.style.setProperty('--mh', map.H * 2 + 'px'); settle();
    ids.forEach((id) => { const [x, y] = map.at[id], w = map.cell[places[ids.indexOf(id)].dataset.street || id], top = id === 'goal' ? 86 : id === 'start' ? 36 : 50, b = buttons[id]; b.style.left = (x - w / 2) * 2 + 'px'; b.style.width = w * 2 + 'px'; b.style.top = (y - top) * 2 + 'px'; b.style.paddingTop = (top + 10) * 2 + 'px'; });
    Object.keys(signs).forEach((k) => { signs[k].style.left = map.signs[k][0] * 2 + 'px'; signs[k].style.top = map.signs[k][1] * 2 + 'px'; });
    if (stage) stage.size(W, map.H, road(map), 5); else stage = new S.Stage(cv, { W, H: map.H, road: road(map), seed: 5, draw, at: 2.9 });
  }

  const sheet = () => box.classList.contains('tall'); let from;
  function open(id, walk) {
    if (!buttons[id]) return; places.forEach((p) => { p.hidden = p.id !== 'r-' + id; }); Object.keys(buttons).forEach((k) => { buttons[k].setAttribute('aria-pressed', String(k === id)); }); buttons[id].classList.add('seen'); Object.keys(signs).forEach((k) => signs[k].classList.toggle('on', places[ids.indexOf(id)].dataset.street === k));
    if (id !== now) go(id); else settle(); if (stage && S.still) stage.again(); if (!walk) return;
    history.replaceState(null, '', id === 'start' ? location.pathname + location.search : '#r-' + id);
    if (sheet()) { from = from || document.activeElement; shelf.classList.add('up'); document.documentElement.classList.add('mp-lock'); shelf.scrollTop = 0; shelf.focus({ preventScroll: true }); }
    else { const r = shelf.getBoundingClientRect(); if (r.top > innerHeight * 0.62) scrollBy({ top: r.top - innerHeight * 0.55, behavior: S.calm ? 'auto' : 'smooth' }); }
  }
  function close() { if (!shelf.classList.contains('up')) return; shelf.classList.remove('up'); document.documentElement.classList.remove('mp-lock'); const b = buttons[now]; if (b) { b.scrollIntoView({ block: 'center' }); b.focus({ preventScroll: true }); } from = null; }
  shelf.tabIndex = -1; const x = el('button', 'mp-close', 'Back to the map'); x.type = 'button'; x.onclick = close; shelf.prepend(x);
  places.forEach((p, i) => { const nav = el('p', 'mp-next', null, p), next = places[i + 1], last = places[i - 1]; const add = (q, text) => { const b = el('button', null, text, nav); b.type = 'button'; b.onclick = () => { open(q.id.slice(2), true); if (!sheet()) buttons[q.id.slice(2)].focus({ preventScroll: true }); }; }; if (last && i > 1) add(last, '← ' + last.dataset.sign); if (next) add(next, (i ? '' : 'Start walking: ') + next.dataset.sign + ' →'); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); }); document.addEventListener('click', (e) => { if (shelf.classList.contains('up') && !shelf.contains(e.target) && !box.contains(e.target) && !e.target.closest('.termcard')) close(); });
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#r-"]'); if (!a) return; e.preventDefault(); const id = a.getAttribute('href').slice(3); close(); box.scrollIntoView({ block: 'start', behavior: S.calm ? 'auto' : 'smooth' }); open(id, true); }); shelf.addEventListener('click', (e) => { if (e.target.closest('a[href^="#"]:not([href^="#r-"])')) { shelf.classList.remove('up'); document.documentElement.classList.remove('mp-lock'); } });

  box.classList.add('live'); shelf.classList.add('live'); build(); const asked = location.hash.slice(3); open(ids.includes(asked) && location.hash.startsWith('#r-') ? asked : 'start', false); if (ids.includes(asked) && location.hash.startsWith('#r-')) requestAnimationFrame(() => box.scrollIntoView());
  let wait; addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { build(); if (!sheet()) { shelf.classList.remove('up'); document.documentElement.classList.remove('mp-lock'); } }, 150); });
})();
