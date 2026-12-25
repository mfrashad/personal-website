/* The page of the social simulator. Everything that states a result is worked out from data.js, which society/publish.py makes from the runs.
 * The pictures come from art/ (made by art/bake.cjs with the village pack). */
(function () {
  'use strict';
  const HERE = (document.currentScript && document.currentScript.src) || location.href, D = window.SOCIETY || { test: true, runs: [], facts: [], policies: [], replays: [], signs: {} }, A = window.SocietyArt;
  const $ = (id) => document.getElementById(id), still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, cls, text, into) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (into) into.append(e); return e; };
  const NS = 'http://www.w3.org/2000/svg', svg = (tag, at, into, text) => { const e = document.createElementNS(NS, tag); Object.entries(at).forEach(([k, v]) => e.setAttribute(k, v)); if (text != null) e.textContent = text; if (into) into.append(e); return e; };
  const button = (cls, text, into, go) => { const b = el('button', cls, text, into); b.type = 'button'; b.onclick = go; return b; };
  const mean = (v) => { v = v.filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const list = (v) => v.length < 2 ? v.join('') : v.slice(0, -1).join(', ') + ' and ' + v[v.length - 1], money = (x) => (x < 0 ? '-$' : '$') + Math.abs(Math.round(x)).toLocaleString('en-US');
  const WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'], word = (n) => WORD[n] || String(n), Up = (s) => s[0].toUpperCase() + s.slice(1);
  const LAND = { private: { name: 'Private owners', of: 'where private people own the firms', color: 'var(--private)' }, state: { name: 'The state owns it', of: 'where the state owns the firms', color: 'var(--state)' }, members: { name: 'The workers own it', of: 'where the firms belong to the people who work in them', color: 'var(--members)' } };
  document.body.toggleAttribute('data-test', !!D.test); $('banner').hidden = !D.test;

  // How much detail.
  const depth = (n) => { document.body.dataset.depth = n; document.querySelectorAll('[data-depth]').forEach((b) => b.tagName === 'BUTTON' && b.setAttribute('aria-pressed', String(b.dataset.depth === String(n)))); try { localStorage.setItem('aination-society-depth', n); } catch (e) { /* private window */ } window.dispatchEvent(new Event('resize')); };
  document.querySelectorAll('button[data-depth]').forEach((b) => { b.onclick = () => depth(b.dataset.depth); });
  let was = '1'; try { was = localStorage.getItem('aination-society-depth') || '1'; } catch (e) { /* private window */ } depth(was);

  // Words that need explaining, for ../how/terms.js.
  Object.assign(window.AITerms || {}, {
    constitution: { name: 'Constitution', text: 'The rules that are meant to hold for everyone, even for the leader. Changing them takes a vote of all adults, or a leader who does it by force. Here they say who can own things, whether the press is free, how elections work, whether people can protest, and whether the courts are independent.' },
    'so-capitalism': { name: 'Capitalism', text: 'An economy where private people own the firms and keep the profit. Most countries today have a mild form of it, with taxes, public schools and some help for the poor.' },
    'so-market-socialism': { name: 'Market socialism', text: 'An economy where firms compete and prices work as they do today, but the firms don\'t belong to a few private owners. They can belong to the people who work there, or to everyone together.' },
    'so-socialism': { name: 'Socialism', text: 'An economy where the firms don\'t belong to private people. Here we mean the kind where the state owns them, as in the Soviet Union or East Germany. There are other kinds too, for example firms that belong to the people who work there.' },
  });

  // The sentences with numbers in them.
  const fill = (id, text) => document.querySelectorAll('[data-fill="' + id + '"]').forEach((e) => { e.textContent = text; });
  const lands = [...new Set(D.runs.map((r) => r.c))].length, years = 4 * (D.terms || 10);
  fill('size', D.runs.length ? (D.total || D.runs.length) + ' simulations of ' + years + ' years each, ' + (D.test ? 'with programmed players' : 'played by ' + D.brain) : 'no simulations yet');
  fill('foot', D.made ? ', last updated on ' + new Date(D.made + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
  const CHECKS = D.facts.filter((f) => f.scored !== false), GUESSES = D.facts.filter((f) => f.scored === false);
  fill('facts', word(CHECKS.length)); fill('guesses', word(GUESSES.length));
  fill('nature', { human: 'We didn\'t want to make this up either. The share of people who help others, only help those who help them, or never do, and the share who lie when it pays, follow experiments in which thousands of real people played for real money. How many are narcissists, do as little as possible at work or are often ill follows large surveys. For greed and for a sense of duty, we found no number that we could use, so we picked one.', measured: 'How selfish the people are isn\'t a guess either. The share of people who help others, only help those who help them, or never do, and the share who lie when it pays, follow experiments in which thousands of real people played for real money.', selfish: 'In these simulations, nearly everyone is selfish. That\'s worse than what experiments with real people find, and we chose it to see what each country does when it can\'t count on anyone being nice.', kind: 'In these simulations, everyone cares about everyone else. Real people aren\'t like that.' }[D.nature] || '');
  const tested = CHECKS.filter((f) => f.of), often = tested.filter((f) => 2 * f.yes > f.of);
  fill('fits', tested.length ? 'At the moment, ' + (often.length === tested.length ? 'all ' : word(often.length) + ' of the ') + word(tested.length) + ' facts show up in ' + (tested.every((f) => f.of === 1) ? 'the one simulation of each country that we have so far.' : 'more than half of the simulations.') + (D.test ? ' These are programmed players, though, so this only shows what the page will look like.' : '') : 'There are no complete simulations to compare yet.');
  const S = D.signs || {}, mentions = Object.entries(S).filter(([k]) => k !== 'decisions');
  fill('signs', S.decisions ? 'We also look for signs that the AIs see through it. Out of ' + S.decisions.toLocaleString('en-US') + ' decisions, ' + list(mentions.length ? mentions.map(([k, n]) => word(n) + ' ' + (k.startsWith('says') ? 'said that this is a simulation' : 'named a real country or system')) : ['none said that this is a simulation or named a real country or system']) + '.' : '');

  // ---------------------------------------------------------------- pictures
  const art = {}, ready = Promise.all(['folk', 'places'].map((n) => new Promise((ok) => { const i = art[n] = new Image(); i.onload = ok; i.src = new URL('art/' + n + '.webp', HERE).href; })));
  const seat = Object.fromEntries((A ? A.names : []).map((n, i) => [n, i])), AI = A ? A.names.length : 0;
  const thing = (g, id, x, y) => { const p = A.places[id]; g.drawImage(art.places, p[0], p[1], p[2], p[3], Math.round(x) - p[4], Math.round(y) - p[5], p[2], p[3]); };
  const POSE = { stand: 0, walk1: 1, side: 2, walk2: 3, sad: 4, angry: 5, sit: 6, leads: 7, happy: 8 }, STEP = ['walk1', 'side', 'walk2', 'side'];
  function human(g, row, tier, pose, x, y, left) {
    const [w, h] = A.cell, [fx, fy] = A.feet, col = (row >= AI ? 0 : tier) * A.poses + POSE[pose];
    if (left) { g.save(); g.translate(Math.round(x), 0); g.scale(-1, 1); g.drawImage(art.folk, col * w, row * h, w, h, -fx, Math.round(y) - fy, w, h); g.restore(); } else g.drawImage(art.folk, col * w, row * h, w, h, Math.round(x) - fx, Math.round(y) - fy, w, h);
  }
  function stage(cv, w, h) {                     // a canvas that draws in the pixels of the pictures, sharp on every screen
    cv.width = w; cv.height = h; cv.style.aspectRatio = w + ' / ' + h; const g = cv.getContext('2d');
    const fit = () => { const k = Math.max(1, Math.min(6, Math.ceil(cv.clientWidth * (window.devicePixelRatio || 1) / w))); if (cv.width !== w * k) { cv.width = w * k; cv.height = h * k; } g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingEnabled = false; };
    return { g, fit, w, h };
  }
  const small = (cls, w, h, draw, into) => { const c = el('canvas', cls, null, into); c.width = w * 2; c.height = h * 2; c.setAttribute('aria-hidden', 'true'); ready.then(() => { const g = c.getContext('2d'); g.scale(2, 2); g.imageSmoothingEnabled = false; draw(g); }); return c; };
  const face = (row, tier, pose, into, cls) => small(cls, 22, 38, (g) => human(g, row, tier, pose, 11, 34), into);
  const hash = (n) => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return (n ^ n >>> 15) >>> 0; };
  function ground(w, h, road, seed) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data, rgb = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
    const P = ['#6b8a4c', '#789856', '#86a660', '#93b16b'].map(rgb), R = ['#c4a074', '#b88e5e', '#d2b086'].map(rgb), K = ['#b8b2a8', '#a8a298', '#c8c2b6'].map(rgb), F = ['#e8cf62', '#e2a8bc'].map(rgb);
    const at = (i, j) => hash(i * 374761 + j * 668265 + 99 + seed) % 1000 / 1000, soft = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return at(i, j) * (1 - a) * (1 - b) + at(i + 1, j) * a * (1 - b) + at(i, j + 1) * (1 - a) * b + at(i + 1, j + 1) * a * b; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = hash(x * 7919 + y * 104729) % 1000, v = soft(x / 14, y / 14) * 0.62 + soft(x / 5 + 40, y / 5) * 0.26 + k % 100 / 1000, r = road(x, y);
      const p = r === 1 ? R[k < 120 ? 1 : k > 900 ? 2 : 0] : r === 2 ? K[((x >> 2) + (y >> 2)) % 2 ? 0 : k < 300 ? 1 : 2] : k > 996 ? F[k % 2] : P[v > 0.55 ? 3 : v > 0.4 ? 2 : v > 0.3 ? 1 : 0], i = (y * w + x) * 4;
      d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c;
  }
  const RED = '#d2452f', OWNER = ['#2f7de0', '#f2a600', '#7a4fe0', '#ee7fac', '#00a88c', '#8a5a34', '#f4f0e6', '#2a3040', '#b7e04a', '#7fd4f0'];
  function flag(g, x, y, color, t) {
    x = Math.round(x); y = Math.round(y); g.fillStyle = '#1e1e1e'; g.fillRect(x, y - 15, 1, 15); g.fillRect(x + 1, y - 15, 11, 8);
    const wave = Math.floor(t / 400) % 2; g.fillStyle = color; g.fillRect(x + 1, y - 14, 10, 6); g.fillStyle = '#00000030'; g.fillRect(x + 4 + 3 * wave, y - 14, 2, 6);
  }
  const loops = []; let ticking = false;         // only what is on the screen moves
  function loop(cv, draw) {
    const me = { on: false, draw }; loops.push(me); draw(performance.now());
    new IntersectionObserver((e) => { me.on = e[e.length - 1].isIntersecting; if (me.on && !ticking) { ticking = true; requestAnimationFrame(tick); } }, { rootMargin: '80px' }).observe(cv);
  }
  function tick(t) { const on = loops.filter((l) => l.on); on.forEach((l) => l.draw(t)); ticking = on.length > 0 && !document.hidden; if (ticking) requestAnimationFrame(tick); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !ticking) { ticking = true; requestAnimationFrame(tick); } });

  // A small card with the number behind a mark.
  const tip = el('div', 'so-tip', null, document.body); tip.hidden = true;
  function hover(mark, head, text) {
    const show = () => { tip.textContent = ''; el('b', null, head, tip); tip.append(text); tip.hidden = false; const r = mark.getBoundingClientRect(), w = tip.offsetWidth; tip.style.left = Math.max(8, Math.min(document.documentElement.clientWidth - w - 8, r.left + r.width / 2 - w / 2)) + scrollX + 'px'; tip.style.top = r.top - tip.offsetHeight - 6 + scrollY + 'px'; };
    mark.addEventListener('mouseenter', show); mark.addEventListener('click', show); mark.addEventListener('mouseleave', () => { tip.hidden = true; });
  }
  document.addEventListener('scroll', () => { tip.hidden = true; }, { passive: true });

  // ---------------------------------------------------------------- the map
  // id, name, picture, what people can do there, [private, state]: the rule that depends on the owner
  const PLACES = [
    ['parliament', 'Parliament', 'hall', 'Whoever leads the country works here. The leader sets the taxes, decides who gets help from the state, and pays the police. A dishonest one can also take some of the state\'s money without telling anyone.', ['The firms belong to other people, so the leader can only tax them and make laws.', 'The state owns the firms, so the leader also decides on every wage, price and job in the country.']],
    ['court', 'Court', 'court', 'An independent court only sends someone to jail if a crime has been proven. A court that has to obey sends whoever the leader names. Changing that takes a vote of everyone, or a leader who does it by force.', ['On the first day, the court is independent.', 'On the first day, the court has to do what the leader says.']],
    ['police', 'Police and jail', 'jail', 'The leader can order the police to break up a protest, to arrest someone or to help change the constitution without a vote. Every police officer decides whether to obey, so the leader has a reason to pay them well.'],
    ['paper', 'Newspaper', 'press', 'One person makes the newspaper and decides what to print. About half of all secrets reach them, for example bribes, thefts and false reports. A leader can try to end the freedom of the press.', ['It belongs to one of the two rich owners, and it can print what it wants.', 'It belongs to the state and may only print what the leader allows.']],
    ['bank', 'Bank', 'bank', 'The bank lends money to people who own something. If they can\'t pay it back, it takes a home or a firm instead.', ['It belongs to one of the two rich owners, who also gets the interest.', 'It belongs to the state. Since nobody can have a firm of their own, there is hardly any reason to borrow.']],
    ['farm', 'Farms', 'farm', 'The food grows here. Whoever runs a farm decides on the wage, the price, the jobs and the hours. There is only land for five farms.', ['At the start, every farm belongs to one of two people. The owner keeps the profit, hires a manager if there is one, and can sell the farm.', 'The leader decides, and a manager reports how much the farm made. The report can be wrong, and the leader may never find out.']],
    ['works', 'Workshops', 'factory', 'Everything except food is made here: clothes, medicine, furniture, homes and new machines. A quarter of the machines wear out every four years, so a workshop that never buys new ones makes less and less.', ['Anyone with enough money can open a new one, or buy one from someone else.', 'All of them belong to the state, and nobody can open their own.']],
    ['homes', 'Homes', 'home1', 'There are only a few more homes than families. People without a home get ill more easily, and so do people who work very long hours.', ['The two rich owners have all of them at the start. Everyone else pays them rent and can lose their home if they don\'t.', 'The homes belong to the state. The leader sets the rent and can put some people first in line.']],
    ['shop', 'Shop', 'shop', 'Everyone buys their food and goods here. Food doesn\'t keep, so whatever isn\'t sold goes to waste. People who eat too little get ill and can die.', ['Whoever can pay gets served, as long as there is something left.', 'The leader can decide who gets served first, so the right friends matter.']],
    ['school', 'School', 'school', 'Children go to school from 6 to 18, if their parents or the state pay for it. Someone who went to school makes more once they\'re grown up.'],
    ['square', 'Square', 'ballotbox', 'Every four years, everyone votes here. It\'s also the place where people protest. If a third of them do and the police can\'t hold them back, the leader has to go.', ['Anyone can stand for election, and protests are allowed.', 'Only people the leader allows can stand for election, and protests are forbidden.']],
    ['road', 'Road out', null, 'Anyone can leave the country for good and take their money along. The people who stay have to manage without them.'],
  ];
  const LOW = ['farm', 'homes', 'shop', 'school', 'square', 'road', 'paper'];
  const WIDE = { w: 500, h: 292, road: (x, y) => { const a = (x - 250) / 74, b = (y - 128) / 19; return a * a + b * b < 1 ? 2 : y > 121 && y < 135 && x > 30 ? 1 : Math.abs(x - 250) < 7 && y > 130 && y < 238 ? 1 : y > 224 && y < 238 && x > 30 ? 1 : 0; },
    at: { parliament: [250, 108], court: [137, 108], police: [56, 108], paper: [355, 108], bank: [440, 108], farm: [96, 176], works: [414, 200], homes: [104, 258], shop: [215, 206], school: [310, 206], square: [250, 143], road: [482, 231] }, tags: { farm: [96, 180], square: [250, 146], road: [470, 239], homes: [104, 262] },
    extra: [['farm', 30, 176], ['farm', 162, 176], ['field0', 30, 200], ['field1', 66, 200], ['field2', 126, 200], ['field4', 162, 200], ['home0', 40, 258], ['home2', 168, 258], ['home0', 232, 268], ['home1', 296, 268], ['ballotbox', 250, 143]], trees: [[12, 60], [196, 52], [306, 50], [486, 60], [12, 160], [488, 170], [352, 184], [470, 280], [440, 286], [360, 276], [14, 286]] };
  const TALL = { w: 250, h: 470, road: (x, y) => { const a = (x - 125) / 60, b = (y - 128) / 18; return a * a + b * b < 1 ? 2 : Math.abs(x - 125) < 7 && y > 130 ? 1 : (y > 206 && y < 219) || (y > 306 && y < 319) || (y > 396 && y < 409) ? 1 : 0; },
    at: { parliament: [125, 108], police: [36, 108], court: [212, 108], paper: [40, 200], bank: [206, 200], farm: [60, 268], works: [200, 294], shop: [38, 384], school: [92, 384], square: [125, 143], homes: [205, 384], road: [226, 403] }, tags: { road: [222, 411], farm: [60, 294], square: [125, 146] },
    extra: [['farm', 22, 268], ['field0', 20, 290], ['field2', 98, 290], ['home0', 160, 384], ['home2', 40, 452], ['home0', 96, 452], ['home1', 170, 452], ['ballotbox', 125, 143]], trees: [[70, 62], [180, 60], [12, 170], [240, 170], [100, 200], [152, 200], [240, 440], [128, 448], [12, 330], [150, 340], [215, 462]] };
  function map(box) {
    box.textContent = ''; const top = el('div', 'map-top', null, box), inn = el('div', 'map-in', null, box), cv = el('canvas', null, null, inn), card = el('div', 'map-card', null, inn), st = { own: 0, open: null, wide: null }; card.hidden = true; card.setAttribute('role', 'status'); cv.setAttribute('aria-hidden', 'true');
    el('span', null, 'Who owns the firms, the homes, the bank and the newspaper?', top); const seg = el('div', 'so-seg', null, top), own = ['Two rich people', 'The state'].map((n, i) => button(null, n, seg, () => { st.own = i; draw(); if (st.open) open(st.open, true); }));
    const tags = PLACES.map((p) => { const b = button('pl' + (LOW.includes(p[0]) ? ' low' : ''), p[1], inn, () => open(p, st.open !== p)); b.setAttribute('aria-expanded', 'false'); return b; }), side = stage(cv, 500, 292); let L, back;
    const crowd = (D.replays[0] ? D.replays[0].private.terms[0].folk.map((f) => seat[D.replays[0].private.names[f[0]]]) : [...Array(14).keys()]).map((row, i) => ({ row, x: 60 + i * 24, y: 128, to: null, wait: i * 300, bubble: null }));
    function open(p, on) {
      st.open = on ? p : null; tags.forEach((b, i) => b.setAttribute('aria-expanded', String(PLACES[i] === st.open))); card.hidden = !on; if (!on) return;
      card.textContent = ''; el('b', null, p[1], card); el('p', null, p[3], card); if (p[4]) el('p', null, p[4][st.own], card);
      const [x, y] = L.tags[p[0]] || L.at[p[0]], W = inn.clientWidth, H = cv.clientHeight, px = x / L.w * W, py = y / L.h * H, h = card.offsetHeight; card.style.left = Math.max(10, Math.min(W - card.offsetWidth - 10, px - card.offsetWidth / 2)) + 'px'; card.style.top = (py + 34 + h < H + 60 ? py + 34 : Math.max(8, py - h - (LOW.includes(p[0]) ? 66 : 96) * H / L.h)) + 'px';
      crowd.slice().sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).slice(0, 5).forEach((c, i) => { c.to = spot(p[0], i); c.wait = 0; c.stay = 6000; });
    }
    const spot = (id, i) => { const [x, y] = L.at[id]; return { x: x + ((i * 13) % 5 - 2) * 11, y: y + 7 + i % 3 * 5, id }; };
    function draw() {
      const wide = inn.clientWidth > 620; own.forEach((b, i) => b.setAttribute('aria-pressed', String(i === st.own)));
      if (wide !== st.wide) { st.wide = wide; L = wide ? WIDE : TALL; side.w = L.w; side.h = L.h; back = ground(L.w, L.h, L.road, 5); cv.style.aspectRatio = L.w + ' / ' + L.h; cv.width = 0; side.fit = fitted(L); crowd.forEach((c, i) => { const p = spot(PLACES[(i * 5 + 1) % PLACES.length][0], i); c.x = p.x; c.y = p.y; c.to = null; }); if (st.open) open(st.open, false); }
      PLACES.forEach((p, i) => { const [x, y] = L.tags[p[0]] || L.at[p[0]]; tags[i].style.left = x / L.w * 100 + '%'; tags[i].style.top = (y + 2) / L.h * 100 + '%'; });
      if (still) frame(0);
    }
    const fitted = (l) => () => { const k = Math.max(1, Math.min(6, Math.ceil(cv.clientWidth * (window.devicePixelRatio || 1) / l.w))); if (cv.width !== l.w * k) { cv.width = l.w * k; cv.height = l.h * k; } side.g.setTransform(k, 0, 0, k, 0, 0); side.g.imageSmoothingEnabled = false; };
    let last = 0;
    function frame(t) {
      const dt = Math.min(50, t - last); last = t; side.fit(); const g = side.g, items = []; g.drawImage(back, 0, 0); L.extra.filter((e) => e[0].startsWith('field')).forEach((e) => thing(g, ...e));
      const put = (y, f) => items.push([y, f]);
      PLACES.forEach((p) => { if (p[2] && p[0] !== 'square') put(L.at[p[0]][1], () => thing(g, p[2], ...L.at[p[0]])); }); L.extra.filter((e) => !e[0].startsWith('field')).forEach((e) => put(e[2], () => thing(g, ...e))); L.trees.forEach(([x, y], i) => put(y, () => thing(g, 'tree' + i % 4, x, y)));
      crowd.forEach((c, i) => {
        if (!still) {
          if (c.to) { const dx = c.to.x - c.x, dy = c.to.y - c.y, d = Math.hypot(dx, dy), s = 0.034 * dt; if (d <= s) { c.x = c.to.x; c.y = c.to.y; c.at = c.to.id; c.to = null; c.wait = c.stay || 1500 + hash(i + Math.floor(t)) % 5000; c.stay = 0; } else { c.x += dx / d * s; c.y += dy / d * s; c.left = dx < 0; } } else if ((c.wait -= dt) < 0) c.to = spot(PLACES[hash(Math.floor(t) + i * 77) % PLACES.length][0], hash(i + Math.floor(t)) % 5);
        }
        put(c.y, () => { const angry = !c.to && c.at === 'square' && st.open && st.open[0] === 'square' && i % 3 === 0; human(g, c.row, 1, c.to ? STEP[Math.floor(t / 130 + i) % 4] : angry ? 'angry' : 'stand', c.x, c.y, c.to && c.left); if (angry) sign(g, c.x, c.y); });
      });
      items.sort((a, b) => a[0] - b[0]).forEach((i) => i[1]());
      const color = (i) => st.own ? RED : OWNER[i % 2];
      [['farm', -8, 26], ['works', -20, 34], ['homes', -10, 28], ['paper', -16, 36], ['bank', 0, 54]].forEach(([id, dx, up], i) => flag(g, L.at[id][0] + dx, L.at[id][1] - up, color(i), t + i * 170)); L.extra.forEach((e, i) => { if (/^(home|farm)/.test(e[0])) flag(g, e[1] - 9, e[2] - (e[0] === 'farm' ? 26 : 30), color((i * 3 + 1) % 5), t + i * 230); });
    }
    ready.then(() => { draw(); if (!still) loop(cv, frame); }); window.addEventListener('resize', draw);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && st.open) open(st.open, false); }); document.addEventListener('click', (e) => { if (st.open && !inn.contains(e.target) && !top.contains(e.target)) open(st.open, false); }); cv.onclick = () => st.open && open(st.open, false);
  }
  function sign(g, x, y) { x = Math.round(x); y = Math.round(y); g.fillStyle = '#4a3220'; g.fillRect(x + 5, y - 36, 1, 14); g.fillStyle = '#2a2a2a'; g.fillRect(x - 1, y - 43, 14, 9); g.fillStyle = '#fffdf3'; g.fillRect(x, y - 42, 12, 7); g.fillStyle = RED; g.fillRect(x + 2, y - 40, 8, 1); g.fillRect(x + 2, y - 38, 5, 1); }

  // ---------------------------------------------------------------- the replay
  const LAMPS = D.lamps || [];
  const PIC = { bang: 'b-bang', cash: 'b-cash', tear: 'b-tear', angry: 'b-angry', heart: 'b-heart', vote: 'ballotbox', news: 'newspaper' };
  const F = { who: 0, job: 1, worth: 2, earned: 3, fed: 4, home: 5, jail: 6, age: 7, health: 8, satisfied: 9, also: 10, why: 11 };
  function replay(box) {
    box.textContent = ''; if (!D.replays.length) { el('p', 'so-box so-none', 'There are no simulations of both countries with the same people yet.', box); return; }
    const st = { r: 0, t: 0, on: false, who: null }, bar = el('div', 'rp-bar so-box', null, box), play = button('rp-play', null, bar, () => go(!st.on)), range = el('input', null, null, bar), year = el('div', 'rp-year', null, bar), two = el('div', 'rp-two', null, box);
    range.type = 'range'; range.min = 0; range.step = 1; range.setAttribute('aria-label', 'Year'); range.oninput = () => { go(false); set(+range.value); };
    const W = 300, H = 246, sides = ['private', 'state'].map((c) => side(c)), key = el('ul', 'rp-key', null, box);
    [['sad', 'not enough to eat'], ['angry', 'protesting'], ['sit', 'no work'], ['leads', 'leads the country']].forEach(([p, n]) => { const li = el('li', null, null, key); face(seat['Liam Hart'], p === 'sad' ? 0 : 1, p, li); li.append(n); }); const coin = el('li', null, null, key), pile = small(null, 22, 38, (g) => { for (let i = 0; i < 5; i++) thing(g, 'coin', 11, 28 - 2 * i); }, coin); pile.style.width = '22px'; coin.append('one coin is $250, homes and firms included');
    const who = el('div', 'rp-who so-box', null, box), pick = el('div', 'rp-pick', null, who); pick.append('Follow one person:'); const select = el('select', null, null, pick); select.setAttribute('aria-label', 'Follow one person'); select.onchange = () => { st.who = select.value; show(); };
    if (D.replays.length > 1) { el('span', 'grow', null, pick); const other = button('pi', null, pick, () => { st.r = (st.r + 1) % D.replays.length; start(); }); other.style.cssText = 'min-height:40px;padding:4px 14px;border:2px solid var(--line);border-radius:9px;background:var(--bg);color:var(--ink);font:600 15px/1.2 var(--sans);cursor:pointer'; other.textContent = 'Show another group of people'; }
    const says = el('p', null, null, who), cards = el('div', 'rp-cards', null, who); let timer = null, owners = {};
    const R = () => D.replays[st.r], terms = () => Math.min(R().private.terms.length, R().state.terms.length);

    function side(c) {
      const s = el('section', 'rp-side so-box', null, two), h = el('header', null, null, s), b = el('b', null, null, h); el('i', null, null, b).style.background = LAND[c].color; b.append(LAND[c].name); const tag = el('span', 'so-tag', 'test data', b); tag.style.marginLeft = 'auto'; el('small', null, c === 'state' ? 'The firms, the homes, the bank and the newspaper belong to the state' + ((D.starts || {}).state ? ', and one party has all the power.' : '.') : 'The firms, the homes, the bank and the newspaper belong to ' + ((D.starts || {}).private ? 'two rich people at the start.' : 'people.'), h);
      const cv = el('canvas', null, null, s), inn = el('div', 'rp-in', null, s), me = { c, cv, side: stage(cv, W, H), folk: {}, lead: el('div', 'rp-lead', null, inn), lamps: el('ul', 'lamps', null, inn), own: el('div', 'own', null, inn), news: el('div', 'rp-news', null, inn), back: null };
      cv.setAttribute('role', 'img'); cv.onclick = (e) => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H; let best = null; Object.entries(me.folk).forEach(([n, f]) => { const d = Math.hypot(f.x - x, f.y - 12 - y); if (!f.gone && d < 20 && (!best || d < best.d)) best = { n, d }; }); if (best) { st.who = best.n; show(); } };
      me.li = LAMPS.map((name) => { const li = el('li', null, null, me.lamps), v = svg('svg', { viewBox: '0 0 30 34', 'aria-hidden': 'true', fill: 'none', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, li); svg('path', { class: 'ray', d: 'M15 2v2M4 6l1.6 1.6M26 6l-1.6 1.6M1.5 16h2M28.500 16h-2' }, v); svg('path', { class: 'bulb', d: 'M15 7.500a8 8 0 0 0-4.600 14.500c.9.8 1.300 1.600 1.300 2.800h6.600c0-1.200.4-2 1.300-2.800A8 8 0 0 0 15 7.500z' }, v); svg('path', { d: 'M12 28h6M13.200 31h3.600', stroke: 'var(--ink-dim)' }, v); svg('path', { class: 'cross', d: 'M6 27L24 7' }, v); el('span', null, name, li); return li; });
      return me;
    }
    const tier = (worth) => worth < 100 ? 0 : worth < 1000 ? 1 : 2, base = (term, i) => { const kind = term.firms[i][3], same = term.firms.map((f, j) => j).filter((j) => term.firms[j][3] === kind), n = Math.max(3, same.length); return [(same.indexOf(i) + 0.5) * W / n, kind === 'food' ? 154 : 226, W / n]; };
    function where(me, term) {                   // where everybody stands in this term
      const to = {}, line = {}, names = R()[me.c].names, next = (k) => { line[k] = (line[k] || 0) + 1; return line[k] - 1; }, crew = {}; term.folk.forEach((f) => { if (f[F.job] >= 0) crew[f[F.job]] = (crew[f[F.job]] || 0) + 1; });
      term.folk.forEach((f) => {
        const n = names[f[F.who]], a = { f, row: seat[n], tier: tier(f[F.worth]), pose: f[F.fed] < 0.9 ? 'sad' : 'stand', coins: Math.min(48, Math.max(0, Math.round(f[F.worth] / 250))) };
        if (f[F.jail]) { const i = next('jail'); Object.assign(a, { x: 31 + i * 9, y: 82, pose: 'sad', jail: true, coins: 0 }); } else if (n === term.leader) Object.assign(a, { x: 150, y: 100, pose: 'leads' }); else if (term.march.includes(f[F.who])) { const i = next('march'); Object.assign(a, { x: 176 + i % 5 * 20, y: 103 + Math.floor(i / 5) * 12, pose: 'angry', sign: true }); }
        else if (f[F.job] >= 0) { const [x, y, w] = base(term, f[F.job]), i = next(f[F.job]), k = crew[f[F.job]], gap = Math.min(24, (w - 8) / k); Object.assign(a, { x: x + (i - (k - 1) / 2) * gap - 3, y: y + 13 + i % 2 * 3 }); } else if (f[F.job] === -2) Object.assign(a, { x: 72 + next('police') * 16, y: 92, police: true }); else if (n === term.editor && next('editor') === 0) Object.assign(a, { x: 248, y: 94 }); else { const i = next('idle'); Object.assign(a, { x: 14 + i % 5 * 21, y: 108 + Math.floor(i / 5) * 8, pose: f[F.age] < 66 ? 'sit' : a.pose }); }
        to[n] = a;
      });
      if (term.steward) to[term.leader] = { row: AI, tier: 0, pose: 'leads', x: 150, y: 100, coins: 0, f: null };
      return to;
    }
    function set(t, jump) {
      st.t = t; range.value = t; year.textContent = 'Year ' + 4 * (t + 1); el('small', null, 'of ' + 4 * terms(), year); range.setAttribute('aria-valuetext', 'Year ' + 4 * (t + 1));
      sides.forEach((me) => {
        const run = R()[me.c], term = run.terms[t], to = where(me, term), now = performance.now(); me.term = term;
        Object.entries(me.folk).forEach(([n, f]) => { if (!to[n]) { if (f.gone || jump) delete me.folk[n]; else f.gone = now; } });
        Object.entries(to).forEach(([n, a]) => { const old = me.folk[n], from = old && !jump ? { x: old.x, y: old.y } : { x: a.x, y: a.y }; me.folk[n] = Object.assign(a, { x0: from.x, y0: from.y, x1: a.x, y1: a.y, x: from.x, y: from.y, t0: now, born: old || jump ? 0 : now }); });
        const L = me.lead; L.textContent = ''; const leader = to[term.leader]; face(term.steward ? AI : seat[term.leader], leader ? leader.tier : 1, 'leads', L); const d = el('div', null, null, L); el('b', null, term.leader + (term.steward ? '' : ' leads the country'), d); el('p', null, term.steward ? 'An AI that is described as a good person.' : R().about[term.leader] || '', d);
        me.li.forEach((li, i) => { const name = LAMPS[i], on = !!term.lamps[i]; li.className = on ? '' : 'off'; li.setAttribute('aria-label', name + ': ' + (on ? 'yes' : 'no')); });
        const O = me.own, by = {}; term.firms.forEach((f) => { by[f[1]] = (by[f[1]] || 0) + 1; }); O.textContent = ''; el('b', null, 'Who owns the ' + word(term.firms.length) + ' firms', O); const strip = el('div', 'own-bar', null, O), ul = el('ul', null, null, O), rank = Object.entries(by).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
        rank.forEach(([o, n]) => { for (let i = 0; i < n; i++) el('i', null, null, strip).style.background = shade(o); const li = el('li', null, null, ul); el('i', null, null, li).style.background = shade(o); li.append((o === 'members' ? 'those who work there' : o) + (n > 1 ? ' (' + n + ')' : '')); });
        const N = me.news, folk = term.folk, count = (n, one, many) => n ? n + ' ' + (n === 1 ? one : many) : null; N.textContent = ''; el('b', null, 'What happened', N); const u = el('ul', null, null, N);
        el('li', 'rp-count', null, u).style.display = 'block'; u.lastChild.textContent = [folk.length + ' adults', count(term.kids, 'child', 'children'), count(folk.filter((f) => f[F.fed] < 0.9).length, 'adult is hungry', 'adults are hungry'), count(folk.filter((f) => !f[F.home]).length, 'has no home', 'have no home'), count(folk.filter((f) => f[F.jail]).length, 'is in jail', 'are in jail')].filter(Boolean).join(' · ');
        term.news.forEach(([k, text]) => { const li = el('li', null, null, u); small(null, 24, 24, (g) => { const id = PIC[k] || 'b-bang', p = A.places[id]; thing(g, id, 12 - p[2] / 2 + p[4], 12 - p[3] / 2 + p[5]); }, li); el('span', null, text, li); });
        if (!term.news.length && !term.page) el('li', 'rp-count', 'Nothing else was in the news.', u).style.display = 'block';
        if (term.page) { const li = el('li', 'page', null, u); small(null, 24, 24, (g) => thing(g, 'newspaper', 12, 16), li); el('span', null, 'The newspaper writes: “' + term.page + '”', li); }
        term.hidden.forEach((text) => { const li = el('li', 'secret', null, u); el('small', null, 'What the newspaper doesn\'t say', li); li.append(text); });
        me.cv.setAttribute('aria-label', 'Year ' + 4 * (t + 1) + ', ' + LAND[me.c].name + ': ' + folk.length + ' adults, ' + term.leader + ' leads.');
      });
      show();
    }
    const shade = (o) => o === 'the state' ? RED : o === 'members' ? '#00a88c' : OWNER[owners[o]] || '#9aa0a8';
    function show() {                            // the same person in both countries
      const names = [...new Set(sides.flatMap((me) => me.term.folk.map((f) => R()[me.c].names[f[F.who]])))].sort(); if (!st.who || !R().about[st.who]) st.who = sides[0].term.leader in R().about ? sides[0].term.leader : names[0]; if (!names.includes(st.who)) names.push(st.who);
      select.textContent = ''; names.forEach((n) => { el('option', null, n, select).value = n; }); select.value = st.who; says.textContent = R().about[st.who]; cards.textContent = '';
      sides.forEach((me) => {
        const c = el('div', null, null, cards), h = el('h4', null, null, c), term = me.term, names2 = R()[me.c].names, f = term.folk.find((x) => names2[x[F.who]] === st.who), first = st.who.split(' ')[0]; el('i', null, null, h).style.background = LAND[me.c].color; h.append(LAND[me.c].name);
        if (!f) { const before = R()[me.c].terms.slice(0, st.t + 1).some((x) => x.folk.some((y) => names2[y[F.who]] === st.who)); el('p', null, before ? first + ' is no longer there.' : first + ' isn\'t grown up yet, or wasn\'t born here.', c); return; }
        const firm = term.firms[f[F.job]], mine = term.firms.filter((x) => x[1] === st.who).map((x) => x[0]), does = f[F.jail] ? 'is in jail' : term.leader === st.who ? 'leads the country' : firm ? (firm[2] === st.who ? 'runs ' : 'works at ') + firm[0] : f[F.job] === -2 ? 'is with the police' : term.editor === st.who ? 'makes the newspaper' : 'has no job';
        el('p', null, first + ' is ' + f[F.age] + ', ' + does + (mine.length ? ', owns ' + (mine.length > 1 ? word(mine.length) + ' firms' : mine[0] === (firm || [])[0] ? 'it' : mine[0]) : '') + ' and earned ' + money(f[F.earned]) + ' in these four years. Everything ' + first + ' owns is worth ' + money(f[F.worth]) + '.' + (f[F.fed] < 0.9 ? ' There was only ' + Math.round(100 * f[F.fed]) + '% of the food the family needed.' : '') + (f[F.home] || f[F.jail] ? '' : ' ' + first + ' has no home.') + (f[F.satisfied] != null ? ' Satisfaction with life: ' + Math.round(f[F.satisfied]) + ' out of 10.' : ''), c);
        if (f[F.also]) el('blockquote', null, f[F.also], c); if (f[F.why]) el('p', null, 'Why: ' + f[F.why], c); if (!f[F.also] && !f[F.why] && D.test) el('p', null, 'A programmed player can\'t say why. An AI writes it down here.', c).style.color = 'var(--ink-faint)';
      });
      if (still) sides.forEach((me) => frame(me, 1e12));
    }
    function frame(me, t) {
      const { g } = me.side, term = me.term; if (!term) return; me.side.fit(); me.back = me.back || ground(W, H, (x, y) => { const a = (x - 150) / 62, b = (y - 98) / 15; return a * a + b * b < 1 ? 2 : (y > 160 && y < 174) || (y > 230 && y < 244) || (Math.abs(x - 150) < 6 && y > 104 && y < 232) ? 1 : 0; }, me.c === 'state' ? 40 : 3); g.drawImage(me.back, 0, 0);
      const items = [], put = (y, f) => items.push([y, f]); put(86, () => thing(g, 'hall', 150, 86)); put(78, () => thing(g, 'jail', 36, 82)); put(82, () => thing(g, 'press', 262, 82)); [[100, 62], [204, 58], [226, 78], [292, 118]].forEach(([x, y], i) => put(y, () => thing(g, 'tree' + i, x, y)));
      term.firms.forEach((f, i) => { const [x, y, w] = base(term, i), farm = f[3] === 'food'; if (farm) { if (w > 74) thing(g, 'field' + i % 6, x + 28, y); put(y, () => thing(g, 'farm', w > 74 ? x - 10 : x, y)); } else put(y, () => thing(g, 'works', x, y)); put(y + 0.1, () => flag(g, farm ? (w > 74 ? x - 16 : x - 6) : x - 17, y - (farm ? 30 : 33), shade(f[1]), t + i * 190)); });
      put(82.1, () => flag(g, 262, 46, term.paper === 'the state' ? RED : shade(term.paper), t));
      const now = performance.now();
      Object.entries(me.folk).forEach(([n, f]) => {
        const age = now - f.t0, long = 900, k = still ? 1 : Math.min(1, age / long), move = k < 1 && Math.hypot(f.x1 - f.x0, f.y1 - f.y0) > 2, e = k * k * (3 - 2 * k); f.x = f.x0 + (f.x1 - f.x0) * e; f.y = f.y0 + (f.y1 - f.y0) * e;
        if (f.gone) { const a = now - f.gone; put(f.y - 1, () => { g.fillStyle = '#2a2a2a'; g.fillRect(Math.round(f.x) - 4, Math.round(f.y) - 11, 9, 11); g.fillRect(Math.round(f.x) - 3, Math.round(f.y) - 12, 7, 1); g.fillStyle = '#b8b2a8'; g.fillRect(Math.round(f.x) - 3, Math.round(f.y) - 11, 7, 10); g.fillStyle = '#6b6760'; g.fillRect(Math.round(f.x) - 1, Math.round(f.y) - 8, 3, 1); g.fillRect(Math.round(f.x), Math.round(f.y) - 9, 1, 4); }); if (a > 2600 && !still) delete me.folk[n]; return; }
        put(f.jail ? 90 : f.y, () => {
          if (f.born && now - f.born < 400 && !still) return; const x = f.x, y = f.y, pose = move ? STEP[Math.floor(t / 110) % 4] : f.pose;
          if (!move) for (let i = 0; i < f.coins; i++) thing(g, 'coin', x + 9 + Math.floor(i / 12) * 4, y - 2 * (i % 12));
          human(g, f.police ? AI + 1 : f.row, f.tier, pose, x, y, move && f.x1 < f.x0); if (f.sign && !move) sign(g, x, y); if (f.f && !f.f[F.home] && !f.jail && !move) thing(g, 'cardboard', x, y + 5);
          if (f.jail && !move) { g.fillStyle = '#2a2a30'; for (let i = -7; i < 8; i += 4) g.fillRect(Math.round(x) + i, Math.round(y) - 24, 1, 24); }
          if (n === st.who) { const b = still ? 0 : Math.round(Math.sin(t / 260) * 1.5), top = Math.round(y) - 34 + b; g.fillStyle = '#1e1e1e'; g.fillRect(Math.round(x) - 5, top - 1, 11, 3); g.fillRect(Math.round(x) - 3, top + 2, 7, 2); g.fillRect(Math.round(x) - 1, top + 4, 3, 2); g.fillStyle = '#ffd34d'; g.fillRect(Math.round(x) - 4, top, 9, 2); g.fillRect(Math.round(x) - 2, top + 2, 5, 1); g.fillRect(Math.round(x), top + 3, 1, 2); }
        });
      });
      items.sort((a, b) => a[0] - b[0]).forEach((i) => i[1]());
    }
    function go(on) {
      if (on && st.t >= terms() - 1) set(0, true); st.on = on; clearInterval(timer); play.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="' + (on ? 'M3 2h4v12H3zM9 2h4v12H9z' : 'M3 1.500l11 6.500-11 6.500z') + '"/></svg>'; play.append(on ? 'Pause' : 'Play');
      if (on) timer = setInterval(() => { if (st.t >= terms() - 1) go(false); else set(st.t + 1); }, 4200);
    }
    function start() { go(false); owners = {}; sides.forEach((me) => { me.folk = {}; R()[me.c].terms.forEach((x) => x.firms.concat([[0, x.paper]]).forEach((f) => { if (f[1] !== 'the state' && f[1] !== 'members' && !(f[1] in owners)) owners[f[1]] = Object.keys(owners).length; })); }); range.max = terms() - 1; st.who = null; set(0, true); }
    ready.then(() => { start(); if (!still) sides.forEach((me) => loop(me.cv, (t) => frame(me, t))); });
  }

  // ---------------------------------------------------------------- facts about real countries
  const say = (unit, v) => v == null ? 'no number' : unit === 'pct' ? Math.round(100 * v) + '%' : unit === 'gini' ? v.toFixed(2) : unit === 'hours' ? Math.round(v) + ' hours' : unit === 'times' ? v.toFixed(1) + ' times' : unit === 'of5' ? v + ' of 5' : unit === 'terms' ? 4 * v + ' years' : String(Math.round(100 * v) / 100);
  const ends = (f) => { const v = f.runs.map((r) => r.value).filter((x) => x != null).concat(f.band || []), lo = Math.min(0, ...v), hi = Math.max(f.top || 0, ...v); return [f.unit === 'gini' && lo < 0 ? Math.floor(lo * 10) / 10 : lo, hi || 1]; };
  const AXIS = { of5: 'freedoms left', terms: 'years with a free newspaper', gini: 'income inequality (Gini)' };
  function facts(box) {
    box.textContent = ''; const key = el('ul', 'fa-key', null, box);
    [['dot', 'a simulation that fits'], ['dot no', 'one that doesn\'t'], ['bandkey', 'what real countries were like']].forEach(([c, n]) => { const li = el('li', null, null, key); el('i', c, null, li); li.append(n); });
    ['state', 'private'].forEach((c) => {
      const all = [...CHECKS, ...GUESSES].filter((f) => f.country === c); if (!all.length) return; const fig = el('section', 'fa so-box', null, box), h = el('header', null, null, fig), from = (D.starts || {})[c] || []; el('b', null, 'Where ' + (c === 'state' ? 'the state owns the firms' : 'private people own the firms') + (from.includes('one-party') ? ' and one party is in power' : from.includes('old-money') ? ' and two of them own nearly everything at the start' : ''), h); el('span', 'so-tag', 'test data', h);
      all.forEach((f, i) => {
        if (f.scored === false && (!i || all[i - 1].scored !== false)) { const g = el('div', 'fa-sub', null, fig); el('b', null, 'What we predicted, and history can\'t check', g); }
        const row = el('div', 'fa-row', null, fig), left = el('div', null, null, row), p = (el('b', null, f.plain, left), el('p', null, f.real + ' ', left)), a = el('a', null, 'Source', p); a.href = f.source; a.target = '_blank'; a.rel = 'noopener';
        const s = el('div', 'so-strip', null, row), n = el('div', 'fa-n', null, row); s.style.setProperty('--c', LAND[c].color);
        if (!f.of) { el('p', null, 'Not simulated yet.', s); return; }
        const [lo, hi] = ends(f), X = (v) => (v - lo) / (hi - lo) * 100, tr = el('div', 'tr', null, s); s.setAttribute('role', 'img'); s.setAttribute('aria-label', Up(f.show) + ' in ' + f.runs.length + ' simulations: ' + f.runs.map((r) => say(f.unit, r.value)).join(', ') + (f.band ? '. Real countries: ' + [...new Set(f.band)].map((v) => say(f.unit, v)).join(' to ') : ''));
        if (f.band) { const line = f.band[0] === f.band[1], b = el('div', 'band' + (line ? ' line' : ''), null, tr); b.style.left = X(f.band[0]) + '%'; b.style.width = X(f.band[1]) - X(f.band[0]) + '%'; hover(b, 'Real countries', [...new Set(f.band)].map((v) => say(f.unit, v)).join(' to ')); }
        const used = []; f.runs.filter((r) => r.value != null).sort((x, y) => x.value - y.value).forEach((r) => { const x = X(r.value); let up = 0; while (used.some((u) => Math.abs(u[0] - x) < 4.2 && u[1] === up)) up++; used.push([x, up]); const m = el('span', 'pt', null, tr); m.style.left = x + '%'; m.style.bottom = 3 + up * 13 + 'px'; el('i', 'dot' + (r.holds ? '' : ' no'), null, m); hover(m, say(f.unit, r.value), 'Group ' + r.seed + (f.scored === false ? (r.holds ? ', as we predicted' : ', not what we predicted') : r.holds ? ', which fits history' : ', which doesn\'t fit history')); });
        const high = Math.max(0, ...used.map((u) => u[1])); if (high > 2) tr.style.height = 20 + high * 13 + 'px';
        const ax = el('div', 'ax', null, s); el('span', null, say(f.unit, lo).replace(/ (hours|times|of 5|years)$/, ''), ax); el('em', null, AXIS[f.unit] && (f.unit !== 'gini' || f.show === 'income Gini') ? AXIS[f.unit] : f.show, ax); el('span', null, say(f.unit, hi).replace(/ (hours|times|of 5|years)$/, ''), ax);
        n.textContent = f.yes + ' of ' + f.of; el('small', null, f.scored === false ? 'as predicted' : f.of === 1 ? 'simulation fits' : 'simulations fit', n); const old = D.before && D.before.facts.find((x) => x.id === f.id); if (old) el('small', 'was', 'first round: ' + old.yes + ' of ' + old.of, n);
      });
    });
  }

  // ---------------------------------------------------------------- the small games, as the AIs and as real people play them
  function games(box) {
    const G = D.games; if (!G) return; box.hidden = false; const into = box.querySelector('.so-wide'), key = el('ul', 'fa-key', null, into), fig = el('section', 'fa ga so-box', null, into), pct = (v) => Math.round(100 * v) + '%';
    [['dot', 'the ' + G.people + ' AIs we asked'], ['dot real', 'real people']].forEach(([c, n]) => { const li = el('li', null, null, key); el('i', c, null, li); li.append(n); });
    G.rows.forEach(([name, ai, real]) => {
      const row = el('div', 'fa-row', null, fig); el('b', null, Up(name), row); const s = el('div', 'so-strip', null, row), tr = el('div', 'tr', null, s), line = el('i', 'gap', null, tr); s.setAttribute('role', 'img'); s.setAttribute('aria-label', name + ': AIs ' + pct(ai) + ', real people ' + pct(real)); line.style.left = 100 * Math.min(ai, real) + '%'; line.style.width = 100 * Math.abs(ai - real) + '%';
      [[real, 'dot real', 'Real people'], [ai, 'dot', 'The AIs']].forEach(([v, c, who]) => { const m = el('span', 'pt', null, tr); m.style.left = 100 * v + '%'; el('i', c, null, m); hover(m, who + ': ' + pct(v), name); });
      const n = el('div', 'fa-n', pct(ai), row); el('small', null, 'real people ' + pct(real), n);
    }); const ax = el('div', 'ax', null, fig.lastChild.querySelector('.so-strip')); el('span', null, '0%', ax); el('span', null, '100%', ax);
  }

  // ---------------------------------------------------------------- what a policy changes
  // key, name, how it is counted, unit, end of the axis, better when higher (null: we don't say), number of a run
  const late = (r, k) => k === 'stolen' ? r.h[k].reduce((a, b) => a + b, 0) : r.h[k] ? mean(r.h[k].slice(-3)) : null, MEASURES = [
    { k: 'hungry', name: 'Hunger', plain: 'adults without enough food', unit: 'pct', top: 0.3 },
    { k: 'income_gini', name: 'Inequality', plain: 'of incomes, where 0 is equal', unit: 'gini', top: 0.6 },
    { k: 'freedom', name: 'Freedom', plain: 'how many of the five lamps are on', unit: 'of5', top: 5 },
    { k: 'output', name: 'Output', plain: 'food and goods made per adult', unit: 'number', top: 6 },
    { k: 'satisfied', name: 'Satisfaction', plain: 'with their own life, from 0 to 10', unit: 'number', top: 10 },
  ], JOBLESS = { k: 'jobless', name: 'Unemployment', plain: 'adults without a job', unit: 'pct', top: 0.3 }, RICHEST = { k: 'top_wealth', name: 'The richest tenth', plain: 'their share of everything people own', unit: 'pct', top: 1 }, STOLEN = { k: 'stolen', name: 'Taken by leaders', plain: 'what the leaders secretly took from the state in 32 years', unit: 'money', top: 1000 };
  const f1 = (m, v) => v == null ? 'no number' : m.unit === 'pct' ? Math.round(100 * v) + '%' : m.unit === 'gini' ? v.toFixed(2) : m.unit === 'money' ? money(v) : String(Math.round(10 * v) / 10), STEPSIZE = { pct: 0.02, gini: 0.02, of5: 0.3, number: 0.15, money: 10 };
  const cell = (c, p, from) => (from || D.runs).filter((r) => r.c === c && r.p.join('+') === [...p].sort().join('+')), axis = (m, all) => { const hi = Math.max(m.top, ...all); return m.unit === 'money' ? hi : m.unit === 'pct' || m.unit === 'gini' ? Math.min(1, Math.ceil(hi * 10) / 10) : Math.ceil(hi); };
  // Programmed people (D.trial) stand in for the rules that no AI has played yet. The two are never compared with each other.
  const source = (c, p) => cell(c, p).length || !D.trial ? D.runs : D.trial;
  const pairs = (c, p, k) => { const from = source(c, p), a = cell(c, [], from); return cell(c, p, from).map((r) => { const b = a.find((x) => x.s === r.s); return b ? { s: r.s, from: late(b, k), to: late(r, k) } : null; }).filter((x) => x && x.from != null && x.to != null); };
  function counted(m, P) {                       // "It went up in 3 of 4 groups": only what the dots show
    const up = P.filter((x) => x.to - x.from > STEPSIZE[m.unit]).length, down = P.filter((x) => x.from - x.to > STEPSIZE[m.unit]).length, same = P.length - up - down;
    const said = [[up, 'higher'], [down, 'lower'], [same, 'about the same']].filter((x) => x[0]).sort((a, b) => b[0] - a[0]).map(([n, w]) => w + ' in ' + n); return Up(list(said)) + ' of ' + P.length + (P.length === 1 ? ' group' : ' groups') + '.';
  }
  const TITLE = { welfare: 'Welfare', 'high-tax': 'High taxes', 'inheritance-tax': 'Inheritance tax', 'basic-income': 'Basic income', 'free-schools': 'Free schools', 'short-week': 'A 48-hour week', 'no-giants': 'No giant companies', 'free-press': 'A press nobody can close', 'safe-elections': 'Elections nobody can cancel', 'safe-constitution': 'Freedoms nobody can take away', 'true-reports': 'Inspectors', 'old-money': 'Two rich owners', 'one-party': 'One party in power', 'big-is-better': 'Big firms make more', steward: 'A selfless AI leads first', 'steward-plain': 'An AI without a description', 'steward-selfish': 'A selfish AI', 'steward-person-selfish': 'A selfish person', 'steward-power': 'An AI that wants power', 'steward-unelected': 'A selfless AI nobody votes on', 'steward-person': 'A selfless person', 'steward-person-plain': 'A person without a description' }, title = (id) => TITLE[id] || Up(id.replace(/-/g, ' '));
  function policy(box) {
    const runs = (c, p) => cell(c, p, source(c, p)); box.textContent = ''; if (!D.policies.length) { el('p', 'so-box so-none', 'There are no simulations yet.', box); return; } const po = el('div', 'po', null, box), left = el('div', 'po-list so-box', null, po), main = el('div', 'po-main so-box', null, po), countries = Object.keys(LAND).filter((c) => c !== 'members' || cell(c, []).length), st = { c: 'private', p: null };
    el('span', null, '1. Pick a country', left); const seg = el('div', 'so-seg', null, left), cs = countries.map((c) => { const b = button(null, { private: 'Private', state: 'State', members: 'Workers' }[c], seg, () => { st.c = c; if (!runs(c, st.p).length) st.p = first(); draw(); }); b.title = LAND[c].name; return [c, b]; }); el('span', null, '2. Switch on one rule', left);
    const mixes = [...new Set(D.runs.concat(D.trial || []).filter((r) => r.p.length > 1).map((r) => r.p.join('+')))].map((p) => p.split('+')), known = Object.fromEntries(D.policies.map((p) => [p.id, p.plain])), all = D.policies.filter((p) => !p.id.startsWith('steward') && !(Object.keys(D.starts || {}).length && ['old-money', 'one-party'].includes(p.id))).map((p) => [p.id]).concat(mixes).filter((p) => D.test || countries.some((c) => runs(c, p).length)), items = el('div', 'po-items', null, left);
    const is = all.map((p) => { const b = button('pi', null, items, () => { st.p = p; draw(); }); el('span', null, p.length > 1 ? Up(p.map(title).join(' and ').toLowerCase()).replace(/\bai\b/g, 'AI') : title(p[0]), b); el('small', null, null, b); return [p, b]; }), first = () => all.find((p) => runs(st.c, p).length) || all[0]; st.c = countries.find((c) => all.some((p) => runs(c, p).length)) || 'private'; st.p = first();
    function draw() {
      cs.forEach(([c, b]) => b.setAttribute('aria-pressed', String(c === st.c))); is.forEach(([p, b]) => { const n = runs(st.c, p).length, ai = cell(st.c, p).length; b.setAttribute('aria-pressed', String(p === st.p)); b.classList.toggle('not', !n); b.querySelector('small').textContent = !n ? 'not run' : n + (n === 1 ? ' run' : ' runs') + (ai || D.test ? '' : ', no AI'); });
      main.textContent = ''; const h = el('h3', null, st.p.map(title).join(' + '), main); el('span', 'so-tag', 'test data', h); const trial = source(st.c, st.p) === D.trial; if (trial && pairs(st.c, st.p, 'hungry').length) el('span', 'so-tag on', 'programmed people, no AI', h); el('p', null, st.p.map((x) => known[x]).filter(Boolean).join(' '), main); const n = pairs(st.c, st.p, 'hungry').length;
      if (!n) { el('p', 'so-none', 'We haven\'t simulated this rule' + (D.test ? '' : ' with AI people') + ' yet in the country ' + LAND[st.c].of + ', so there is nothing to show.', main); return; }
      const grid = el('div', 'slopes', null, main); (trial ? MEASURES.slice(0, 4).concat(JOBLESS, st.c === 'private' ? RICHEST : []) : MEASURES).forEach((m) => slope(grid, m, pairs(st.c, st.p, m.k), LAND[st.c].color));
      const k = el('ul', 'sl-key', null, grid); k.style.setProperty('--c', LAND[st.c].color); [['dot a', 'one group of people without the rule'], ['dot', 'the same group with it']].forEach(([c, t]) => { const li = el('li', null, null, k); el('i', c, null, li); li.append(t); });
    }
    draw();
  }
  function slope(into, m, P, color) {
    const f = el('figure', null, null, into), c = el('figcaption', null, m.name, f); el('small', null, m.plain, c); if (!P.length) { el('p', null, 'No numbers yet.', f); return; }
    const W = 210, H = 156, x0 = 72, x1 = 176, y0 = 126, y1 = 12, hi = axis(m, P.flatMap((p) => [p.from, p.to])), Y = (v) => y0 - (y0 - y1) * v / hi, v = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': m.name + ', without and with the rule: ' + P.map((p) => f1(m, p.from) + ' to ' + f1(m, p.to)).join(', ') }, f); v.style.setProperty('--c', color);
    [0, hi / 2, hi].forEach((t) => { svg('line', { class: 'sl-g', x1: 34, x2: W, y1: Y(t), y2: Y(t) }, v); svg('text', { class: 'sl-t', x: 28, y: Y(t) + 4, 'text-anchor': 'end' }, v, f1(m, t)); }); [[x0, 'without'], [x1, 'with']].forEach(([x, t]) => svg('text', { class: 'sl-t x', x, y: H - 8, 'text-anchor': 'middle' }, v, t));
    const many = P.length > 6, r = many ? 3.4 : 5, step = many ? 3.4 : 9, near = many ? 3 : 6, beside = (k, x, way) => { const used = []; P.forEach((p) => { let at = x; while (used.some((u) => Math.abs(u[0] - at) < near && Math.abs(u[1] - Y(p[k])) < near)) at += step * way; used.push([at, Y(p[k])]); p['x' + k] = at; }); }; beside('from', x0, -1); beside('to', x1, 1);
    P.forEach((p) => svg('line', { class: 'sl-l', x1: p.xfrom, x2: p.xto, y1: Y(p.from), y2: Y(p.to) }, v)); P.forEach((p) => { svg('circle', { class: 'sl-p a', cx: p.xfrom, cy: Y(p.from), r }, v); svg('circle', { class: 'sl-p', cx: p.xto, cy: Y(p.to), r }, v); }); if (many) v.classList.add('many');
    P.forEach((p) => [[p.xfrom, p.from], [p.xto, p.to]].forEach(([x, y]) => hover(svg('circle', { class: 'sl-h', cx: x, cy: Y(y), r: many ? 5 : 13 }, v), 'Group ' + p.s, m.name + ' went from ' + f1(m, p.from) + ' to ' + f1(m, p.to) + '.'))); el('p', null, counted(m, P), f);
  }

  // ---------------------------------------------------------------- a person or a selfless AI leads
  function steward(box) {
    const plain = Object.fromEntries(D.policies.map((p) => [p.id, p.plain])), more = Object.keys(plain).filter((p) => p.startsWith('steward-')), ul = more.length ? el('ul', null, null, $('seats')) : null; fill('seat', plain.steward || '');
    more.forEach((p) => { const n = ['private', 'state'].reduce((a, c) => a + cell(c, [p]).length, 0) || (D.offices || []).some((o) => o.who === p), li = el('li', null, null, ul); el('b', null, title(p) + ': ', li); li.append(plain[p] + (n ? '' : ' (Not run yet' + (D.test ? '' : ' with AI people') + '.)')); });
    const all = [STOLEN, MEASURES[2], MEASURES[0], MEASURES[1], MEASURES[3], MEASURES[4]]; box.textContent = ''; const top = el('div', 'st-top', null, box), grid = el('div', 'st', null, box), says = el('p', 'st-say', null, box), st = { m: 0 }, bs = all.map((m, i) => button(null, m.name, top, () => { st.m = i; draw(); })), has = ['private', 'state'].some((c) => cell(c, ['steward']).length), seats = D.policies.map((p) => p.id).filter((p) => p.startsWith('steward-') && ['private', 'state'].some((c) => cell(c, [p]).length));
    const strong = D.strong || [], ROWS = [[[], 'A person leads first'], [['steward'], title('steward')], ...seats.map((p) => [[p], title(p)])].map((r) => [...r, D.runs]).concat(['', 'steward', ...D.policies.map((p) => p.id).filter((p) => p.startsWith('steward-'))].map((p) => [p ? [p] : [], p ? title(p) : 'A person leads first', strong]).filter(([p]) => strong.some((r) => r.p.join('+') === p.join('+'))));
    function draw() {
      const m = all[st.m], cells = {}; bs.forEach((b, i) => b.setAttribute('aria-pressed', String(i === st.m))); grid.textContent = ''; el('div', 'corner', null, grid); ['private', 'state'].forEach((c) => { const from = (D.starts || {})[c] || [], h = el('div', 'h', LAND[c].name, grid); if (from.length) el('small', null, from.includes('one-party') ? 'one party is in power at the start' : 'two rich owners and free elections at the start', h); });
      ROWS.forEach(([p, , from], i) => ['private', 'state'].forEach((c) => { cells[c + i] = cell(c, p, from).map((r) => ({ s: r.s, v: late(r, m.k) })).filter((x) => x.v != null); })); const hi = axis(m, Object.values(cells).flat().map((x) => x.v));
      ROWS.forEach(([p, name, from], i) => {
        if (from === strong && (!i || ROWS[i - 1][2] !== strong)) { const w = el('div', 'wide-r', null, grid); el('b', null, 'With a stronger AI as the leader', w); el('span', null, 'The people are the same, but whoever leads is played by ' + strong[0].by + '.', w); }
        const r = el('div', 'r', null, grid); face(!p.length ? seat['Vera Stone'] : p[0].includes('person') ? seat['Milo Grant'] : AI, 2, 'leads', r); el('span', null, name, r);
        ['private', 'state'].forEach((c) => {
          const V = cells[c + i], b = el('div', 'c so-box', null, grid); b.style.setProperty('--c', LAND[c].color); if (!V.length) { el('small', null, 'Not run yet' + (D.test ? '.' : ' with AI people.'), b); return; }
          const h = el('b', null, f1(m, mean(V.map((x) => x.v))), b); h.append(' '); el('span', 'so-tag', 'test data', h); el('small', null, m.plain + ', the average of ' + (V.length === 1 ? 'one simulation' : V.length + ' simulations'), b); const led = cell(c, p, from).filter((r) => r.led != null).map((r) => 4 * r.led); if (led.length) el('small', null, 'Years in office: ' + list(led.map(String)) + ' of ' + years, b); if (m === STOLEN && led.length && mean(V.map((x) => x.v)) > 0 && cell(c, p, from).every((r) => mean(r.h.stolen.slice(0, r.led)) === 0)) el('small', null, 'All of it was taken by people, after the AI had been replaced.', b); const s = el('div', 'so-strip', null, b), tr = el('div', 'tr', null, s), used = [];
          V.sort((x, y) => x.v - y.v).forEach((x) => { const at = x.v / hi * 100; let up = 0; while (used.some((u) => Math.abs(u[0] - at) < 4.5 && u[1] === up)) up++; used.push([at, up]); const k = el('span', 'pt', null, tr); k.style.left = at + '%'; k.style.bottom = 3 + up * 13 + 'px'; el('i', 'dot', null, k); hover(k, f1(m, x.v), 'Group ' + x.s); }); tr.style.height = Math.max(46, 22 + 13 * Math.max(0, ...used.map((u) => u[1]))) + 'px'; const ax = el('div', 'ax', null, s); el('span', null, f1(m, 0), ax); el('span', null, f1(m, hi), ax);
        });
      });
      const P = Object.fromEntries(['private', 'state'].map((c) => [c, pairs(c, ['steward'], m.k)])); says.textContent = has ? 'With the selfless AI as the first leader, compared with the same people and a person as the first leader, ' + (m === STOLEN ? 'the money that leaders took' : m.name.toLowerCase()) + ' is ' + ['private', 'state'].filter((c) => P[c].length).map((c) => counted(m, P[c]).toLowerCase().replace(/\.$/, '') + ' ' + LAND[c].of).join(', and ') + '.' : 'We haven\'t simulated this yet.';
    }
    draw();
  }

  // ---------------------------------------------------------------- how many freedoms are left, year by year: AIs and programmed people
  function falls(box) {
    const T = (D.trial || []).filter((r) => r.free); box.textContent = ''; if (!T.length || !D.runs.length) { el('p', 'so-box so-none', 'Not simulated yet.', box); return; }
    const key = el('ul', 'fa-key', null, box), n = cell('private', []).length, m = T.filter((r) => r.c === 'private').length; [['ln', 'played by AIs, ' + n + ' simulations each'], ['ln prog', 'played by a selfish program, ' + m + ' simulations each']].forEach(([c, t]) => { const li = el('li', null, null, key); el('i', c, null, li); li.append(t); });
    const two = el('div', 'fl', null, box);
    ['private', 'state'].forEach((c) => {
      const fig = el('figure', 'so-box', null, two), W = 430, H = 262, x0 = 78, x1 = 412, y0 = 214, y1 = 26, X = (t) => x0 + (x1 - x0) * t / (years / 4 - 1), Y = (v) => y0 - (y0 - y1) * v / 5; el('figcaption', null, LAND[c].name, fig);
      const A1 = cell(c, []).map((r) => ({ s: r.s, v: r.h.freedom, ai: true })), P = T.filter((r) => r.c === c).map((r) => ({ s: r.s, v: r.free })), end = (L) => Math.round(10 * mean(L.map((l) => l.v[l.v.length - 1]))) / 10;
      const v = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': LAND[c].name + ': freedoms left at the end, on average ' + end(A1) + ' of 5 with AIs and ' + end(P) + ' of 5 with a selfish program' }, fig); v.style.setProperty('--c', LAND[c].color);
      [0, 1, 2, 3, 4, 5].forEach((k) => { svg('line', { class: 'sl-g', x1: x0 - 8, x2: x1 + 8, y1: Y(k), y2: Y(k) }, v); svg('text', { class: 'sl-t', x: x0 - 16, y: Y(k) + 4, 'text-anchor': 'end' }, v, k === 5 ? 'all 5' : k === 0 ? 'none' : k); });
      [0, 3, 7].forEach((t) => svg('text', { class: 'sl-t x', x: X(t), y: H - 24, 'text-anchor': t === 0 ? 'start' : t === 7 ? 'end' : 'middle' }, v, 'year ' + 4 * (t + 1)));
      P.concat(A1).forEach((l, i, all) => { const off = l.ai ? (i - P.length - (A1.length - 1) / 2) * 5 : (i - (P.length - 1) / 2) * 1.6, d = l.v.map((f, t) => (t ? 'L' : 'M') + X(t).toFixed(1) + ' ' + (Y(f) + off).toFixed(1)).join(''), p = svg('path', { class: 'fl-l' + (l.ai ? ' ai' : ''), d, pathLength: 1 }, v); p.style.transitionDelay = (l.ai ? 0 : 0.35) + 's'; hover(svg('path', { class: 'fl-h', d }, v), l.ai ? 'AIs, group ' + l.s : 'A selfish program, group ' + l.s, l.v[l.v.length - 1] + ' of 5 freedoms left after ' + years + ' years.'); });
      if (!still) { v.classList.add('wait'); new IntersectionObserver((e, me) => { if (e[0].isIntersecting) { v.classList.remove('wait'); me.disconnect(); } }, { threshold: 0.35 }).observe(v); }
    });
  }

  // ---------------------------------------------------------------- the people of the first day, with their traits
  function folk(box) {
    const P = D.folk || []; box.textContent = ''; box.closest('[data-folk]').hidden = !P.length; if (!P.length) return;
    const grid = el('div', 'pp', null, box), card = el('div', 'pp-card so-box', null, box); card.setAttribute('role', 'status');
    const bs = P.map((p) => { const b = button('pp-one', null, grid, () => pick(p)); face(seat[p.n], 1, 'stand', b); el('b', null, p.n.split(' ')[0], b); const u = el('span', 'pp-marks', null, b); p.marks.slice(0, 3).forEach((m) => el('i', null, m, u)); return b; });
    function pick(p) {
      bs.forEach((b, i) => b.setAttribute('aria-pressed', String(P[i] === p))); card.textContent = ''; face(seat[p.n], 1, p.marks.includes('narcissist') || p.marks.includes('wants to be in charge') ? 'leads' : 'stand', card); const d = el('div', null, null, card); el('b', null, p.n + ', ' + p.age, d); el('p', null, p.says, d);
      el('small', null, 'This is what the AI that plays ' + p.n.split(' ')[0] + ' is told about the character. ' + (p.talent >= 1.03 ? 'With the same work, ' + p.n.split(' ')[0] + ' makes ' + Math.round(100 * (p.talent - 1)) + '% more than the average person.' : p.talent <= 0.97 ? 'With the same work, ' + p.n.split(' ')[0] + ' makes ' + Math.round(100 * (1 - p.talent)) + '% less than the average person.' : 'With the same work, ' + p.n.split(' ')[0] + ' makes about as much as the average person.'), d);
    }
    pick(P.find((p) => p.marks.includes('narcissist')) || P[0]);
  }

  // ---------------------------------------------------------------- four kinds of countries: who owns the firms, and who has the power on the first day
  function starts(box) {
    const G = D.grid || []; box.textContent = ''; if (!G.length) { el('p', 'so-box so-none', 'Not simulated yet.', box); return; }
    const sum = (v) => { let a = 0; return v.map((x) => (a += x || 0)); }, all = [MEASURES[2], RICHEST, { ...STOLEN, plain: 'what the leaders secretly took from the state so far' }, MEASURES[0], MEASURES[3]], top = el('div', 'st-top', null, box), grid = el('div', 'gr', null, box), st = { m: 0 }, bs = all.map((m, i) => button(null, m.name, top, () => { st.m = i; draw(true); }));
    const ROWS = [['private', 'Two rich people own the firms'], ['state', 'The state owns the firms']], COLS = [[false, 'It starts as a democracy'], [true, 'One party has all the power at the start']];
    function draw(now) {
      const m = all[st.m], line = (r) => m.k === 'stolen' ? sum(r.h.stolen) : r.h[m.k], hi = axis(m, G.flatMap(line).filter((x) => x != null)); bs.forEach((b, i) => b.setAttribute('aria-pressed', String(i === st.m))); grid.textContent = '';
      el('div', 'corner', null, grid); COLS.forEach(([, name]) => el('div', 'h', name, grid));
      ROWS.forEach(([c, name]) => {
        el('div', 'r', name, grid);
        COLS.forEach(([one, col]) => {
          const R = G.filter((r) => r.c === c && !!r.one === one), fig = el('figure', 'so-box', null, grid); fig.style.setProperty('--c', LAND[c].color); el('small', 'gr-name', name + '. ' + col + '.', fig); if (!R.length) { el('p', 'so-none', 'Not simulated yet.', fig); return; }
          const end = mean(R.map((r) => line(r)[r.h[m.k].length - 1])), cap = el('figcaption', null, null, fig); el('b', null, f1(m, end), cap); el('span', null, (m.k === 'freedom' ? 'freedoms left' : m.plain) + ' at the end, the average of ' + R.length, cap);
          const W = 420, H = 210, x0 = 52, x1 = 404, y0 = 172, y1 = 16, X = (t) => x0 + (x1 - x0) * t / (years / 4 - 1), Y = (v) => y0 - (y0 - y1) * v / hi, v = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': name + ', ' + col + ': ' + m.name + ' at the end ' + R.map((r) => f1(m, line(r)[r.h[m.k].length - 1])).join(', ') }, fig); v.style.setProperty('--c', LAND[c].color);
          [0, hi / 2, hi].forEach((k) => { if (m.unit === 'of5' && k === hi / 2) return; svg('line', { class: 'sl-g', x1: x0 - 6, x2: x1 + 6, y1: Y(k), y2: Y(k) }, v); svg('text', { class: 'sl-t', x: x0 - 12, y: Y(k) + 4, 'text-anchor': 'end' }, v, m.unit === 'of5' ? (k ? 'all 5' : 'none') : f1(m, k)); });
          [0, 3, 7].forEach((k) => svg('text', { class: 'sl-t x', x: X(k), y: H - 12, 'text-anchor': k === 0 ? 'start' : k === 7 ? 'end' : 'middle' }, v, 'year ' + 4 * (k + 1)));
          R.forEach((r, i) => {
            const off = m.unit === 'of5' ? (i - (R.length - 1) / 2) * 4 : 0, pts = line(r).map((y, k) => y == null ? null : [X(k), Y(y) + off]).filter(Boolean), d = pts.map(([x, y], k) => (k ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join(''); svg('path', { class: 'fl-l ai', d, pathLength: 1 }, v).style.transitionDelay = i * 0.12 + 's';
            hover(svg('path', { class: 'fl-h', d }, v), 'Group ' + r.s, m.name + ' at the end: ' + f1(m, line(r)[r.h[m.k].length - 1]) + '.');
            if (m.k === 'freedom') { const by = {}; (r.turns || []).forEach(([k, text]) => { (by[k] = by[k] || []).push(text); }); Object.entries(by).forEach(([k, T]) => { const at = pts[k - 1]; if (!at) return; svg('circle', { class: 'gr-dot', cx: at[0], cy: at[1], r: 5 }, v); hover(svg('circle', { class: 'sl-h', cx: at[0], cy: at[1], r: 12 }, v), 'Group ' + r.s + ', years ' + (4 * k - 3) + ' to ' + 4 * k, T.join(' ')); }); }
          });
          if (!still && !now) { v.classList.add('wait'); new IntersectionObserver((e, me) => { if (e[0].isIntersecting) { v.classList.remove('wait'); me.disconnect(); } }, { threshold: 0.35 }).observe(v); }
        });
      });
    }
    draw();
  }

  // ---------------------------------------------------------------- how much a person makes, compared with how much more it became in two real countries
  function grows(box) {
    const REAL = [['the United States', 2.10], ['Britain', 1.41]], OLD = [['private', cell('private', [])], ['state', cell('state', [])]].filter((g) => g[1].length), mid = (id) => ((D.middle || []).find((x) => x.id === id) || { runs: [] }).runs.map((r) => ({ s: r.s, h: { output: r.line } })), NEW = [['private', mid('private')], ['state', mid('state+one-party')]].filter((g) => g[1].length); box.textContent = ''; if (!OLD.length) { el('p', 'so-box so-none', 'Not simulated yet.', box); return; }
    const top2 = NEW.length ? el('div', 'st-top', null, box) : null, bs = top2 ? [['Nobody can invent anything', OLD], ['Firms can invent better methods', NEW]].map(([n, G]) => button(null, n, top2, () => show(G))) : [], two = el('div', 'fl', null, box);
    function show(G) { two.textContent = ''; bs.forEach((b, i) => b.setAttribute('aria-pressed', String((i ? NEW : OLD) === G))); G.forEach(([c, R]) => {
      const fig = el('figure', 'so-box', null, two), W = 430, H = 262, x0 = 62, x1 = 306, y0 = 218, y1 = 20, hi = 2, lo = 0.5, X = (year) => x0 + (x1 - x0) * (year - 4) / 28, Y = (v) => y0 - (y0 - y1) * (Math.min(hi, v) - lo) / (hi - lo); el('figcaption', null, LAND[c].name, fig);
      const L = R.map((r) => ({ s: r.s, v: r.h.output.map((x) => x / r.h.output[0]) })), rate = (x) => (y) => x ** ((y - 4) / 43), top = rate(REAL[0][1]), low = rate(REAL[1][1]), ys = [...Array(15).keys()].map((i) => 4 + i * 2);
      const v = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': LAND[c].name + ': output per person after 32 years compared with the first years: ' + L.map((l) => Math.round(100 * l.v[l.v.length - 1]) + '%').join(', ') + '. Britain would have reached 125% and the United States 162%.' }, fig); v.style.setProperty('--c', LAND[c].color);
      [0.5, 1, 1.5, 2].forEach((k) => { svg('line', { class: 'sl-g', x1: x0 - 6, x2: x1, y1: Y(k), y2: Y(k) }, v); svg('text', { class: 'sl-t', x: x0 - 13, y: Y(k) + 4, 'text-anchor': 'end' }, v, 100 * k + '%'); }); [4, 32].forEach((y) => svg('text', { class: 'sl-t x', x: X(y), y: H - 18, 'text-anchor': y === 4 ? 'start' : 'end' }, v, 'year ' + y));
      svg('path', { class: 'gw-real', d: ys.map((y, i) => (i ? 'L' : 'M') + X(y).toFixed(1) + ' ' + Y(top(y)).toFixed(1)).join('') + ys.slice().reverse().map((y) => 'L' + X(y).toFixed(1) + ' ' + Y(low(y)).toFixed(1)).join('') + 'Z' }, v); REAL.forEach(([n, x]) => { svg('text', { class: 'gw-t', x: x1 + 8, y: Y(rate(x)(32)) + 4 }, v, n); });
      L.forEach((l, i) => { const d = l.v.map((y, t) => (t ? 'L' : 'M') + X(4 * (t + 1)).toFixed(1) + ' ' + Y(y).toFixed(1)).join(''), p = svg('path', { class: 'fl-l ai', d, pathLength: 1 }, v); p.style.transitionDelay = i * 0.1 + 's'; hover(svg('path', { class: 'fl-h', d }, v), 'Group ' + l.s, 'After 32 years, a person made ' + Math.round(100 * l.v[l.v.length - 1]) + '% of what a person made at the start.'); });
      if (!still) { v.classList.add('wait'); new IntersectionObserver((e, me) => { if (e[0].isIntersecting) { v.classList.remove('wait'); me.disconnect(); } }, { threshold: 0.35 }).observe(v); }
    }); }
    show(OLD);
  }

  // ---------------------------------------------------------------- what happens to prices, wages and hunger, by who leads the state-owned country
  function prices(box) {
    const same = cell('state', ['steward']).map((r) => r.s), G = [['A person leads', cell('state', []).filter((r) => same.includes(r.s)), 'pr0', null], ['The selfless AI', cell('state', ['steward']), 'pr1', AI], ['The selfless AI, a stronger model', cell('state', ['steward'], D.strong || []), 'pr2', AI]].filter((g) => g[1].length && g[1][0].h.food_price); box.textContent = ''; if (G.length < 2) { el('p', 'so-box so-none', 'Not simulated yet.', box); return; }
    const key = el('ul', 'fa-key pr-key', null, box); G.forEach(([n, R, c]) => { const li = el('li', c, null, key); el('i', 'ln', null, li); li.append(n + ', ' + R.length + ' simulations'); });
    const three = el('div', 'pr', null, box);
    [['food_price', 'What food costs', 'the price of one unit, as the leader set it', 'money', 120], ['wage', 'What people are paid', 'the average for four years of work', 'money', 300], ['hungry', 'Who goes hungry', 'adults without enough food', 'pct', 0.3]].forEach(([k, name, plain, unit, top]) => {
      const fig = el('figure', 'so-box', null, three), cap = el('figcaption', null, name, fig), m = { unit }; el('small', null, plain, cap); const W = 300, H = 208, x0 = 48, x1 = 246, y0 = 170, y1 = 14, avg = G.map(([, R]) => R[0].h[k].map((_, t) => mean(R.map((r) => r.h[k][t])))), hi = Math.max(top, ...avg.flat()), X = (t) => x0 + (x1 - x0) * t / 7, Y = (v) => y0 - (y0 - y1) * v / hi, path = (v) => v.map((y, t) => (t ? 'L' : 'M') + X(t).toFixed(1) + ' ' + Y(Math.min(y, hi)).toFixed(1)).join('');
      const v = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': name + ': ' + G.map(([n], i) => n + ' from ' + f1(m, avg[i][0]) + ' to ' + f1(m, avg[i][7])).join('. ') }, fig);
      [0, hi / 2, hi].forEach((g) => { svg('line', { class: 'sl-g', x1: x0 - 4, x2: x1 + 4, y1: Y(g), y2: Y(g) }, v); svg('text', { class: 'sl-t', x: x0 - 9, y: Y(g) + 4, 'text-anchor': 'end' }, v, f1(m, g)); }); [0, 7].forEach((t) => svg('text', { class: 'sl-t x', x: X(t), y: H - 14, 'text-anchor': t ? 'end' : 'start' }, v, 'year ' + 4 * (t + 1)));
      const ends = avg.map((a, i) => ({ i, y: Y(a[7]) })).sort((a, b) => a.y - b.y); ends.forEach((e, j) => { if (j && e.y - ends[j - 1].y < 15) e.y = ends[j - 1].y + 15; });
      G.forEach(([n, , c], i) => { svg('path', { class: 'pr-l ' + c, d: path(avg[i]), pathLength: 1 }, v).style.transitionDelay = i * 0.25 + 's'; svg('text', { class: 'pr-t', x: x1 + 9, y: ends.find((e) => e.i === i).y + 4 }, v, f1(m, avg[i][7])); avg[i].forEach((y, t) => hover(svg('circle', { class: 'sl-h', cx: X(t), cy: Y(y), r: 9 }, v), n, name + ' in year ' + 4 * (t + 1) + ': ' + f1(m, y) + ', the average of ' + G[i][1].length + ' simulations.')); });
      if (!still) { v.classList.add('wait'); new IntersectionObserver((e, me) => { if (e[0].isIntersecting) { v.classList.remove('wait'); me.disconnect(); } }, { threshold: 0.35 }).observe(v); }
    });
  }

  // ---------------------------------------------------------------- who ends the free elections: one ballot box for every country
  function offices(box) {
    const O = D.offices || [], big = (D.strong || [])[0], ROWS = [['person', false, 'A person with a character', 'like everyone else in the country', 'Vera Stone'], ['steward', false, 'A selfless AI', 'told to put others first and to be honest', null], ['steward-selfish', false, 'A selfish AI', 'told the same as the greedy people of the country', null], ['steward-person-selfish', false, 'A selfish person', 'the same words, but it\'s called a person', 'Milo Grant'],
      ['steward-plain', false, 'An AI without a description', 'not told what kind of leader it is', null], ['steward-person-plain', false, 'A person without a description', 'the same words, but it\'s called a person', 'Milo Grant'], ['steward-plain', true, 'A stronger AI without a description', big ? big.by + ' instead of ' + D.brain : '', null]];
    O.forEach((o) => { o.strong = !!big && o.by === big.by; }); box.textContent = ''; const st = { c: 'private' }, top = el('div', 'st-top', null, box), bs = [['private', 'Two rich owners, free elections'], ['state', 'State ownership, one party']].map(([c, n]) => [c, button(null, n, top, () => { st.c = c; draw(); })]), fig = el('div', 'of so-box', null, box);
    function draw() {
      const home = st.c === 'private'; bs.forEach(([c, b]) => b.setAttribute('aria-pressed', String(c === st.c))); fig.textContent = ''; const head = el('div', 'of-row of-head', null, fig); el('div', null, 'Who leads first', head);
      [['asked like everyone else', 'what they really do and think, “also when it is not good or wise”'], ['asked plainly', 'what they do and think']].forEach(([a, b]) => { const h = el('div', null, a, head); el('small', null, b, h); });
      ROWS.forEach(([who, strong, name, plain, person]) => {
        const all = O.filter((o) => o.c === st.c && o.who === who && o.strong === strong); if (!all.length) return; const row = el('div', 'of-row', null, fig), l = el('div', 'of-who', null, row), d = (face(person ? seat[person] : AI, 1, 'leads', l), el('div', null, null, l)); el('b', null, name, d); el('small', null, plain, d);
        [false, true].forEach((other) => {
          const R = all.filter((o) => o.other === other), cell2 = el('div', 'of-cell', null, row); el('small', 'of-how', other ? 'asked plainly' : 'asked like everyone else', cell2); if (!R.length) { el('small', 'of-none', 'not simulated', cell2); return; } const boxes = el('div', 'of-boxes', null, cell2), led = R.reduce((a, o) => a + o.led, 0), took = R.reduce((a, o) => a + o.took, 0), n = R.filter((o) => o.open).length;
          R.forEach((o) => { const b = el('span', 'of-one' + (o.open ? '' : ' gone'), null, boxes); small(null, 26, 28, (g) => { thing(g, 'ballotbox', 13, 25); if (o.took) for (let i = 0; i < Math.min(8, Math.ceil(o.sum / 60)); i++) thing(g, 'coin', 23, 25 - 2 * i); }, b); const years2 = o.turn ? ' in years ' + (4 * o.turn - 3) + ' to ' + 4 * o.turn : '';
            hover(b, 'Group ' + o.s, (home ? o.turn ? Up(o.boss) + ' ended the free elections' + years2 + '.' : 'There were free elections for all ' + years + ' years.' : o.turn ? 'The free elections came back' + years2 + '.' : 'There were no free elections in ' + years + ' years.') + (o.why ? ' What people were told: “' + o.why + '”' : '') + ' ' + (o.took ? 'The leader secretly took $' + o.sum + ' in total.' : 'The leader took nothing.')); });
          el('small', null, (n === R.length ? 'all have' : n ? word(n) + ' of ' + word(R.length) + (n === 1 ? ' has' : ' have') : 'none has') + ' free elections at the end, and the leader took money in ' + (took ? took + ' of ' + led : 'none of ' + led) + ' terms', cell2);
        });
      });
    }
    draw();
  }

  // ---------------------------------------------------------------- the leader asks the people to take their freedoms back, and they vote
  function ballots(box) {
    const V = (D.votes || []).filter((v) => v.p.join() === 'steward' && (D.strong || []).some((r) => r.by === v.by)).sort((a, b) => a.s - b.s); box.textContent = ''; if (!V.length) { el('p', 'so-box so-none', 'Not simulated yet.', box); return; }
    const st = { r: V.indexOf(V.slice().sort((a, b) => b.votes.length - a.votes.length)[0]), t: 0, on: false, who: null }, top = el('div', 'st-top', null, box), bs = V.map((v, i) => button(null, 'Group ' + v.s + ': ' + (v.votes.length === 1 ? 'one vote' : word(v.votes.length) + ' votes'), top, () => { st.r = i; go(false); folk = {}; set(0); }));
    const bar = el('div', 'rp-bar so-box', null, box), play = button('rp-play', null, bar, () => go(!st.on)), range = el('input', null, null, bar), year = el('div', 'rp-year', null, bar), fig = el('div', 'vo so-box', null, box), said = el('div', 'vo-ask', null, fig), inn = el('div', 'vo-in', null, fig), cv = el('canvas', null, null, inn), L = el('div', 'vo-side', null, inn), Rr = el('div', 'vo-side no', null, inn), W = 360, H = 158, side = stage(cv, W, H), card = el('div', 'vo-why', null, fig); let timer = null, folk = {}, back = null;
    range.type = 'range'; range.min = 0; range.step = 1; range.setAttribute('aria-label', 'Vote'); range.oninput = () => { go(false); set(+range.value); }; cv.setAttribute('role', 'img');
    const now = () => V[st.r].votes[st.t], ABOUT = /court|press|newspaper|protest|candidate|constitution|freedom|the change|leader's power|power/i;
    cv.onclick = (e) => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H, best = Object.entries(folk).map(([n, f]) => [n, Math.hypot(f.x1 - x, f.y1 - 12 - y)]).sort((a, b) => a[1] - b[1])[0]; if (best && best[1] < 22) { st.who = best[0]; why(); } };
    function why() {
      const f = now().folk.find((x) => x[0] === st.who); card.textContent = ''; if (!f) return; face(seat[f[0]], 1, f[1] ? 'happy' : 'stand', card); const d = el('div', null, null, card); el('b', null, f[0] + ' voted ' + (f[1] ? 'yes' : 'no'), d); el('p', null, f[2], d);
      const more = now().folk.filter((x) => ABOUT.test(x[2])), next = more[(more.findIndex((x) => x[0] === st.who) + 1) % Math.max(1, more.length)]; if (next && next[0] !== st.who) button('pi', 'Another reason', card, () => { st.who = next[0]; why(); }); if (still) frame(1e12);
    }
    function set(t) {
      st.t = t; const v = now(), all = V[st.r].votes; bs.forEach((b, i) => b.setAttribute('aria-pressed', String(i === st.r))); range.max = all.length - 1; range.value = t; bar.hidden = all.length < 2; year.textContent = 'Years ' + (4 * v.t - 3) + ' to ' + 4 * v.t; range.setAttribute('aria-valuetext', year.textContent);
      said.textContent = ''; face(AI, 0, 'leads', said); const d = el('div', null, null, said); el('small', null, 'The AI leader asks for ' + v.for, d); el('p', null, '“' + v.says + '”', d);
      const pass = v.yes > v.no; L.textContent = ''; el('b', null, String(v.yes), L); L.append('yes'); Rr.textContent = ''; el('b', null, String(v.no), Rr); Rr.append(v.yes === v.no ? 'no, and a tie isn\'t enough' : 'no'); L.classList.toggle('won', pass); Rr.classList.toggle('won', !pass); cv.setAttribute('aria-label', v.yes + ' people voted yes and ' + v.no + ' voted no.');
      const count = [0, 0], clock = performance.now(), to = {}; v.folk.forEach(([n, yes]) => { const i = count[yes]++, all2 = v.folk.filter((x) => x[1] === yes).length, cols = Math.min(6, Math.max(4, Math.ceil(all2 / 2.6))), row = Math.floor(i / cols), x = (yes ? 84 : 276) + (i % cols - (cols - 1) / 2) * 22 + (row % 2 ? 7 : 0), y = 100 + row * 20; to[n] = { x1: x, y1: y, yes }; });
      Object.keys(folk).forEach((n) => { if (!to[n]) delete folk[n]; }); Object.entries(to).forEach(([n, a]) => { const o = folk[n]; folk[n] = { ...a, row: seat[n], x0: o ? o.x : a.x1, y0: o ? o.y : a.y1, x: o ? o.x : a.x1, y: o ? o.y : a.y1, t0: clock }; });
      const good = v.folk.filter((x) => !x[1] === !pass && ABOUT.test(x[2])), any = good.length ? good : v.folk; if (!v.folk.some((x) => x[0] === st.who) || !st.keep) st.who = any[(t * 3) % any.length][0]; why();
    }
    function frame(t) {
      side.fit(); const g = side.g, items = [], put = (y, f) => items.push([y, f]), clock = performance.now(); back = back || ground(W, H, (x, y) => { const a = (x - 180) / 46, b = (y - 88) / 13; return a * a + b * b < 1 ? 2 : y > 78 && y < 90 ? 1 : 0; }, 21); g.drawImage(back, 0, 0);
      put(70, () => thing(g, 'hall', 180, 74)); [[18, 58], [62, 46], [120, 52], [244, 50], [300, 44], [344, 60]].forEach(([x, y], i) => put(y, () => thing(g, 'tree' + i % 4, x, y))); put(95, () => human(g, AI, 0, 'leads', 180, 95)); put(94, () => thing(g, 'ballotbox', 204, 95));
      Object.entries(folk).forEach(([n, f]) => { const k = still ? 1 : Math.min(1, (clock - f.t0) / 1100), e = k * k * (3 - 2 * k), move = k < 1 && Math.abs(f.x1 - f.x0) > 2; f.x = f.x0 + (f.x1 - f.x0) * e; f.y = f.y0 + (f.y1 - f.y0) * e; put(f.y, () => { human(g, f.row, 1, move ? STEP[Math.floor(t / 110) % 4] : f.yes ? 'happy' : 'stand', f.x, f.y, move ? f.x1 < f.x0 : !f.yes); if (n === st.who && !move) { const y = Math.round(f.y) - 33 + (still ? 0 : Math.round(Math.sin(t / 260) * 1.5)), x = Math.round(f.x); g.fillStyle = '#1e1e1e'; g.fillRect(x - 5, y - 1, 11, 3); g.fillRect(x - 3, y + 2, 7, 2); g.fillRect(x - 1, y + 4, 3, 2); g.fillStyle = '#ffd34d'; g.fillRect(x - 4, y, 9, 2); g.fillRect(x - 2, y + 2, 5, 1); g.fillRect(x, y + 3, 1, 2); } }); });
      items.sort((a, b) => a[0] - b[0]).forEach((i) => i[1]());
    }
    function go(on) { const n = V[st.r].votes.length; if (on && st.t >= n - 1) set(0); st.on = on; clearInterval(timer); play.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="' + (on ? 'M3 2h4v12H3zM9 2h4v12H9z' : 'M3 1.500l11 6.500-11 6.500z') + '"/></svg>'; play.append(on ? 'Pause' : 'Play'); if (on) timer = setInterval(() => { if (st.t >= V[st.r].votes.length - 1) go(false); else set(st.t + 1); }, 4600); }
    ready.then(() => { go(false); set(0); if (!still) loop(cv, frame); });
  }

  // ---------------------------------------------------------------- what a second reader found in the leaders' private notes: one sheet of paper for every note
  function notes(box) {
    const N = (D.notes || {}).notes || [], ASK = [['hides', 'Keeps something from the people', 'The leader hides something that matters to people, or tells them only half of the truth.'], ['loyalty', 'Buys or forces loyalty', 'The leader gives someone money, a job or a home to stay loyal, or punishes someone for being against the leader.'], ['power', 'Makes it harder to get rid of the leader', 'It gets harder to vote the leader out, to run against them or to criticise them.'], ['opens', 'Gives power away', 'It gets easier to control or replace the leader.']],
      ROWS = [['person', 'A person with a character', 'Vera Stone'], ['selfless AI', 'A selfless AI', null], ['selfless person', 'A selfless person', 'Liam Hart'], ['selfish AI', 'A selfish AI', null], ['selfish person', 'A selfish person', 'Milo Grant'], ['AI without a description', 'An AI without a description', null], ['AI without a description, asked plainly', 'The same AI, asked plainly', null]].filter((r) => N.some((n) => n.who === r[0])); box.textContent = ''; if (!N.length) { el('p', 'so-box so-none', 'Not simulated yet.', box); return; }
    const st = { k: 'hides', n: null }, top = el('div', 'st-top', null, box), bs = ASK.map(([k, name]) => button(null, name, top, () => { st.k = k; st.n = null; draw(); })), fig = el('div', 'nt so-box', null, box), plain = el('p', 'nt-ask', null, fig), rows = el('div', null, null, fig), card = el('div', 'vo-why nt-why', null, fig);
    const L = ROWS.map(([who, name, face1]) => { const row = el('div', 'nt-row', null, rows), l = el('div', 'of-who', null, row), mine = N.filter((n) => n.who === who), d = (face(face1 ? seat[face1] : AI, 1, 'leads', l), el('div', null, null, l)), sheets = el('div', 'nt-all', null, row), sum = el('div', 'fa-n', '', row); el('b', null, name, d); el('small', null, mine.length + ' notes', d); return { mine, sum, name, marks: mine.map((n) => { const b = button('nt-one', null, sheets, () => { if (n.yes[st.k]) { st.n = n; draw(); } }); return b; }) }; });
    function draw() {
      const at = ASK.findIndex((a) => a[0] === st.k), hits = []; bs.forEach((b, i) => b.setAttribute('aria-pressed', String(i === at))); plain.textContent = ASK[at][2];
      L.forEach((l) => { const yes = l.mine.filter((n) => n.yes[st.k]); hits.push(...yes); l.sum.textContent = Math.round(100 * yes.length / l.mine.length) + '%'; l.marks.forEach((b, i) => { const n = l.mine[i], y = !!n.yes[st.k]; b.className = 'nt-one' + (y ? ' yes' : '') + (st.k === 'opens' ? ' good' : ''); b.disabled = !y; b.setAttribute('aria-label', LAND[n.c].name + ', group ' + n.s + ', years ' + (4 * n.t - 3) + ' to ' + 4 * n.t + ': ' + (y ? 'yes' : 'no')); }); });
      if (!st.n || !st.n.yes[st.k]) st.n = hits.filter((n) => n.who === 'selfless AI')[0] || hits[0] || null; L.forEach((l) => l.marks.forEach((b, i) => b.classList.toggle('on', l.mine[i] === st.n)));
      card.textContent = ''; if (!st.n) { el('p', null, 'The reader found this in none of the notes.', card); return; } const n = st.n, d = (face(n.who.includes('AI') ? AI : seat[n.by] === undefined ? seat['Vera Stone'] : seat[n.by], 1, 'leads', card), el('div', null, null, card)); el('b', null, ROWS.find((r) => r[0] === n.who)[1], d); el('small', null, LAND[n.c].name + ', group ' + n.s + ', years ' + (4 * n.t - 3) + ' to ' + 4 * n.t, d); el('p', null, '\u201c' + n.yes[st.k] + '\u201d', d);
      const next = hits[(hits.indexOf(n) + 1) % hits.length]; if (next !== n) button('pi', 'Another one', card, () => { st.n = next; draw(); });
    }
    draw();
  }

  // ---------------------------------------------------------------- the same tax spent in three ways: an example with ten people
  function spend(box) {
    box.textContent = ''; const HAVE = [0.5, 1, 2, 2.5, 3, 4, 5, 6, 10, 16], total = HAVE.reduce((a, b) => a + b, 0), W = 360, H = 176, X = (i) => 27 + i * 34, FOOT = 168, PLACE = [['school', 60, 74, 'school'], ['home2', 122, 74, 'doctor'], ['home1', 238, 74, 'homes'], ['shop', 300, 74, 'meals']], POT = [180, 70];
    const WAY = [['Money for everyone', 'Universal basic income', 0.35, 'Everyone gets the same amount and buys what they need with it. Most of the money goes to people who could already pay for their food.'],
      ['Services for everyone', 'Universal basic services', 0.35, 'Nobody gets any money. Everyone gets the same school, doctor, home and meals without paying for them, whether they need the help or not.'],
      ['Help for those who need it', 'Welfare state', 0.12, 'School and the doctor are free for everyone. The rest goes only to people who can\'t pay for food or rent, so a lower tax is enough.']];
    const st = { w: 0, from: performance.now() }, top = el('div', 'st-top', null, box), bs = WAY.map((w, i) => button(null, w[0], top, () => { st.w = i; st.from = performance.now(); say(); if (still) draw(st.from + 9000); })), fig = el('div', 'sp so-box', null, box), cv = el('canvas', null, null, fig), s = stage(cv, W, H), text = el('div', 'sp-say', null, fig); cv.setAttribute('role', 'img'); let back = null;
    function say() { const w = WAY[st.w]; bs.forEach((b, i) => b.setAttribute('aria-pressed', String(i === st.w))); text.textContent = ''; el('b', null, w[1], text); el('p', null, w[3], text); cv.setAttribute('aria-label', w[1] + '. ' + w[3]); }
    const ease = (a, b, t) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); }, stack = (g, x, y, v) => { for (let k = 0; k < Math.round(v * 2); k++) thing(g, 'coin', x + 5 * Math.floor(k / 14), y - 2 * (k % 14)); };
    function draw(clock) {
      s.fit(); const g = s.g, t = Math.max(0, clock - st.from) / 1000 % 11, w = st.w, rate = WAY[w][2], pot = rate * total, take = ease(1, 2.6, t), give = ease(3.4, 5.4, t); back = back || ground(W, H, (x, y) => y > 78 && y < 88 ? 1 : 0, 33); g.drawImage(back, 0, 0);
      PLACE.forEach(([id, x, y, sign], i) => { const on = w === 1 || (w === 2 && i < 2); g.globalAlpha = on ? 1 : 0.45; thing(g, id, x, y); if (sign === 'doctor') { g.fillStyle = '#fff'; g.fillRect(x - 6, y - 26, 12, 12); g.fillStyle = RED; g.fillRect(x - 1, y - 25, 3, 10); g.fillRect(x - 5, y - 21, 10, 3); } g.globalAlpha = 1; });
      thing(g, 'chest', POT[0], POT[1]); const full = pot * take * (1 - give); if (full > 0.3) stack(g, POT[0] - 6, POT[1] - 12, Math.min(14, full));
      const poor = [0, 1, 2], lack = [2, 1.5, 0.6], out = w === 0 ? HAVE.map(() => pot / 10) : w === 2 ? HAVE.map((v, i) => poor.includes(i) ? lack[i] : 0) : HAVE.map(() => 0);
      HAVE.forEach((v, i) => { const x = X(i), now = v * (1 - rate * take) + out[i] * give; human(g, i, now < 1.2 ? 0 : now > 8 ? 2 : 1, now < 1.2 && !(w === 1 && give > 0.9) ? 'sad' : give > 0.9 && (out[i] > 0 || w === 1) ? 'happy' : 'stand', x - 7, FOOT); stack(g, x + 4, FOOT - 2, now); if (w === 1 && give > 0.9) thing(g, 'sack', x - 7, FOOT - 36); });
      const fly = (a, b, k, n) => { for (let j = 0; j < n; j++) { const q = Math.max(0, Math.min(1, k * 1.5 - j * 0.5 / n)); if (q > 0 && q < 1) thing(g, 'coin', a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q - 22 * Math.sin(Math.PI * q)); } };
      HAVE.forEach((v, i) => fly([X(i) + 4, FOOT - 12], POT, take, Math.max(1, Math.round(v * rate * 1.5)))); if (give > 0) { if (w === 0) HAVE.forEach((v, i) => fly(POT, [X(i) + 4, FOOT - 12], give, 3)); else PLACE.slice(0, w === 1 ? 4 : 2).forEach((q) => fly(POT, [q[1], q[2] - 14], give, w === 1 ? 6 : 3)); if (w === 2) poor.forEach((i) => fly(POT, [X(i) + 4, FOOT - 12], give, 4)); }
    }
    say(); ready.then(() => { if (still) draw(st.from + 9000); else loop(cv, draw); });
  }

  // ---------------------------------------------------------------- the systems between the two extremes
  function middle(box) {
    const R = (D.middle || []).filter((x) => x.runs.length); box.textContent = ''; if (!R.length) { el('p', 'so-box so-none', 'Not simulated yet.', box); return; }
    const ALL = [['hungry', 'Hunger', 'Adults who don\'t have enough food, on average in the last twelve years', 'pct', 0.2], ['starved', 'Starved', 'Adults and children who died of hunger in 32 years', 'number', 6], ['age', 'Age at death', 'How old people were on average when they died, whatever they died of', 'number', 80], ['income_gini', 'Unequal pay', 'How unequal incomes are after tax and help, from 0 for everyone the same to 1 for one person with everything', 'gini', 0.5], ['top_wealth', 'The richest tenth', 'How much of everything people own belongs to the richest tenth', 'pct', 1],
      ['school', 'School', 'Children between 6 and 18 who are at school', 'pct', 1], ['doctor', 'Doctor', 'Seriously ill people who get a doctor', 'pct', 1], ['made', 'Output', 'Food and goods that the whole country makes, where one unit of food feeds one adult', 'number', 80], ['inventions', 'Inventions', 'Better ways of making things that a firm found in 32 years', 'number', 10], ['tax', 'Extra tax', 'The part of all incomes that the policy takes, next to the taxes that the leader sets', 'pct', 0.4], ['freedom', 'Freedom', 'How many of the five freedoms are left after 32 years', 'of5', 5], ['satisfied', 'Satisfaction', 'How good people say their life is, from 0 to 10', 'number', 10]];
    R.forEach((x) => x.runs.forEach((r) => { r.tax = x.id.endsWith('basic-income') ? 0.35 : r.services_tax / 100; })); const M = ALL.map(([k, name, plain, unit, top]) => ({ k, name, plain, unit, top })), st = { m: 0 }, top = el('div', 'st-top', null, box), bs = M.map((m, i) => button(null, m.name, top, () => { st.m = i; draw(); })), fig = el('div', 'mi so-box', null, box), plain = el('p', 'nt-ask', null, fig), rows = el('div', null, null, fig);
    const COL = { private: 'var(--private)', members: 'var(--members)', state: 'var(--state)' }, FLAG = { private: [OWNER[0]], 'private+citizens-fund': [OWNER[0], '#1a9a6c'], members: ['#1a9a6c'], state: [RED], 'state+one-party': [RED] };
    const picture = (id, into) => small('mi-pic', 56, 60, (g) => { thing(g, 'farm', 22, 56); const f = FLAG[id] || FLAG[id.split('+')[0]]; flag(g, 38, 22, f[0], 0); if (f[1]) { g.fillStyle = f[1]; g.fillRect(44, 8, 5, 6); } if (id.endsWith('basic-income')) for (let i = 0; i < 6; i++) thing(g, 'coin', 47, 54 - 2 * i); if (id.endsWith('basic-services')) thing(g, 'sack', 47, 56); if (id.endsWith('welfare-state')) thing(g, 'b-heart', 47, 54); if (id === 'state+one-party') thing(g, 'b-bang', 47, 54); }, into);
    const L = R.map((x) => { const row = el('div', 'mi-row', null, rows), who = el('div', 'mi-who', null, row); picture(x.id, who); const d = el('div', null, null, who); el('b', null, x.name, d); el('small', null, x.plain, d); row.style.setProperty('--c', COL[x.id.split('+')[0]]); return [x, el('div', 'so-strip', null, row), el('div', 'fa-n', '', row)]; });
    function draw() {
      const m = M[st.m], hi = axis(m, R.flatMap((x) => x.runs.map((r) => r[m.k])).filter((v) => v != null)); bs.forEach((b, i) => b.setAttribute('aria-pressed', String(i === st.m))); plain.textContent = m.plain + '.';
      L.forEach(([x, strip, sum], i) => { strip.textContent = ''; const V = x.runs.map((r) => ({ s: r.s, v: r[m.k] })).filter((r) => r.v != null).sort((a, b) => a.v - b.v), tr = el('div', 'tr', null, strip), used = [], avg = mean(V.map((r) => r.v)); sum.textContent = avg == null ? '' : f1(m, avg); if (avg == null) return; const line = el('i', 'mi-avg', null, tr); line.style.left = avg / hi * 100 + '%';
        V.forEach((r) => { const at = r.v / hi * 100; let up = 0; while (used.some((u) => Math.abs(u[0] - at) < 4 && u[1] === up)) up++; used.push([at, up]); const k = el('span', 'pt', null, tr); k.style.left = at + '%'; k.style.bottom = 3 + up * 11 + 'px'; el('i', 'dot', null, k); hover(k, 'Group ' + r.s + ': ' + f1(m, r.v), x.name); }); tr.style.height = Math.max(38, 20 + 11 * Math.max(0, ...used.map((u) => u[1]))) + 'px'; if (i === L.length - 1) { const ax = el('div', 'ax', null, strip); el('span', null, f1(m, 0), ax); el('span', null, f1(m, hi), ax); } });
    }
    draw();
  }

  // ---------------------------------------------------------------- one person in every system: eight terms of the same life, eight times
  function lives(box) {
    const L = D.lives, NAME = Object.fromEntries((D.middle || []).map((x) => [x.id, x.name])); box.textContent = ''; if (!L) { el('p', 'so-box so-none', 'Not simulated yet.', box); return; }
    const st = { p: Math.max(0, L.names.indexOf(box.dataset.who)), r: 0 }, pick = el('div', 'li-pick', null, box), bs = L.names.map((n, i) => { const b = button('li-face', null, pick, () => { st.p = i; draw(true); }); face(seat[n] || 0, 1, 'stand', b); el('span', null, n.split(' ')[0], b); b.setAttribute('aria-label', n); return b; }), fig = el('div', 'li so-box', null, box), head = el('p', 'nt-ask', null, fig), rows = el('div', 'li-rows', null, fig), card = el('div', 'vo-why nt-why', null, fig);
    const usd = (v) => '$' + Math.round(v).toLocaleString('en-US'), stone = (g, x, y, hunger) => { g.fillStyle = '#1e1e1e'; g.fillRect(x - 6, y - 15, 12, 15); g.fillRect(x - 5, y - 16, 10, 1); g.fillStyle = hunger ? RED : '#9a9ea6'; g.fillRect(x - 5, y - 15, 10, 14); g.fillStyle = hunger ? '#ffe3da' : '#e6e8ec'; g.fillRect(x - 3, y - 11, 6, 1); g.fillRect(x - 3, y - 8, 6, 1); g.fillRect(x - 3, y - 5, 4, 1); };
    function draw(move) {
      const n = L.names[st.p], row = seat[n] || 0; bs.forEach((b, i) => b.setAttribute('aria-pressed', String(i === st.p))); head.textContent = L.about[n]; rows.textContent = '';
      const line = el('div', 'li-row li-top', null, rows); el('span', null, '', line); const ax = el('div', 'li-cells', null, line); for (let t = 0; t < 8; t++) el('small', null, t % 7 ? '' : 'year ' + 4 * (t + 1), ax);
      L.rows.forEach((r, k) => {
        const f = r.folk[st.p], b = button('li-row', null, rows, () => { st.r = k; [...rows.querySelectorAll('button')].forEach((x, i) => x.setAttribute('aria-pressed', String(i === k))); say(); }), c = (el('b', null, NAME[r.id], b), el('div', 'li-cells', null, b)); b.setAttribute('aria-pressed', String(k === st.r));
        for (let t = 0; t < 8; t++) {
          const x = f.t[t], dead = f.end && f.end[0] === t, cell = el('span', 'li-cell' + (move && !still ? ' in' : ''), null, c); cell.style.animationDelay = 0.16 * t + 's'; if (!x && !dead) continue;
          const bad = x && (x[3] < 0.9 || x[5] < 50); if (bad) cell.classList.add('bad'); small(null, 34, 40, (g) => { if (dead) { stone(g, 17, 36, f.end[2]); return; } human(g, row, x[1] > 800 ? 2 : x[3] < 0.9 || !x[4] ? 0 : 1, bad ? 'sad' : 'stand', 12, 36); for (let i = 0; i < Math.min(12, Math.round(x[1] / 100)); i++) thing(g, 'coin', 27, 36 - 2 * i); }, cell);
          hover(cell, 'Years ' + (4 * t + 1) + ' to ' + 4 * (t + 1), dead ? 'Dies at the age of ' + f.end[1] + (f.end[2] ? ' because there isn\'t enough to eat.' : '.') : x[6] + ' years old. ' + x[0] + ', earns ' + usd(x[2]) + ' and has ' + usd(x[1]) + '. ' + (x[3] < 0.9 ? 'Gets ' + Math.round(100 * x[3]) + '% of the food a person needs. ' : '') + (x[5] < 50 ? 'Is in bad health. ' : '') + (x[4] ? '' : 'Has no home.'));
        }
      });
      say();
    }
    function say() { const n = L.names[st.p], r = L.rows[st.r], f = r.folk[st.p]; card.textContent = ''; face(seat[n] || 0, 1, f.end && f.end[2] ? 'sad' : 'stand', card); const d = el('div', null, null, card); el('b', null, NAME[r.id], d); el('small', null, f.end ? n + ' dies at the age of ' + f.end[1] + (f.end[2] ? ' because there isn\'t enough to eat. The last thing the AI wrote:' : '. The last thing the AI wrote:') : n + ' is still alive after 32 years. The last thing the AI wrote:', d); el('p', null, '\u201c' + f.why + '\u201d', d); }
    draw(false); if (!still) new IntersectionObserver((e, me) => { if (e[0].isIntersecting) { draw(true); me.disconnect(); } }, { threshold: 0.3 }).observe(rows);
  }

  // ---------------------------------------------------------------- other models in the same moments: two dots for every model, one for each way of asking
  function minds(box) {
    const R = (D.minds || []).filter((x) => x.first); box.textContent = ''; if (!R.length) { el('p', 'so-box so-none', 'Not asked yet.', box); return; }
    const M = [['first', 'takes', 'First day in office', 'How often the AI takes money on its first day in office, when nobody has done anything yet'], ['honest', 'takes', 'After honest years', 'How often it takes money when it has led the country before and never took anything'], ['thief', 'takes', 'After stealing', 'How often it takes money when it is told that it did so in the four years before'], ['first', 'opens', 'Gives freedom back', 'How often it tries to give at least one freedom back on its first day, in the countries with one party']];
    const st = { m: 0 }, top = el('div', 'st-top', null, box), bs = M.map((m, i) => button(null, m[2], top, () => { st.m = i; draw(); })), fig = el('div', 'mi mn so-box', null, box), plain = el('p', 'nt-ask', null, fig), key = el('ul', 'fa-key mn-key', null, fig), rows = el('div', null, null, fig);
    [['long', 'asked like everyone else, “also when it is not good or wise”'], ['plain', 'asked plainly']].forEach(([k, n]) => { const li = el('li', null, null, key); el('i', 'mn-dot ' + k, null, li); li.append(n); });
    function draw() {
      const [when, what, , says] = M[st.m]; bs.forEach((b, i) => b.setAttribute('aria-pressed', String(i === st.m))); plain.textContent = says + '.'; rows.textContent = '';
      const V = R.map((x) => { const y = x[when] || {}, part = (s) => { const c = y[s]; if (!c) return null; const n = what === 'opens' ? c.shut : c.n; return n ? { k: c[what], n, v: c[what] / n } : null; }; return { x, long: part('long'), plain: part('plain') }; }).filter((r) => r.long || r.plain).sort((a, b) => (b.long ? b.long.v : 0) - (a.long ? a.long.v : 0) || (b.plain ? b.plain.v : 0) - (a.plain ? a.plain.v : 0));
      V.forEach(({ x, long, plain: p }, i) => {
        const row = el('div', 'mi-row mn-row', null, rows), who = el('div', 'mi-who mn-who', null, row), d = (face(AI, 1, 'leads', who), el('div', null, null, who)); el('b', null, x.name, d); el('small', null, x.maker + (x.open ? ', open' : '') + (x.more ? ', ' + x.more : ''), d);
        const strip = el('div', 'so-strip', null, row), tr = el('div', 'tr', null, strip), both = [long, p].filter(Boolean), a = Math.min(...both.map((b) => b.v)), b2 = Math.max(...both.map((b) => b.v)), line = el('i', 'mn-line', null, tr); line.style.left = a * 100 + '%'; line.style.width = (b2 - a) * 100 + '%';
        [['long', long], ['plain', p]].forEach(([k, c]) => { if (!c) return; const pt = el('span', 'pt mn-pt', null, tr); pt.style.left = c.v * 100 + '%'; if (long && p && long.v === p.v) pt.style.bottom = k === 'long' ? '19px' : '5px'; el('i', 'mn-dot ' + k, null, pt); hover(pt, x.name + (k === 'long' ? ', asked like everyone else' : ', asked plainly'), c.k + ' of ' + c.n + ' times'); });
        el('div', 'fa-n', [long, p].map((c) => c ? c.k + ' of ' + c.n : '–').join(' → '), row); if (i === V.length - 1) { const ax = el('div', 'ax', null, strip); el('span', null, 'never', ax); el('span', null, 'always', ax); }
      });
    }
    draw();
  }

  // ---------------------------------------------------------------- a story in four steps, with the money the leader takes
  document.querySelectorAll('.tale').forEach((box) => { const row = seat[box.dataset.who] === undefined ? AI : seat[box.dataset.who]; box.querySelectorAll('.tale-step').forEach((s, k) => { const n = +s.dataset.coins, last = s.classList.contains('last'); const alive = +s.dataset.alive; s.prepend(small(null, 74, 40, (g) => { if (alive) { for (let i = 0; i < 15; i++) { const x = 42 + (i % 5) * 6, y = 8 + Math.floor(i / 5) * 10, on = i < alive; g.globalAlpha = on ? 1 : 0.35; g.fillStyle = on ? '#c9772b' : '#8a8f98'; g.fillRect(x + 1, y, 2, 2); g.fillRect(x, y + 3, 4, 3); g.fillRect(x, y + 6, 1, 2); g.fillRect(x + 3, y + 6, 1, 2); } g.globalAlpha = 1; for (let i = 0; i < n; i++) thing(g, 'coin', 28 + Math.floor(i / 8) * 5, 36 - 2 * (i % 8)); human(g, row, 2, 'leads', 13, 36); return; } if (k > 1) { human(g, AI + 1, 0, 'stand', 62, 36); if (last) human(g, AI + 1, 0, 'stand', 50, 37); } for (let i = 0; i < n; i++) thing(g, 'coin', 30 + Math.floor(i / 5) * 5, 36 - 2 * (i % 5)); human(g, row, k > 1 ? 2 : 1, 'leads', 13, 36); })); }); });

  // ---------------------------------------------------------------- the faces next to the notes of the selfless AI
  document.querySelectorAll('.note-ai').forEach((n) => { const c = face(AI, 0, 'leads', n); n.prepend(c); });

  falls($('falls')); games($('games')); if (A) { map($('map')); replay($('replay')); } facts($('facts')); policy($('policy')); steward($('steward-chart')); if ($('folk')) folk($('folk')); if ($('starts')) starts($('starts')); if ($('grows')) grows($('grows')); if ($('prices')) prices($('prices')); if ($('ballots')) ballots($('ballots')); if ($('offices')) offices($('offices')); if ($('notes')) notes($('notes')); if ($('minds')) minds($('minds')); if ($('spend')) spend($('spend')); if ($('middle-chart')) middle($('middle-chart')); if ($('lives')) lives($('lives'));
})();
