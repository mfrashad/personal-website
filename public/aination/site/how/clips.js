/*
 * What the experiments would look like as content: a mock video on a YouTube-like page and the same one as a reel on a phone.
 *   <figure class="cl" data-clips><img ...><figcaption>...</figcaption></figure>
 * It's a mock-up and has to stay one: the film only sets up the question and shows no result, and there are no view, like or follower numbers.
 * The people, the buildings and the walking come from bread.js. The film plays while it's on screen, and a click pauses it.
 * Without JavaScript the still picture stays. For people who asked for less motion it starts paused.
 */
(function () {
  'use strict';
  const here = document.currentScript.src, file = (p) => new URL(p, here).href;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function load(src, there) {
    if (there()) return Promise.resolve();
    let s = [...document.scripts].find((x) => x.src === src);
    if (!s) { s = document.createElement('script'); s.src = src; document.head.append(s); }
    return new Promise((ok, fail) => { s.addEventListener('load', ok); s.addEventListener('error', () => fail(new Error('failed to load ' + src))); });
  }
  async function loadAll() {
    await load(file('../../packs/village/art.js'), () => window.VillageArt);
    await load(file('../../packs/village/folk.js'), () => window.VillageFolk);
    await load(file('bread-math.js'), () => window.BreadMath);
    await load(file('bread.js'), () => window.Bread);
  }

  function el(tag, cls, text, parent) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.append(e); return e; }
  const PATH = {
    play: '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>', pause: '<path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" stroke="none"/>',
    heart: '<path d="M12 20.3 4.2 12.6a5 5 0 0 1 7.1-7.1l.7.7.7-.7a5 5 0 0 1 7.1 7.1z"/>', talk: '<path d="M20.5 12a8.5 8.5 0 1 0-3.6 6.9l3.4 1-1-3.3a8.4 8.4 0 0 0 1.2-4.6z"/>',
    send: '<path d="M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5z"/>', save: '<path d="M6 3.5h12v17l-6-5-6 5z"/>', full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
    find: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5.5 5.5"/>', camera: '<path d="M4 7.5h3.5L9 5h6l1.5 2.5H20V19H4z"/><circle cx="12" cy="13" r="3.6"/>'
  };
  function icon(name, parent, cls) { const s = el('span', 'cl-i' + (cls ? ' ' + cls : ''), null, parent); s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' + PATH[name] + '</svg>'; return s; }
  /* a round profile picture with someone from the village */
  function face(o, bg, parent) {
    const c = window.VillageFolk.char(Object.assign({ look: 'villager', view: 'front', pose: 'stand', expr: 'neutral', tier: 1, f: 0 }, o)), cv = el('canvas', 'cl-face', null, parent), g = cv.getContext('2d');
    cv.width = cv.height = 16; g.fillStyle = bg; g.fillRect(0, 0, 16, 16); g.drawImage(c, Math.round(8 - c.ax), Math.round((o.look === 'ai' ? 28 : 27) - c.ay)); return cv;
  }

  /* The film. m.x is the middle of the picture, m.y the street, and m.wide is false on the phone, where there's less room */
  const GUY = { label: false, pile: false };
  const FILM = [
    { says: 'What if an AI ran your village?', secs: 4.4, set(st, m) {
      st.house('hall', m.x, m.y - 15); st.tree(m.x - 52, m.y - 24, 2); st.tree(m.x + 52, m.y - 22, 5); if (m.wide) { st.tree(m.x - 92, m.y - 34, 1); st.tree(m.x + 90, m.y - 32, 4); }
      st.person('boss', m.x, m.y - 3, { ...GUY, look: 'ai', sash: true });
      const in2 = (id, v, from, to, y) => { st.person(id, m.x + from, m.y + y, { ...GUY, v, side: true, face: from < to ? 'right' : 'left', speed: 34 }); st.go(id, m.x + to, m.y + y); };
      in2('a', 1, -62, -28, 4); in2('b', 2, 66, 28, 6); if (m.wide) { in2('c', 7, -108, -52, 8); in2('d', 8, 112, 54, 4); in2('e', 5, -140, -78, 3); in2('f', 6, 140, 80, 9); }
      st.after(1.5, () => { st.who.a.bub = 'quest'; st.dirty = true; }); st.after(2.5, () => { st.who.b.bub = 'bang'; st.dirty = true; });
    } },
    { says: 'It means well, and its robots do all the work.', secs: 4.6, set(st, m) {
      const f = m.wide ? [-84, -42, 0] : [-46, -4]; f.forEach((x, i) => st.field(m.x + x, m.y - 46, 38, 24, [0, 3, 4][i])); if (m.wide) st.house('factory', m.x + 78, m.y - 18, { v: 1 });
      (m.wide ? [[-70, -24], [-30, -18], [10, -24], [72, -8]] : [[-32, -24], [8, -18]]).forEach(([x, y], i) => { st.person('r' + i, m.x + x - 80, m.y + y + 14, { ...GUY, look: 'robot', speed: 50 }); st.go('r' + i, m.x + x, m.y + y, () => { st.who['r' + i].busy = true; }); });
      st.person('boss', m.x + (m.wide ? 36 : -14), m.y + 6, { ...GUY, look: 'ai', sash: true }); st.after(1.7, () => { st.who.boss.bub = 'heart'; st.dirty = true; });
    } },
    { says: 'So what happens to everyone else?', secs: 5, set(st, m) {
      st.house('cottage', m.x - (m.wide ? 70 : 24), m.y - 28, { v: 2 }); st.tree(m.x + (m.wide ? 84 : 34), m.y - 26, 2); if (m.wide) { st.house('cottage', m.x + 26, m.y - 30, { v: 4 }); st.tree(m.x - 20, m.y - 34, 0); }
      const sit = (id, v, x, y, o) => st.person(id, m.x + x, m.y + y, { ...GUY, v, ...o });
      sit('a', 2, -26, 8, { pose: 'sit', expr: 'sad' }); sit('b', 1, 2, 10, { expr: 'nervous' }); sit('c', 5, 28, 7, { pose: 'sit' }); if (m.wide) { sit('d', 7, -62, 10, { expr: 'nervous' }); sit('e', 8, 62, 9, { expr: 'sad' }); }
      [0, 1, 2].forEach((i) => { st.person('r' + i, m.x - (m.wide ? 128 : 66) - i * 24, m.y - 14, { ...GUY, look: 'robot', speed: 40 }); st.go('r' + i, m.x + 190, m.y - 14); });
      st.after(1.6, () => { st.who.b.bub = 'quest'; st.dirty = true; }); st.after(2.8, () => { st.who.a.bub = 'quest'; st.dirty = true; });
    } }
  ];
  const LONG = FILM.reduce((s, x) => s + x.secs, 0), clock = (t) => '0:' + String(Math.floor(t)).padStart(2, '0');

  /* one screen: a stage for every shot, and only one of them is visible */
  function screen(parent, w, h, m) {
    const B = window.Bread, box = el('div', 'cl-film', null, parent), road = (x, y) => (y > m.y - 8 && y < m.y + 14 ? 1 : 0);
    box.style.aspectRatio = w + ' / ' + h; box.setAttribute('aria-hidden', 'true');
    const shots = FILM.map((_, i) => { const b = el('div', 'cl-shot', null, box), st = new B.Stage(b, { w, h, road, seed: 21 + i * 13 }); st.seen = false; return st; });
    return {
      box, cut(i) { shots.forEach((st, k) => { st.box.classList.toggle('is-on', k === i); st.seen = false; }); const st = shots[i]; st.stop(); st.still = []; st.who = {}; FILM[i].set(st, m); st.tick(0); st.draw(); },
      run(i, on) { shots.forEach((st, k) => { st.seen = on && k === i; }); }
    };
  }

  function desktop(root) {
    const w = el('div', 'cl-yt', null, root), top = el('div', 'cl-yt-top', null, w), logo = el('span', 'cl-yt-logo', null, top); icon('play', el('i', null, null, logo)); el('b', null, 'YouTube', logo);
    const q = el('span', 'cl-yt-find', null, top); el('span', null, 'who owns the robots', q); icon('find', q); face({ v: 2 }, '#cfe0b4', top);
    const vid = el('div', 'cl-vid', null, w), s = screen(vid, 240, 135, { x: 120, y: 90, wide: true }), sub = el('div', 'cl-cc', null, vid), btn = el('button', 'cl-hit', null, vid), big = icon('play', btn, 'cl-big');
    const bar = el('div', 'cl-bar', null, vid), line = el('div', 'cl-line', null, bar), at = el('i', null, null, line), row = el('div', 'cl-ctl', null, bar), pp = el('span', 'cl-pp', null, row), tm = el('span', null, null, row); icon('full', row, 'cl-end');
    const info = el('div', 'cl-yt-info', null, w); el('div', 'cl-yt-title', 'What happens to a village when an AI runs it?', info);
    const ch = el('div', 'cl-yt-ch', null, info); face({ look: 'ai' }, '#d9c9a4', ch); el('b', null, 'AI Nation', ch); el('span', 'cl-sub', 'Subscribe', ch);
    const cs = el('div', 'cl-yt-talk', null, info); [[2, '#cfe0b4', 'Joe', 'Can you do one where the workers own the robots?'], [8, '#e8cfae', 'Omar', 'Let’s not get carried away.']].forEach(([v, bg, n, t]) => { const r = el('div', null, null, cs); face({ v }, bg, r); const x = el('span', null, null, r); el('b', null, n, x); el('span', null, t, x); });
    return { screen: s, btn, says(t) { sub.textContent = t; }, time(t) { at.style.width = 100 * t / LONG + '%'; tm.textContent = clock(t) + ' / ' + clock(LONG); }, state(on) { pp.textContent = ''; icon(on ? 'pause' : 'play', pp); big.hidden = on; } };
  }
  function phone(root) {
    const p = el('div', 'cl-ph', null, root), g = el('div', 'cl-glass', null, p), s = screen(g, 108, 226, { x: 50, y: 146, wide: false }), text = el('div', 'cl-hook', null, g), btn = el('button', 'cl-hit', null, g), big = icon('play', btn, 'cl-big');
    const head = el('div', 'cl-ph-top', null, g); el('b', null, 'Reels', head); icon('camera', head); el('div', 'cl-isle', null, g);
    const rail = el('div', 'cl-rail', null, g), like = el('button', 'cl-like', null, rail); like.type = 'button'; like.setAttribute('aria-label', 'Like the mock reel'); like.setAttribute('aria-pressed', 'false'); icon('heart', like); ['talk', 'send', 'save'].forEach((n) => icon(n, rail));
    like.addEventListener('click', () => { const on = like.getAttribute('aria-pressed') !== 'true'; like.setAttribute('aria-pressed', String(on)); });
    const foot = el('div', 'cl-ph-foot', null, g), who = el('div', 'cl-ph-who', null, foot); face({ look: 'ai' }, '#d9c9a4', who); el('b', null, 'rashadventure', who); el('span', 'cl-follow', 'Follow', who); el('div', 'cl-ph-cap', 'Which rule should I change next?', foot);
    const line = el('div', 'cl-line', null, g), at = el('i', null, null, line);
    return { screen: s, btn, says(t) { text.textContent = ''; el('span', null, t, text); }, time(t) { at.style.width = 100 * t / LONG + '%'; }, state(on) { big.hidden = on; } };
  }

  function start(root) {
    const box = el('div', 'cl-set'); root.prepend(box); const both = [desktop(box), phone(box)];
    let shot = -1, t = 0, on = !calm, seen = false, last = 0;
    const each = (f) => both.forEach(f), go = () => each((b) => { b.screen.run(shot, on && seen); });
    function cut(i) { shot = i; each((b) => { b.screen.cut(i); b.says(FILM[i].says); }); go(); }
    function state() { each((b) => { b.state(on); b.btn.setAttribute('aria-label', on ? 'Pause the mock video' : 'Play the mock video'); }); go(); }
    each((b) => { b.btn.type = 'button'; b.btn.addEventListener('click', () => { on = !on; state(); }); });
    cut(0); state(); each((b) => b.time(0)); root.classList.add('is-on');
    (function loop(now) {
      const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
      if (on && seen) { t += dt; if (t >= LONG) t = 0; let i = 0, sum = FILM[0].secs; while (t >= sum) sum += FILM[++i].secs; if (i !== shot) cut(i); each((b) => b.time(t)); }
      requestAnimationFrame(loop);
    })(0);
    new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; go(); }, { threshold: 0.2 }).observe(box);
  }

  function init() {
    if (!window.IntersectionObserver) return;
    document.querySelectorAll('[data-clips]').forEach((root) => {
      const near = new IntersectionObserver((e) => { if (!e[e.length - 1].isIntersecting) return; near.disconnect(); loadAll().then(() => start(root)).catch(() => {}); }, { rootMargin: '900px' });
      near.observe(root);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
