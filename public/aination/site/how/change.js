/* The theory of change: how a simulation could end up in a real law. Small packets travel along the arrows, and every step can be opened to
 * see how far we are and what has to go right. The lines are drawn between the cards wherever those end up, so the same code works on a phone.
 *
 *   <div data-change> anything, shown until the script has loaded </div>      <script defer src="how/change.js"></script>
 *   data-voice="i" says "I" instead of "we" (for the case study on mfrashad.com) */
(function () {
  'use strict';
  const HERE = (document.currentScript && document.currentScript.src) || location.href, file = (p) => new URL(p, HERE).href;
  const STEPS = [
    ['try', 'toc-try', 'We simulate a new rule', 'in an economy where every person is an AI', 'The economic simulator and eleven experiments are built. So far, we have only run small pilot simulations with real AIs.', 'The AIs have to behave enough like people. The first two experiments check exactly that, and the others only count if they pass.', ['../experiments/human-check.html', 'The first check']],
    ['data', 'toc-data', 'Research and data', 'for the people who decide', 'The code is public, and so is the first draft of our report. It has no results in it yet.', 'What we find has to hold up in many simulations, with different AIs and different wording. Other researchers also have to check it, and no economist has done that yet.', ['../detailed.html', 'Read the draft']],
    ['video', 'pub-video', 'Videos and explainers', 'for everyone else', 'One interactive explainer is finished. The videos come after the full runs, so that they can show what really happened.', 'They have to be fun enough to finish watching, and still make it clear that it’s only a simulation.', ['../bread.html', 'Try the explainer']],
    ['deciders', 'toc-deciders', 'Decision-makers', 'know which rules look promising', 'There are no results to show them yet, so we haven’t started.', 'They have to use it as a reason to look closer. A simulation can show which ideas deserve a real trial, but it can’t replace one.'],
    ['public', 'toc-people', 'The public', 'knows what’s at stake, and cares', 'I already make videos about topics like this, for about 30,000 followers.', 'A lot more people have to care than the ones who follow me. Studies also find that stories only change what people think by a bit, so it takes more than a few good videos.', ['../medium.html#plan', 'Why we think it can work']],
    ['will', 'toc-will', 'Political will', 'the government knows what to do, and voters want it', 'This part isn’t up to us. We can make it easier, but voters and governments have to do it.', 'Enough people have to want it at the same time, and keep wanting it for long enough. Some of them will prefer the rules as they are, and that gets worse once they’ve got rich from them.'],
    ['goal', 'toc-goal', 'An economy that works for everyone after AI', 'and a government that does too', 'Nobody knows yet which rules would get us there. We’re not campaigning for capitalism or socialism, and we’ll publish what we find even if it’s not what we hoped for.', 'The rules have to work in a real country, with millions of real people. That takes real trials, and research by a lot of other people.'],
  ];
  const BANDS = ['what we do', 'what it could lead to', 'the goal'];
  // the arrows: from, to, what travels along it, when it starts, and where it leaves and arrives in the wide and in the narrow layout ([side, how far along it])
  const LINES = [
    ['try', 'data', 'doc', 0, ['r', .4], ['l', .5], ['b', .25], ['t', .5]],
    ['try', 'video', 'play', 0, ['r', .6], ['l', .5], ['b', .75], ['t', .5]],
    ['data', 'deciders', 'doc', 1, ['r', .5], ['l', .5], ['b', .5], ['t', .5]],
    ['video', 'public', 'play', 1, ['r', .5], ['l', .5], ['b', .5], ['t', .5]],
    ['public', 'deciders', 'vote', 2, ['t', .5], ['b', .5], ['l', .3], ['r', .3]],
    ['deciders', 'will', 'law', 3, ['r', .5], ['l', .4], ['b', .5], ['t', .25]],
    ['public', 'will', 'vote', 3, ['r', .5], ['l', .6], ['b', .5], ['t', .75]],
    ['will', 'goal', 'law', 4, ['r', .5], ['l', .5], ['b', .5], ['t', .5]],
  ];
  const px = (rows, pal) => '<svg viewBox="0 0 ' + rows[0].length + ' ' + rows.length + '" shape-rendering="crispEdges">' + rows.map((r, y) => r.split('').map((c, x) => pal[c] ? '<rect x="' + x + '" y="' + y + '" width="1.02" height="1.02" fill="' + pal[c] + '"/>' : '').join('')).join('') + '</svg>';
  const INK = { k: '#2a1e16', w: '#fffdf6', g: '#a59d8c', r: '#d8402f', b: '#2f63c9', y: '#e8b23a' };
  const ICON = {
    doc: px(['.kkkkkkk..', '.kwwwwwkk.', '.kwggwwwk.', '.kwwwwwwk.', '.kwggggwk.', '.kwwwwwwk.', '.kwgggwwk.', '.kwwwwwwk.', '.kkkkkkkk.'], INK),
    play: px(['kkkkkkkkkk', 'krrrrrrrrk', 'krrrwrrrrk', 'krrrwwrrrk', 'krrrwwwrrk', 'krrrwwrrrk', 'krrrwrrrrk', 'krrrrrrrrk', 'kkkkkkkkkk'], INK),
    vote: px(['..........', 'kkkkkkkkkk', 'kwwwwwwwwk', 'kwwwwwbbwk', 'kwbwwbbwwk', 'kwbbbbwwwk', 'kwwbbwwwwk', 'kwwwwwwwwk', 'kkkkkkkkkk'], INK),
    law: px(['.kkkkkkkk.', '.kwwwwwwk.', '.kwggggwk.', '.kwwwwwwk.', '.kwgggwwk.', '.kwwwyywk.', '.kwwwyywk.', '.kkkkrkrk.', '.....r.r..'], INK),
  };
  const EACH = 1.75, GO = 1.15, GAP = .32, LAST = 2.2, ALL = EACH * 5 + LAST; // seconds: one phase, one packet's trip, between two packets, the pause at the end
  const el = (tag, cls, text, into) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (into) into.append(e); return e; };
  const SVG = 'http://www.w3.org/2000/svg', sv = (tag, at, into) => { const e = document.createElementNS(SVG, tag); Object.keys(at).forEach((k) => e.setAttribute(k, at[k])); into.append(e); return e; };
  const alone = (t) => t.replace(/\bWe’re\b/g, 'I’m').replace(/\bwe’re\b/g, 'I’m').replace(/\b[Ww]e\b/g, 'I').replace(/\bour\b/g, 'my').replace(/\bto us\b/g, 'to me');

  function mount(box) {
    const say = box.dataset.voice === 'i' ? alone : (t) => t, calm = matchMedia('(prefers-reduced-motion: reduce)');
    box.textContent = ''; box.classList.add('tc');
    const map = el('div', 'tc-map', null, box), svg = sv('svg', { class: 'tc-lines', 'aria-hidden': 'true' }, map), more = el('div', 'tc-more', null, box); more.setAttribute('aria-live', 'polite');
    map.setAttribute('role', 'group'); map.setAttribute('aria-label', 'The steps from a simulation to an economy that works for everyone');
    BANDS.forEach((b, i) => el('div', 'tc-band b' + (i + 1), null, map).append(el('span', null, say(b))));
    const node = {};
    STEPS.forEach((s) => {
      const b = el('button', 'tc-n n-' + s[0], null, map), i = el('img', null, null, b), t = el('span', null, null, b); b.type = 'button'; i.src = file('img/village/' + s[1] + '.webp'); i.alt = ''; i.width = 400; i.height = 304;
      el('b', null, say(s[2]), t); el('small', null, say(s[3]), t); b.onclick = () => { open(s[0]); if (more.getBoundingClientRect().bottom > innerHeight) more.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); }; node[s[0]] = b;
    });
    const votes = el('span', 'tc-votes', 'votes and pressure', map);
    const lines = LINES.map((l) => ({ l, path: sv('path', { class: 'ln' + (l[3] > 1 || l[1] === 'deciders' || l[1] === 'public' ? ' far' : '') }, svg), tip: sv('path', { class: 'tip' }, svg), pk: [0, 1, 2].map(() => { const p = el('i', 'tc-pk', null, map); p.innerHTML = ICON[l[2]]; return p; }), len: 0 }));

    function open(id) {
      const s = STEPS.find((x) => x[0] === id); Object.keys(node).forEach((k) => node[k].setAttribute('aria-pressed', String(k === id)));
      more.textContent = ''; el('h4', null, say(s[2]), more);
      [['So far', s[4]], ['What has to go right', s[5]]].forEach(([h, t], i) => { const p = el('p', null, null, more); el('b', null, say(h), p); p.append(say(t)); if (!i && s[6]) { p.append(' '); const a = el('a', null, say(s[6][1]) + ' →', p); a.href = file(s[6][0]); } });
    }
    // where a line touches a card
    function at(b, how) { const [side, f] = how, x = b.offsetLeft, y = b.offsetTop, w = b.offsetWidth, h = b.offsetHeight; return side === 'r' ? [x + w, y + h * f, 1, 0] : side === 'l' ? [x, y + h * f, -1, 0] : side === 't' ? [x + w * f, y, 0, -1] : [x + w * f, y + h, 0, 1]; }
    function draw() {
      const wide = getComputedStyle(map).getPropertyValue('--wide').trim() === '1', r = (n) => Math.round(n * 10) / 10;
      svg.setAttribute('viewBox', '0 0 ' + map.clientWidth + ' ' + map.clientHeight); svg.setAttribute('width', map.clientWidth); svg.setAttribute('height', map.clientHeight);
      lines.forEach((o) => {
        const a = at(node[o.l[0]], o.l[wide ? 4 : 6]), z = at(node[o.l[1]], o.l[wide ? 5 : 7]), tip = 7;
        if (!wide && a[2] === 0 && z[2] === 0 && Math.abs(a[0] - z[0]) < 12) a[0] = z[0]; if (a[2] !== 0 && Math.abs(a[1] - z[1]) < 12) z[1] = a[1]; if (wide && a[3] && z[3]) z[0] = a[0];
        const ex = z[0] + z[2] * (tip + 1), ey = z[1] + z[3] * (tip + 1), d = a[2] ? Math.abs(ex - a[0]) * .55 : Math.abs(ey - a[1]) * .55;
        o.path.setAttribute('d', 'M' + r(a[0]) + ' ' + r(a[1]) + 'C' + [a[0] + a[2] * d, a[1] + a[3] * d, ex + z[2] * d, ey + z[3] * d, ex, ey].map(r).join(' '));
        const nx = z[3] * 5, ny = z[2] * 5; o.tip.setAttribute('d', 'M' + [z[0] + z[2], z[1] + z[3]].map(r).join(' ') + 'L' + [ex + nx, ey + ny].map(r).join(' ') + 'L' + [ex - nx, ey - ny].map(r).join(' ') + 'z'); o.len = o.path.getTotalLength();
      });
      votes.style.left = (node.public.offsetLeft + node.public.offsetWidth / 2 + 18) + 'px'; votes.style.top = (node.deciders.offsetTop + node.deciders.offsetHeight + (node.public.offsetTop - node.deciders.offsetTop - node.deciders.offsetHeight) / 2) + 'px';
      if (calm.matches) show(null);
    }
    const put = (p, o, k, on) => { const q = o.path.getPointAtLength(o.len * k); p.style.transform = 'translate(' + (q.x - 11).toFixed(1) + 'px,' + (q.y - 10).toFixed(1) + 'px)'; p.style.opacity = on; };
    // null: everything stands still, with one packet in the middle of every arrow
    function show(t) {
      lines.forEach((o) => o.pk.forEach((p, i) => { if (t == null) return put(p, o, .5, i ? 0 : 1); const short = o.len < 90, k = (t - o.l[3] * EACH - .1 - i * (short ? GAP * 1.6 : GAP)) / GO; if (k <= 0 || k >= 1 || (short && i > 1)) { p.style.opacity = 0; return; } put(p, o, k * k * (3 - 2 * k), Math.min(1, k * 6, (1 - k) * 6)); }));
      const lit = { try: 0, data: 1, video: 1, deciders: 2, public: 2, will: 4, goal: 5 };
      Object.keys(node).forEach((k) => { const from = lit[k] * EACH - (lit[k] ? .45 : 0), to = k === 'goal' ? ALL : from + EACH * (k === 'deciders' || k === 'public' ? 1.9 : 1); node[k].classList.toggle('lit', t != null && t >= from && t < to); });
    }
    let seen = false, t = 0, last = 0, raf = 0;
    const tick = (now) => { raf = 0; if (!seen || calm.matches || document.hidden) { last = 0; return; } if (last) t = (t + Math.min(.1, (now - last) / 1000)) % ALL; last = now; show(t); raf = requestAnimationFrame(tick); };
    const wake = () => { if (calm.matches) { show(null); return; } if (seen && !raf) raf = requestAnimationFrame(tick); };
    open('try'); draw();
    new ResizeObserver(draw).observe(map); if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
    new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; wake(); }, { threshold: .1 }).observe(map);
    document.addEventListener('visibilitychange', wake); if (calm.addEventListener) calm.addEventListener('change', wake);
  }
  const start = () => document.querySelectorAll('[data-change]').forEach((b) => { if (!b.dataset.ready) { b.dataset.ready = '1'; mount(b); } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
}());
