/*
 * The moving picture on every card that links to site/bread.html: one farm, and four ways to divide the bread, one after the other.
 *   <div class="bl" data-breadloop><img ...><span class="bl-cap"><b>...</b><span>...</span></span></div>
 * The farm, the people and the loaves come from bread.js, and the numbers from bread-math.js, so the card can't disagree with the page.
 * It only moves while it's on screen. Without JavaScript, or for people who asked for less motion, the still picture stays.
 */
(function () {
  'use strict';
  const here = document.currentScript.src, file = (p) => new URL(p, here).href;
  const FOUR = ['mia', 'joe', 'lena', 'tomas'], TAX = 0.25, HOLD = 2.6, W = 208, H = 116, OFF = 232;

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

  /* what happens in each system: who works, how the loaves travel, and what everyone has at the end */
  function systems() {
    const M = window.BreadMath, cap = M.owner(M.WAGE), wel = M.welfare(TAX, 'tomas'), co = M.coop('same'), soc = M.store('same', [], false);
    const paid = (from, get, who) => who.map((p) => [from, p, get[p]]);
    return [
      { name: 'Capitalism', says: 'The owner pays everyone a wage and keeps the rest.', farm: 'the owner’s farm', owner: true, work: FOUR, get: cap.get,
        steps: [[['field', 'omar', cap.made]], paid('omar', cap.get, FOUR)] },
      { name: 'The welfare state', says: 'There’s still an owner, but a tax helps people who can’t work.', farm: 'the owner’s farm', owner: true, ill: 'tomas', work: FOUR.filter((p) => p !== 'tomas'), get: wel.get,
        steps: [[['field', 'omar', wel.made]], paid('omar', wel.before, FOUR)], then: [M.FIVE.map((p) => [p, 'pot', wel.before[p] * TAX]), M.FIVE.map((p) => ['pot', p, wel.got[p], 0.7])] },
      { name: 'Market socialism', says: 'The workers own the farm and divide the bread themselves.', farm: 'the workers’ farm', away: true, work: FOUR, get: Object.assign({ omar: 0 }, co.get),
        steps: [[['field', 'heap', co.made]], paid('heap', co.get, FOUR)] },
      { name: 'Socialism', says: 'The farm belongs to everyone, and everyone gets the same.', farm: 'everyone’s farm', work: M.FIVE, get: soc.get,
        steps: [[['field', 'heap', soc.made]], paid('heap', soc.get, M.FIVE)] }
    ];
  }

  function scene(box) {
    const B = window.Bread, st = new B.Stage(box, { w: W, h: H, road: B.ROAD, seed: 5 }); B.farm(st);
    st.pile('field', 130, 46, { endless: true, hide: true }); st.pile('heap', 66, 76, { cols: 5 }); st.pile('pot', 66, 74, { cols: 5 });
    FOUR.forEach((p, i) => st.person(p, 16 + i * 36, 98, { label: false })); st.person('omar', 170, 98, { label: false });
    st.seen = false; return st;
  }
  function dress(st, y) {
    const o = st.who.omar; o.tier = y.owner ? 2 : 1; o.rich = !!y.owner;
    FOUR.forEach((p) => { const w = st.who[p], ill = p === y.ill; w.pose = ill ? 'slump' : 'stand'; w.bub = ill ? 'tear' : null; });
    st.tag('farm', 34, 5, y.farm, 'own'); st.tag('owner', 170, 100, y.owner ? 'the owner' : '', ''); st.tag('tax', null, null, '', 'tax');
  }
  function moods(st, y) { FOUR.forEach((p) => st.mood(p, y.get[p])); st.who.omar.expr = y.get.omar >= 3 ? 'happy' : 'neutral'; st.dirty = true; }
  /* the end of one system, without the way there */
  function settle(st, y) { st.stop(); dress(st, y); st.all(Object.assign({ heap: 0, pot: 0 }, y.get)); const o = st.who.omar; o.x = o.tx = y.away ? OFF : o.hx; moods(st, y); }

  function play(st, y, next) {
    const B = window.Bread, o = st.who.omar; dress(st, y); st.all({ heap: 0, pot: 0, omar: 0, mia: 0, joe: 0, lena: 0, tomas: 0 });
    Object.keys(st.who).forEach((p) => { st.who[p].expr = p === y.ill ? 'sad' : 'neutral'; });
    if (y.away) st.go('omar', OFF, 98); else if (!y.work.includes('omar')) st.go('omar', o.hx, o.hy);
    const over = () => { moods(st, y); st.after(HOLD, next); };
    let left = y.work.length;
    y.work.forEach((p) => st.go(p, B.SPOT[p][0], B.SPOT[p][1], () => { const w = st.who[p]; w.busy = true; st.after(0.8, () => { w.busy = false; if (!--left) share(); }); }));
    function share() {
      y.work.forEach((p) => { const w = st.who[p]; st.go(p, w.hx, w.hy); });
      if (!y.then) { st.run(y.steps, y.get, over); return; }
      st.run(y.steps, null, () => st.after(0.6, () => { st.tag('tax', 66, 44, 'a tax', 'tax'); st.run(y.then, y.get, over); }));
    }
  }

  function el(tag, cls, text, parent) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.append(e); return e; }
  function start(root) {
    const all = systems(), box = el('div', 'bl-pic'), cap = root.querySelector('.bl-cap'); root.prepend(box); const st = scene(box);
    cap.textContent = ''; cap.setAttribute('aria-hidden', 'true'); box.setAttribute('aria-hidden', 'true');
    const ticks = el('span', 'bl-ticks', null, cap); all.forEach(() => el('i', null, null, ticks)); const name = el('b', null, null, cap), says = el('span', null, null, cap);
    function tell(i) { name.textContent = all[i].name; says.textContent = all[i].says; [...ticks.children].forEach((t, k) => t.classList.toggle('is-now', k === i)); }
    function go(i) { tell(i); play(st, all[i], () => go((i + 1) % all.length)); }
    tell(0); settle(st, all[0]); st.after(HOLD, () => go(1)); root.classList.add('is-on');
    new IntersectionObserver((e) => { st.seen = e[e.length - 1].isIntersecting; }, { threshold: 0.2 }).observe(box);
  }

  window.BreadLoop = { loadAll, systems, scene, settle };   // tools/village/bread-thumb.html
  function init() {
    if (!window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.querySelectorAll('[data-breadloop]').forEach((root) => {
      const near = new IntersectionObserver((e) => { if (!e[e.length - 1].isIntersecting) return; near.disconnect(); loadAll().then(() => start(root)).catch(() => {}); }, { rootMargin: '900px' });
      near.observe(root);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* Short silent loops, <video data-loop>: they play while somebody can see them, and stay a picture for whoever prefers less motion. */
(function () {
  'use strict';
  const all = document.querySelectorAll('video[data-loop]');
  if (!all.length || !window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const eye = new IntersectionObserver((seen) => seen.forEach((s) => { if (s.isIntersecting) s.target.play().catch(() => {}); else s.target.pause(); }), { threshold: 0.2 });
  all.forEach((v) => eye.observe(v));
})();
