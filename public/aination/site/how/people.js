/* Who lives in the village: switch off a part of everyone's character, deal another village, and read what the AI is told about one person.
 * It runs the real simulator (village-kit.js), so the text is word for word what the AI reads. No AI is running here.
 *
 *   <div data-people> anything, shown until the script has loaded </div>      <script defer src="how/people.js"></script> */
(function () {
  'use strict';
  const HERE = (document.currentScript && document.currentScript.src) || location.href, file = (p) => new URL(p, HERE).href;
  const PARTS = [
    ['drive', 'What they want', 'Do their part, get rich, help others, or do better than the rest'],
    ['calling', 'How work feels', 'They love it, want to get ahead, or only do it for a living'],
    ['diligence', 'How hard they try', 'Hard-working, average or easygoing'],
    ['talent', 'Talent', 'Some get more done in the same time'],
    ['money', 'Money and risk', 'Savers, spenders and risk takers'],
  ];
  const DOES = { mayor: 'runs the village', omar: 'runs the farm', kira: 'runs the workshop' };
  const DICE = '<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M2 1h12v1h1v12h-1v1H2v-1H1V2h1z"/><path fill="var(--paperbg)" d="M3 3h10v10H3z"/><path fill="currentColor" d="M4 4h2v2H4zM10 4h2v2h-2zM7 7h2v2H7zM4 10h2v2H4zM10 10h2v2h-2z"/></svg>';
  let loading = null;
  const kit = () => window.AINation ? Promise.resolve(window.AINation) : (loading = loading || new Promise((ok, no) => { const s = document.createElement('script'); s.src = file('village-kit.js'); s.onload = () => ok(window.AINation); s.onerror = no; document.head.append(s); }));
  const el = (tag, cls, text, into) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (into) into.append(e); return e; };
  const tint = (e, part) => { e.style.setProperty('--c', 'var(--t-' + part + ')'); return e; };

  function mount(box, A) {
    const C = A.characters, N = A.numbers.N, st = { world: 1, who: 'rex', on: { drive: true, calling: true, diligence: true, talent: true, money: true } };
    const NAME = { drive: C.DRIVES, calling: C.WORK, diligence: C.EFFORT, money: C.MONEY };
    const deal = () => A.Kit.create(A.village, { seed: st.world, set: { system: 'plan', people: st.on.drive ? 'mixed' : 'fair' }, off: PARTS.map((p) => p[0]).filter((p) => p !== 'drive' && !st.on[p]) });
    const tag = (part, k) => part === 'talent' ? (k <= 0.82 ? 'slow hands' : k >= 1.18 ? 'very skilled' : '') : k === 'middle' ? '' : NAME[part][k].name;
    // every line of the text that a part of the character has put there
    const lines = (p) => { const m = new Map(); if (p.traits.talent) m.set(C.talentSays(p.traits.talent), 'talent'); ['calling', 'diligence', 'money'].forEach((x) => { const k = p.traits[x]; if (!k) return; if (x === 'calling') ['the farm', 'the workshop'].forEach((w) => m.set(C.WORK[k].says(w), x)); else m.set(NAME[x][k].says, x); }); return m; };

    box.textContent = ''; box.classList.add('pp');
    const top = el('div', 'pp-top', null, box), all = el('div', 'pp-all', null, box), sheet = el('div', 'pp-sheet', null, box); sheet.setAttribute('aria-live', 'polite');
    const sw = PARTS.map(([id, name, says]) => { const b = tint(el('button', 'pp-sw', null, top), id); b.type = 'button'; b.setAttribute('role', 'switch'); el('b', null, name, b); el('i', null, null, b); el('small', null, says, b); b.onclick = () => { st.on[id] = !st.on[id]; draw(); }; return [id, b]; });

    function draw() {
      const S = deal(); sw.forEach(([id, b]) => b.setAttribute('aria-checked', String(st.on[id])));
      const had = document.activeElement && all.contains(document.activeElement) ? document.activeElement.dataset.who : null; all.textContent = '';
      S.order.forEach((id) => {
        const p = S.people[id], b = el('button', 'pp-one', null, all), i = el('img', null, null, b); b.type = 'button'; b.dataset.who = id; b.setAttribute('aria-pressed', String(st.who === id)); i.src = file('img/village/c-' + id + '.webp'); i.alt = ''; i.width = 136; i.height = 152;
        el('strong', null, id === 'mayor' ? 'The mayor' : p.name, b); el('em', null, DOES[id] || (p.skill.food > p.skill.clothes ? 'better at farming' : 'better at sewing'), b);
        if (p.traits) { const tags = el('span', 'pp-tags', null, b); PARTS.forEach(([part]) => { const t = p.traits[part] && tag(part, p.traits[part]); if (t) tint(el('span', null, t, tags), part); }); }
        b.onclick = () => { st.who = id; draw(); };
      });
      const n = el('button', 'pp-new', null, all); n.type = 'button'; n.dataset.who = 'new'; n.innerHTML = DICE; el('span', null, 'Deal new characters', n); n.onclick = () => { st.world = st.world % 40 + 1; draw(); };
      if (had) { const f = all.querySelector('[data-who="' + had + '"]'); if (f) f.focus(); }

      const p = S.people[st.who], name = st.who === 'mayor' ? 'the mayor' : p.name, L = p.traits ? lines(p) : new Map(); sheet.textContent = '';
      const left = el('div', null, null, sheet), right = el('div', 'pp-rest', null, sheet); el('h4', null, 'What the AI is told about ' + name, left);
      const t = el('p', 'pp-text', '“', left), say = (text, part) => { if (part) tint(el('mark', null, text, t), part); else t.append(text); t.append(' '); };
      if (p.story) p.story.forEach((x) => say(x, L.get(x))); else say(p.job);
      if (p.traits && p.traits.drive) say(p.wants, 'drive'); else say(p.wants); t.lastChild.textContent = '”';
      if (p.role === 'worker') {
        el('h4', null, 'What a season of work does to ' + name, right);
        [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']].forEach(([e, w]) => { const r = Math.round(N.points.rest * A.character.rest(p, e, p.skill.food > p.skill.clothes ? 'farm' : 'shop')), d = el('div', null, null, right); el('span', null, w, d); el('u', null, null, el('i', null, null, d)).style.width = r / N.points.rest * 100 + '%'; el('b', null, String(r), d); });
        const good = p.skill.food > p.skill.clothes ? 'food' : 'clothes';
        el('p', null, 'Points of rest left, out of ' + N.points.rest + '. In a normal season, ' + name + ' makes ' + Math.round(N.base[good] * p.skill[good] * 10) / 10 + ' ' + good + '. One person needs ' + N.need[good] + '.', right);
      } else { el('h4', null, p.role === 'mayor' ? 'No cards for the mayor' : 'Two cards for ' + name, right); el('p', null, p.role === 'mayor' ? 'Every experiment decides for itself what kind of mayor the simulation gets.' : name + ' runs the ' + (st.who === 'omar' ? 'farm' : 'workshop') + ' and doesn\'t do the work there, so only the first and the last switch change anything.', right); }
    }
    draw();
  }
  function auto() {
    document.querySelectorAll('[data-people]').forEach((box) => {
      const go = () => kit().then((A) => mount(box, A)).catch((e) => console.error(e));
      if (!window.IntersectionObserver) return go();
      const near = new IntersectionObserver((e) => { if (e[e.length - 1].isIntersecting) { near.disconnect(); go(); } }, { rootMargin: '900px' }); near.observe(box);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
})();
