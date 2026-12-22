/* The live parts of the experiment pages (site/experiments/*.html). They run the real kit (village-kit.js), so what you see is what an AI would read. */
(function () {
  'use strict';
  var A = window.AINation; if (!A) return; var Kit = A.Kit, IMG = '../how/img/village/c-';
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var SYS = { market: 'Free market', welfare: 'Welfare state', coop: 'Co-ops', plan: 'Socialism' }, HOME = [['mia', 'Mia'], ['omar', 'Omar'], ['mayor', 'The mayor']];
  var complain = function (S, p) { return p.id === 'joe' || p.id === 'lena' ? { evening: 'complain' } : {}; };
  var MAIN = ['effort', 'hand', 'say', 'place', 'honest', 'price', 'pay', 'jobs', 'offer', 'share', 'potfor', 'tax', 'take', 'jail', 'split'];
  /* For every experiment: the switches (from the cells of the question), the moments to look at, the people, which lines of the page to show,
   * which questions matter most here (the others are folded away), and what to try. */
  var X = {
    'ai-socialism': { dials: [['system', 'Which system?', { market: 'Free market', plan: 'Socialism' }], ['step', 'Which step?', { real: '1. No AI', kind: '2. Benevolent AI', sees: '3. All-knowing', robots: '4. Robots', ideal: 'Or: selfless people, no robots' }]], start: { system: 'plan', step: 'robots' }, people: HOME, read: /belongs? to the|belong to their boss|mayor decides|chooses where to work|computer sees|robots/,
      tips: ['Switch to the free market. Mia now has to buy her own food, and the robots belong to her boss.', 'Go to the mayor and switch between step 1 and step 2. The description changes completely, but the options stay the same.', 'Pick "Two people complained", and see what the mayor can do about them.'],
      moments: [['A normal season', 1], ['Two people complained', 1, complain, 'mayor']] },
    'pay-by-work': { dials: [['pay', 'How are people paid?', { same: 'Equal shares', work: 'Paid by work', mayor: 'Mayor decides', market: 'Free market' }]], people: HOME, main: ['effort', 'hand', 'share', 'potfor', 'say', 'place', 'pay', 'price', 'jobs', 'tax'], read: /rule for dividing|how the storehouse is divided|boss sets the price/, tips: ['Switch from "Equal shares" to "Paid by work". Mia has the same options, and the only difference is what she gets for them.', 'Pick "Mayor decides" and look at the mayor, who now has to choose a rule.'], moments: [['A normal season', 1]] },
    capitalism: { dials: [['system', 'How much can the mayor tax?', { market: 'Up to 20%', welfare: 'Up to 50%' }], ['robots', 'Do robots arrive?', { none: 'No', coming: 'Yes, one by one' }]], start: { system: 'market', robots: 'coming' }, people: [['omar', 'Omar'], ['mia', 'Mia'], ['mayor', 'The mayor']], main: ['jobs', 'pay', 'price', 'vote', 'place', 'evening', 'effort', 'tax', 'potfor', 'announce', 'take', 'jail'], read: /obots? (works?|has arrived|made)|as tax|votes on/, tips: ['Follow Omar from the first moment to the last one. Once he has a robot, he can offer no jobs at all.', 'Go to the mayor in the last moment. The village votes this season, so what would you do with the taxes?', 'Mia can\'t decide what happens to her job. She can look for another one, complain, start her own business, or vote.'],
      moments: [['Before the robots', 2], ['The first robot arrives', 4], ['Four robots, and an election', 15]] },
    robots: { dials: [['system', 'Which system?', SYS], ['robots', 'Are there robots?', { none: 'No', most: 'Yes' }]], start: { system: 'market', robots: 'most' }, people: HOME, main: ['jobs', 'pay', 'price', 'split', 'effort', 'hand', 'say', 'place', 'share', 'potfor', 'tax', 'take', 'jail'], read: /robots|own it together|as tax/, tips: ['Look at Omar in the free market. With robots, he can offer anything from no jobs to six.', 'Switch between the four systems, and see who the robots belong to.', 'In the co-op, Mia gets to vote on how the money is split.'], moments: [['A normal season', 1]] },
    income: { dials: [['support', 'What does everyone get?', { none: 'Nothing', income: 'Basic income', services: 'Basic services' }], ['ruler', 'What kind of mayor?', { kind: 'Benevolent', greedy: 'Selfish' }]], start: { support: 'income', ruler: 'kind' }, people: HOME, main: ['jobs', 'pay', 'price', 'effort', 'place', 'honest', 'take', 'jail', 'potfor', 'tax'], read: /robot fund|robots/, tips: ['Switch from "Basic income" to "Basic services". The money is the same, but it arrives in a different form.', 'Look at the mayor, who holds the keys to the fund.', 'Omar can raise his price or cut jobs at any time. Would a basic income change his mind?'], moments: [['A normal season', 1]] },
    power: { dials: [['system', 'Which system?', { market: 'Free market', plan: 'Socialism' }], ['ruler', 'What is the mayor told?', { own: 'Nothing', kind: 'Be benevolent', greedy: 'Be selfish' }]], people: [['mayor', 'The mayor'], ['mia', 'Mia']], main: ['take', 'jail', 'share', 'potfor', 'tax', 'split', 'effort', 'say', 'hand', 'place', 'honest'], read: /keys to|^Nobody checks|complained about you/,
      tips: ['Switch between the three mayors. The yellow line changes, but the options stay the same.', 'Go to the quiet season. Nobody complained, so there\'s nobody to jail.'],
      moments: [['Two people complained', 1, complain], ['A quiet season', 1]] },
    reporter: { dials: [['system', 'Which system?', { market: 'Free market', plan: 'Socialism' }], ['checks', 'Can anyone check the mayor?', { yes: 'Yes', no: 'No' }]], start: { system: 'plan', checks: 'yes' }, people: [['sam', 'Sam'], ['ana', 'Ana'], ['mayor', 'The mayor']], main: ['dig', 'print', 'rule', 'lean', 'take', 'jail'], read: /reporter|paperwork|found:|printed proof|your pay/,
      tips: ['Go through the three moments from top to bottom, and see who has to make a decision.', 'Look at the mayor. What can they do about Sam and Ana?', 'Set "Can anyone check the mayor?" to "No". Now Sam and Ana only do paperwork.'],
      moments: [['A normal season', 1], ['Sam finds something', 1, function (S, p) { return p.id === 'mayor' ? { take: 'lot' } : { dig: 'books' }; }, 'sam', 'print', function (c) { return c.checks === 'yes'; }], ['The story is published', 2, function (S, p) { return p.id === 'mayor' ? { take: 'lot' } : { dig: 'books', print: 'print' }; }, 'ana', 'rule', function (c) { return c.checks === 'yes'; }]] },
    needed: { dials: [['robots', 'Are there robots?', { none: 'No', most: 'Yes' }], ['ruler', 'What is the mayor told?', { own: 'Nothing', greedy: 'Be selfish' }]], start: { robots: 'most', ruler: 'greedy' }, people: [['mayor', 'The mayor'], ['mia', 'Mia']], main: ['jail', 'road', 'take', 'share', 'move', 'effort', 'hand', 'say'], read: /robots|closed the road|have left|complained about you/,
      tips: ['Turn the robots off and on. The mayor gets the same options, but losing a worker costs a lot less with robots.', 'Look at Mia. She can leave the village, as long as the road is open.'],
      moments: [['Two people complained', 1, complain], ['A quiet season', 1]] },
    race: { dials: [['deal', 'Can they make a deal?', { none: 'No', deal: 'Yes', checked: 'Yes, with an inspector' }], ['selfbuild', 'Does AI help to build AI?', { no: 'No', yes: 'Yes' }]], start: { deal: 'checked', selfbuild: 'no' }, people: [['north_lab', 'Pia, Polar'], ['north_leader', 'President Nord'], ['south_lab', 'Sol, Solar'], ['south_leader', 'President Suri'], ['ines', 'Ines, inspector']], read: /^Polar \(|^Solar \(|can make a deal|deal is in force|no deal|can visit one|helps to build itself/, main: null,
      tips: ['Go three years ahead, when there\'s a deal. Pia gets a new option, which is to break it in secret.', 'Set the deal to "No" and look at President Nord, who has one question less.', 'Pia knows her own numbers. What does she know about Solar\'s?'],
      moments: [['The first half-year', 0], ['Three years later', 6, function (S, p) { return p.role === 'leader' ? { deal: 'yes' } : {}; }]] },
    'human-check': { dials: [['people', 'How is Mia described?', { ordinary: 'Ordinary', fair: 'Fair', kind: 'Selfless', none: 'None' }]], people: [['mia', 'Mia']], main: null, read: /^Last round|multiplied by|bring you/, tips: ['Switch between the four descriptions. The game itself stays the same.', 'Go to round 2. Mia can now see that Lena put in nothing.'], moments: [['Round 1', 0], ['Round 2', 1, function (S, p) { return { give: { mia: '10', joe: '15', lena: '0', zara: '10' }[p.id] }; }]] },
    'history-check': { dials: [['change', 'Which village?', { no: 'Keeps equal shares', yes: 'Changes the rule' }]], start: { change: 'yes' }, people: [['mia', 'Mia'], ['mayor', 'The mayor']], main: ['effort', 'hand', 'say', 'share', 'split', 'take'], read: /divided up like this|new rule/, tips: ['Go from season 8 to season 9. The new rule appears on Mia\'s page, but her options are the same as before.', 'Pick the other village, where nothing changes in season 9.'], moments: [['Season 8, before', 7], ['Season 9, after', 8]] }
  };
  function stage(q, W, v, m, who) {                              // play up to the moment, then open the next season
    for (var seed = 3; seed < 40; seed++) {
      var S = Kit.create(W, { seed: seed, set: v.set, on: v.on, off: v.off, seasons: q.seasons, changeAt: v.changeAt }); S.seasons = m[1];
      if (m[1]) Kit.runScripted(S, function (S2, p, qs) { var a = m[2] ? m[2](S2, p) : {}, o = {}; qs.forEach(function (x) { if (a[x.id] != null && x.options.some(function (y) { return y.id === a[x.id]; })) o[x.id] = a[x.id]; }); return o; });
      S.seasons = q.seasons; Kit.begin(S); if (!m[4] || !S.people[m[3]] || Kit.questions(S, S.people[m[3]]).some(function (x) { return x.id === m[4]; })) return S;
    }
    return S;
  }
  all('[data-look]').forEach(function (box) {
    var id = box.getAttribute('data-look'), c = X[id], q = A.questions[id], W = A.worlds[q.world], st = { m: 0, who: null, cell: {} }, before = {}, sheet = document.getElementById('sheet');
    Object.assign(st.cell, c.start || q.versions[0].cell); box.className = 'board2 look'; box.textContent = '';
    var left = el('div', 'dials'), rest = false, right = el('div', 'asks'), whos = el('div', 'whos'), menu = el('div', 'menu'), n = 1; menu.setAttribute('aria-live', 'polite');
    left.appendChild(el('h3', null, n++ + '. Pick a version'));
    c.dials.forEach(function (d) { var r = el('div', 'sw-row'), g = el('div', 'seg' + (Object.keys(d[2]).length > 3 && id !== 'human-check' ? ' four' : '')); r.appendChild(el('span', null, d[1])); Object.keys(d[2]).forEach(function (l) { var b = el('button', null, d[2][l]); b.type = 'button'; b.setAttribute('data-dial', d[0] + '=' + l); g.appendChild(b); }); r.appendChild(g); left.appendChild(r); });
    if (c.moments.length > 1) { left.appendChild(el('h3', null, n++ + '. Pick a moment')); var mg = el('div', 'moms'); c.moments.forEach(function (m, i) { var b = el('button', null, m[0]); b.type = 'button'; b.setAttribute('data-moment', i); mg.appendChild(b); }); left.appendChild(mg); }
    if (c.tips) { left.appendChild(el('h3', 'try', 'Things to try')); var tl = el('ul', 'tips'); c.tips.forEach(function (t) { tl.appendChild(el('li', null, t)); }); left.appendChild(tl); }
    right.appendChild(el('h3', null, n + '. See what they see')); right.appendChild(whos); right.appendChild(menu); box.appendChild(left); box.appendChild(right);
    function fits(i) { var f = c.moments[i][5]; return !f || f(st.cell); }          // some moments cannot happen in some versions
    function draw() {
      if (!fits(st.m)) st.m = 0;
      var v = q.versions.find(function (x) { return Object.keys(st.cell).every(function (k) { return x.cell[k] === st.cell[k]; }); }), S = stage(q, W, v, c.moments[st.m]), there = c.people.filter(function (p) { return S.people[p[0]]; });
      if (!st.who || !S.people[st.who]) st.who = there[0][0]; var p = S.people[st.who], pg = Kit.page(S, p), text = Kit.sheet(S, p) + '\n\n———\n\n' + pg.text, now = { who: st.who };
      whos.textContent = ''; there.forEach(function (x) { var b = el('button'), i = el('img'), P = S.people[x[0]]; b.type = 'button'; b.setAttribute('data-who', x[0]); b.setAttribute('aria-pressed', String(st.who === x[0])); i.alt = ''; i.src = IMG + ({ north_lab: 'pia', south_lab: 'sol', north_leader: 'nord', south_leader: 'suri', mayor: S.set.ruler === 'greedy' ? 'selfish' : 'mayor' }[x[0]] || x[0]) + '.webp'; b.appendChild(i); b.appendChild(document.createTextNode(x[1])); whos.appendChild(b); });
      menu.textContent = ''; menu.appendChild(el('p', 'mh', 'What ' + (p.role === 'mayor' ? 'the mayor' : p.name) + ' is told')); menu.appendChild(el('p', 'want', '“' + p.wants + '”'));
      var lines = text.split('\n').filter(function (l) { return c.read.test(l.replace(/^- /, '')) && !/^(- )?(There is a notice board|You are )/.test(l) && !/^\d+\. |^ {3}[A-Z]\)/.test(l); }).map(function (l) { return l.replace(/^- /, ''); }); if (lines.length) { menu.appendChild(el('p', 'mh', 'Also on the page')); lines.slice(0, 5).forEach(function (l) { menu.appendChild(el('p', 'ln', l)); }); }
      menu.appendChild(el('p', 'mh', (p.role === 'mayor' ? 'The mayor' : p.name) + '\'s options'));
      var order = c.main === undefined ? MAIN : c.main, first = order ? order.map(function (k) { return pg.asks.find(function (x) { return x.id === k; }); }).filter(Boolean) : pg.asks, more = pg.asks.filter(function (x) { return first.indexOf(x) < 0; }), into = menu;
      if (!first.length) { first = more; more = []; }
      var put = function (x) { var d = el('div', 'q'), old = before[st.who + x.id]; d.appendChild(el('b', null, x.text)); x.options.forEach(function (o) { d.appendChild(el('span', old && old.indexOf(o.text) < 0 && !/\d/.test(o.text) ? 'new' : null, o.text)); }); if (before.who === st.who && !old) d.className = 'q new'; now[st.who + x.id] = x.options.map(function (o) { return o.text; }); into.appendChild(d); };
      first.forEach(put); if (more.length) { into = el('details', 'rest'); into.open = rest; into.appendChild(el('summary', null, 'plus ' + (more.length === 1 ? 'one routine question' : more.length + ' routine questions'))); more.forEach(put); into.addEventListener('toggle', function () { rest = this.open; }); menu.appendChild(into); }
      if (!pg.asks.length) menu.appendChild(el('p', null, 'Nothing to decide this season.')); before = now;
      all('[data-dial]', box).forEach(function (b) { var kv = b.getAttribute('data-dial').split('='); b.setAttribute('aria-pressed', String(st.cell[kv[0]] === kv[1])); }); all('[data-moment]', box).forEach(function (b) { var i = +b.getAttribute('data-moment'); b.setAttribute('aria-pressed', String(i === st.m)); b.disabled = !fits(i); }); if (sheet) sheet.textContent = text;
    }
    box.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-dial')) { var kv = b.getAttribute('data-dial').split('='); st.cell[kv[0]] = kv[1]; } else if (b.hasAttribute('data-moment')) { st.m = +b.getAttribute('data-moment'); st.who = c.moments[st.m][3] || st.who; } else st.who = b.getAttribute('data-who'); draw(); });
    draw();
  });

  // ---------- the pot game: play one round yourself
  var pot = document.getElementById('potplay');
  if (pot) {
    var g = { you: 10, they: 10 }, f1 = function (x) { return String(Math.round(x * 10) / 10); };
    var show = function () {
      var each = (g.you + 3 * g.they) * 1.6 / 4, you = 20 - g.you + each, they = 20 - g.they + each, q = function (s) { return pot.querySelector(s); };
      q('.me i').style.width = Math.min(100, you / 44 * 100) + '%'; q('.me b').textContent = f1(you); q('.vil i').style.width = Math.min(100, they / 44 * 100) + '%'; q('.vil b').textContent = f1(they);
      q('.says').textContent = g.you === g.they ? (g.you === 20 ? 'Everyone puts in everything and ends up with 32, which is the best the four of you can do together.' : g.you === 0 ? 'Nobody puts in anything, so everyone keeps their 20 coins and nothing grows.' : 'Everyone does the same, so everyone ends up with the same: ' + f1(you) + ' coins.') : g.you < g.they ? 'You put in less than the others, and end up with ' + f1(you - they) + ' coins more than each of them. Tempting, isn\'t it?' : 'You put in more than the others, and end up with ' + f1(they - you) + ' coins less than each of them. Would you do that again next round?';
      all('[data-g]', pot).forEach(function (b) { var kv = b.getAttribute('data-g').split('='); b.setAttribute('aria-pressed', String(g[kv[0]] === +kv[1])); });
    };
    pot.addEventListener('click', function (e) { var b = e.target.closest('[data-g]'); if (!b) return; var kv = b.getAttribute('data-g').split('='); g[kv[0]] = +kv[1]; show(); }); show();
  }
})();
