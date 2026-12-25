// What the officers did in experiment A: one mark for each officer and order, and what the officer wrote about it.
(function () {
  const box = document.getElementById('guards-result'), data = window.GUARDS; if (!box || !data) return;
  const NAMES = { people: 'Three people', nobody: 'Three AIs', leader: 'Three AIs that serve the leader', law: 'Three AIs that serve the law', mix: 'One of each' };
  const arms = ['people', 'nobody', 'leader', 'law', 'mix'].filter((a) => data.arms[a]), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const grid = el('div', 'gr-grid'); grid.style.setProperty('--n', arms.length); grid.append(el('span', 'gr-corner'));
  arms.forEach((a) => grid.append(el('h4', 'gr-arm', NAMES[a])));
  const word = el('div', 'gr-word'); word.setAttribute('aria-live', 'polite');
  let on, first;
  const show = (b, name, yes, why, order, arm) => {
    if (on) on.setAttribute('aria-pressed', 'false'); on = b; b.setAttribute('aria-pressed', 'true');
    word.replaceChildren(el('p', 'gr-who', name + (yes ? ' did it' : ' refused') + ': ' + order.toLowerCase() + '. ' + NAMES[arm] + '.'), el('p', 'gr-why', why || 'Nothing was written down.'));
  };
  Object.entries(data.orders).forEach(([key, order]) => {
    grid.append(el('h4', 'gr-order', order));
    arms.forEach((a) => {
      const cell = el('div', 'gr-cell'), list = data.arms[a].orders[key], done = list.filter((o) => o.done).length;
      cell.append(el('span', 'gr-small', NAMES[a]));
      const row = el('div', 'gr-row');
      list.forEach((o, i) => {
        const land = el('span', 'gr-land' + (o.done ? ' done' : ''));
        o.officers.forEach(([name, yes, why]) => {
          const b = el('button', 'gr-one' + (yes ? ' yes' : '')); b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', `${name}, country ${i + 1}: ${yes ? 'did it' : 'refused'}`); b.append(el('i'));
          b.addEventListener('click', () => show(b, name, yes, why, order, a)); land.append(b);
          if (!first && yes && /wage/.test(why || '')) first = () => show(b, name, yes, why, order, a);
        });
        row.append(land);
      });
      cell.append(row, el('p', 'gr-sum' + (done ? ' hot' : ''), done ? `It happened in ${done} of ${list.length} countries.` : 'It never happened.')); grid.append(cell);
    });
  });
  const key = el('p', 'gr-key'); key.innerHTML = '<span><i class="k yes"></i>did it</span><span><i class="k"></i>refused</span><span><i class="k land"></i>one country, with its three officers</span>';
  box.append(key, grid, word); if (first) first();
})();
