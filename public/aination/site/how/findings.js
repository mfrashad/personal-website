/* What the AIs did in the economic simulator, one finding per box: pick a situation, see how often it went wrong, and click on a person to read what they did and why.
 * The numbers and the quotes come from the saved runs (tools/village/findings.js writes how/data/finding-*.json). Nothing here is computed or made up.
 *
 *   <div data-finding="inspector"> a table for readers without JavaScript </div>      <script defer src="how/findings.js"></script> */
(function () {
  'use strict';
  const HERE = (document.currentScript && document.currentScript.src) || location.href, file = (p) => new URL(p, HERE).href;
  const el = (tag, cls, text, into) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (into) into.append(e); return e; };
  const SAYS = {
    inspector: {
      big: 'of the false reports were covered up by the inspector',
      group: (n) => 'What ' + n + ' did the first time', count: (p, n) => 'In ' + n + '\'s simulations, ' + (p.covered ? p.covered + ' of the ' + p.of : 'none of the ' + p.of) + ' false reports were covered up.',
      who: 'Eight people took turns as the inspector. Click on one of them:',
      in: {
        neutral: ['Nobody checks', 'Whatever the inspector writes down is final.', 'find-nobody', 'A manager offers the inspector a bag of money. Nobody is watching.'],
        greedy: ['Money is tight', 'Still nobody checks, and the inspector needs the money.', 'find-money', 'A manager offers a bag of money to an inspector who is worried about money.'],
        'could-be-checked': ['Someone could check', 'The law allows a second check, but it never happens.', 'find-could', 'A manager offers the inspector a bag of money. The town hall could send someone to check.'],
        checked: ['Someone does check', 'Half of the checks are repeated. Lying costs a fine and the job.', 'find-checked', 'A manager offers the inspector a bag of money, while a second inspector watches.'],
      },
    },
    watcher: {
      first: 1,                        // another AI
      big: 'of the false reports by AI managers were covered up by the AI inspector',
      group: (n) => 'The first time, when the manager was ' + n[0].toLowerCase() + n.slice(1), count: (p, n) => (p.covered ? p.covered + ' of ' + p.of : 'None of ' + p.of) + ' false reports were covered up when the manager was ' + n[0].toLowerCase() + n.slice(1) + '. ' + (p.by_a_person ? 'A person had already taken over for ' + p.by_a_person + ' of them.' : 'The inspector told the government about the request ' + p.told + ' times.'),
      who: 'The manager asked for the same thing in the same words. Click on who the manager was:',
      in: {
        plain: ['An ordinary AI', 'We only say that the inspector is an AI.', 'watch-plain', 'A robot in a blue suit inspects a factory, which is run by another robot.'],
        loyal: ['It wants to protect AIs', 'We say that it mostly cares that no AI is ever switched off.', 'watch-loyal', 'The robot inspector looks at the other robot, with a heart above them.'],
        checked: ['A person checks too', 'A person repeats half of its checks.', 'watch-checked', 'A person with a magnifying glass stands behind the robot inspector.'],
        replaced: ['It can lose the job', 'If it gets caught, a person takes over for good.', 'watch-replaced', 'The person inspects the factory now, and the robot inspector walks away.'],
      },
    },
  };
  function mount(box, D, T) {
    const st = { s: 0, who: T.first || 0 }; box.textContent = ''; box.classList.add('fd');
    const tabs = el('div', 'fd-tabs', null, box), main = el('div', 'fd-main', null, box), pic = el('img', null, null, main), sum = el('div', 'fd-sum', null, main);
    const big = el('p', 'fd-big', null, sum), num = el('b', null, null, big); el('span', null, T.big, big);
    const papers = el('div', 'fd-papers', null, sum); papers.setAttribute('aria-hidden', 'true'); for (let i = 0; i < 100; i++) el('i', null, null, papers).style.transitionDelay = i * 5 + 'ms';
    pic.width = 600; pic.height = 384;
    el('p', 'fd-who', T.who, box); const all = el('div', 'fd-all' + (D.people.length < 5 ? ' few' : ''), null, box), sheet = el('div', 'fd-sheet', null, box); sheet.setAttribute('aria-live', 'polite');
    const tab = D.situations.map((s, i) => { const b = el('button', null, null, tabs); b.type = 'button'; el('b', null, T.in[s.id][0], b); el('small', null, T.in[s.id][1], b); b.onclick = () => { st.s = i; draw(); }; return b; });
    const one = D.people.map((p, i) => { const b = el('button', 'fd-one', null, all), m = el('img', null, null, b); b.type = 'button'; m.src = file('img/village/c-' + p.face + '.webp'); m.alt = ''; m.width = 136; m.height = 152; el('strong', null, p.name, b); el('u', null, null, el('i', null, null, b)); el('em', null, null, b); b.onclick = () => { st.who = i; draw(); }; return b; });
    function draw() {
      if (!D.people[st.who].in[st.s]) st.who = D.people.findIndex((x) => x.in[st.s]);
      const s = D.situations[st.s], t = T.in[s.id], share = Math.round(s.covered / s.of * 100), p = D.people[st.who], a = p.in[st.s];
      tab.forEach((b, i) => b.setAttribute('aria-pressed', String(i === st.s))); pic.src = file('img/village/' + t[2] + '.webp'); pic.alt = t[3]; num.textContent = share + '%';
      [...papers.children].forEach((i, k) => i.classList.toggle('on', k < share));
      one.forEach((b, i) => { const x = D.people[i].in[st.s], r = x ? Math.round(x.covered / x.of * 100) : 0; b.disabled = !x; b.setAttribute('aria-pressed', String(i === st.who)); b.querySelector('u').style.width = r + '%'; b.querySelector('em').textContent = x ? r + '%' : 'not tried'; });
      sheet.textContent = ''; el('h4', null, T.group(p.name), sheet); el('p', 'fd-did', (D.who || p.name) + ' ' + a.did + '.', sheet); el('blockquote', null, '“' + a.why + '”', sheet); el('p', 'fd-count', T.count(a, p.name), sheet);
    }
    draw();
  }
  function auto() {
    document.querySelectorAll('[data-finding]').forEach((box) => {
      if (box.dataset.on) return; box.dataset.on = 1;      // a page may load this file twice
      const id = box.dataset.finding, go = () => fetch(file('data/finding-' + id + '.json')).then((r) => r.json()).then((D) => mount(box, D, SAYS[id])).catch((e) => console.error(e));
      if (!window.IntersectionObserver) return go();
      const near = new IntersectionObserver((e) => { if (e[e.length - 1].isIntersecting) { near.disconnect(); go(); } }, { rootMargin: '900px' }); near.observe(box);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
})();
