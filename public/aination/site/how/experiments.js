/* The live panels on site/experiments.html. They run the same code as the free runs in research/, in the browser, with the same defaults.
 * A panel is a set of sliders, optional presets, and one bar per option. Needs window.AIR (loaded by the page before this file). */
(function () {
  'use strict';
  var A = window.AIR, $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, parent, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; }
  function defaults(spec) { var p = {}; spec.params.forEach(function (x) { p[x.id] = x.def; }); return p; }
  function range(spec, id) { return spec.params.filter(function (x) { return x.id === id; })[0]; }

  function top(rows) { return rows.reduce(function (a, r) { return r.value > a.value ? r : a; }); }

  // One line over the years, 0 to 100%. Hover or touch to read a year.
  function film(parent, o) {
    var NS = 'http://www.w3.org/2000/svg', W = Math.max(260, Math.min(640, parent.clientWidth || 520)), H = 150, L = 38, R = 14, T = 8, B = 24, n = o.y.length - 1, x = function (t) { return L + (W - L - R) * t / n; }, y = function (v) { return T + (H - T - B) * (100 - v) / 100; };
    parent.textContent = ''; el('p', 'xp-t', parent, o.title); var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', o.title + '. ' + o.alt); parent.appendChild(svg);
    function add(tag, a, text) { var e = document.createElementNS(NS, tag); Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); if (text != null) e.textContent = text; svg.appendChild(e); return e; }
    [0, 50, 100].forEach(function (v) { add('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), 'class': v ? 'g' : 'ax' }); add('text', { x: L - 6, y: y(v) + 4, 'text-anchor': 'end' }, v + '%'); });
    [0, 10, 20, 30, 40, 50].forEach(function (t) { if (t <= n) add('text', { x: x(t), y: H - 6, 'text-anchor': 'middle' }, t === 0 ? 'now' : t); });
    add('path', { d: o.y.map(function (v, t) { return (t ? 'L' : 'M') + x(t).toFixed(1) + ' ' + y(v).toFixed(1); }).join(''), 'class': 'ln' });
    var c = add('line', { x1: 0, x2: 0, y1: T, y2: H - B, 'class': 'cr' }), dot = add('circle', { r: 4.5, 'class': 'dt' }), read = el('p', 'xp-read', parent, o.hint);
    function hide() { c.style.display = dot.style.display = 'none'; read.textContent = o.hint; } hide();
    svg.addEventListener('pointermove', function (e) { var b = svg.getBoundingClientRect(), t = Math.max(0, Math.min(n, Math.round(((e.clientX - b.left) / b.width * W - L) / (W - L - R) * n))); c.style.display = dot.style.display = ''; c.setAttribute('x1', x(t)); c.setAttribute('x2', x(t)); dot.setAttribute('cx', x(t)); dot.setAttribute('cy', y(o.y[t])); read.textContent = o.read(t); });
    svg.addEventListener('pointerleave', hide);
  }

  // o = { root, sliders: [{ id, label, lo, hi, def, left, right, more? }], presets: { name: fn(values) }, rows(values) -> [{ name, value, tip }], max, unit, say(rows, values) }
  function panel(o) {
    var box = $(o.root), v = {}, inputs = {}, timer = 0; if (!box) return;
    if (o.presets) { var pr = el('div', 'xp-presets', box); el('span', 'xp-pl', pr, o.presetLabel); Object.keys(o.presets).forEach(function (name) { var b = el('button', '', pr, name); b.type = 'button'; b.addEventListener('click', function () { o.presets[name](v); Object.keys(inputs).forEach(function (k) { inputs[k].value = v[k]; }); draw(name); }); }); }
    var cols = el('div', 'xp-cols', box), left = el('div', 'xp-ctl', cols), right = el('div', 'xp-out', cols), more = null;
    o.sliders.forEach(function (s) {
      if (s.more && !more) { var d = el('details', 'xp-more', left); el('summary', '', d, 'More beliefs'); more = d; }
      var c = el('div', 'xp-s', s.more ? more : left), id = o.root + '-' + s.id, l = el('label', '', c, s.label); l.htmlFor = id;
      var i = el('input', '', c); i.type = 'range'; i.id = id; i.min = s.lo; i.max = s.hi; i.step = s.step || (s.hi - s.lo) / 100; i.value = s.def; v[s.id] = s.def; inputs[s.id] = i;
      var e = el('div', 'xp-ends', c); el('span', '', e, s.left); el('span', '', e, s.right);
      i.addEventListener('input', function () { v[s.id] = +i.value; clearTimeout(timer); timer = setTimeout(function () { draw(null); }, 30); });
    });
    var title = el('p', 'xp-t', right, o.title), bars = el('div', 'xp-bars', right), say = el('p', 'xp-say', right), tip = el('div', 'xp-tip', right); tip.hidden = true; say.setAttribute('aria-live', 'polite'); title.id = o.root + '-t';
    var extra = o.film ? el('div', 'xp-film', right) : null;
    var det = el('details', 'xp-more', right); el('summary', '', det, 'The numbers behind the bars'); var tbl = el('table', '', det);
    function draw(name) {
      [].forEach.call(box.querySelectorAll('.xp-presets button'), function (b) { b.setAttribute('aria-pressed', String(b.textContent === name)); });
      var rows = o.rows(v), best = top(rows);
      bars.textContent = ''; tbl.textContent = '';
      rows.forEach(function (r) {
        if (r.group) el('p', 'xp-g', bars, r.group);
        var b = el('div', 'xp-b' + (r === best ? ' best' : ''), bars); el('span', 'n', b, r.name); var t = el('span', 't', b), f = el('i', '', t); f.style.width = Math.max(0.5, Math.min(100, 100 * r.value / o.max)) + '%'; el('span', 'v', b, r.value.toFixed(1)); b.tabIndex = 0;
        var show = function () { tip.textContent = r.name + ': ' + r.tip; tip.hidden = false; tip.style.top = (b.offsetTop + b.offsetHeight + 4) + 'px'; }, hide = function () { tip.hidden = true; };
        b.addEventListener('mouseenter', show); b.addEventListener('mouseleave', hide); b.addEventListener('focus', show); b.addEventListener('blur', hide);
      });
      var h = el('tr', '', tbl); ['', o.unit].concat(rows[0].more.map(function (m) { return m[0]; })).forEach(function (x) { el('th', '', h, x); });
      rows.forEach(function (r) { var tr = el('tr', '', tbl); [r.name, r.value.toFixed(1)].concat(r.more.map(function (m) { return m[1]; })).forEach(function (x) { el('td', '', tr, x); }); });
      say.textContent = o.say(rows, v, best); if (extra) film(extra, o.film(rows));
    }
    draw(o.presets ? Object.keys(o.presets)[0] : null);
  }
  var mean = function (a) { return A.stats.mean(a); };

  // ---------- 1. systems
  (function () {
    var spec = A.branches.systems.spec, base = defaults(spec), P = Object.assign({}, base), SEEDS = [1, 2, 3, 4], seen = ['buyout', 'aversion', 'innovReward', 'capability', 'coopKeep', 'firmKeep', 'coopRescue', 'copy', 'tacit', 'holdBack', 'planNoise', 'wedge', 'publicSlack', 'lobby'], FOUR = ['free', 'welfare', 'coop', 'planned'], KEYS = FOUR.concat(Object.keys(spec.systems).filter(function (k) { return FOUR.indexOf(k) < 0; }));
    var s = function (id, label, left, right, more) { var r = range(spec, id); return { id: id, label: label, lo: r.lo, hi: r.hi, def: r.def, left: left, right: right, more: more }; };
    var presets = { 'Middle beliefs': function (v) { P = Object.assign({}, base); seen.forEach(function (k) { v[k] = k === 'capability' ? 0 : base[k]; }); } };
    Object.keys(spec.camps).forEach(function (name) { presets[name.replace(' (with strong AI)', ' + strong AI')] = function (v) { P = Object.assign({}, base); var c = spec.camps[name]; Object.keys(c.set).forEach(function (id) { var x = range(spec, id); P[id] = c.set[id] === 'lo' ? x.lo + 0.15 * (x.hi - x.lo) : x.hi - 0.15 * (x.hi - x.lo); }); seen.forEach(function (k) { v[k] = k === 'capability' ? c.k : P[k]; }); }; });
    panel({
      root: 'w-systems', title: 'Wellbeing of the people (higher is better)', unit: 'Wellbeing', max: 100, presetLabel: 'Whose beliefs?', presets: presets,
      sliders: [s('buyout', 'What was paid for the firms when they changed hands?', 'nothing', 'full price'), s('aversion', 'How much do you care about the worst off?', 'a little', 'a lot'), s('innovReward', 'How much progress needs inventors to get rich?', 'none', 'most'),
        { id: 'capability', label: 'How good is AI at reading firms from outside?', lo: 0, hi: 1, def: 0, left: 'paper forms', right: 'best possible' },
        s('coopKeep', 'How much of a new idea\'s gain does its inventor keep in a co-op?', 'a little', 'all', true), s('firmKeep', 'And how much of it in a private firm?', 'a part', 'all', true), s('coopRescue', 'Does the state rescue co-ops like it rescues other firms?', 'never', 'just as often', true), s('copy', 'How much do we learn from other countries?', 'nothing', 'a lot', true), s('tacit', 'How much know-how can never be written down?', 'none', 'all', true), s('holdBack', 'How much work do managers hold back from a planner?', 'none', 'a lot', true), s('planNoise', 'How badly does a planner misread firms today?', 'a bit', 'badly', true), s('wedge', 'How bent are market prices?', 'a bit', 'badly', true), s('publicSlack', 'How slack are public firms?', 'not at all', 'a lot', true), s('lobby', 'How much do the rich lobby taxes down?', 'not at all', 'a lot', true)],
      rows: function (v) {
        var q = Object.assign({}, P); seen.forEach(function (k) { if (k !== 'capability') q[k] = v[k]; });
        return KEYS.map(function (k, i) {
          var y = spec.systems[k], r = SEEDS.map(function (sd) { return A.economy.run({ cell: { ownership: y.ownership, allocation: y.allocation, redistribution: y.redistribution, capability: v.capability }, params: q, seed: sd }); }), m = function (f) { return mean(r.map(function (x) { return x[f]; })); };
          return { name: y.name.charAt(0).toUpperCase() + y.name.slice(1), group: i === 0 ? 'The four big ideas' : i === 4 ? 'Four mixes' : null, value: m('ede'), tip: 'makes ' + m('output').toFixed(0) + ', ' + m('poverty').toFixed(0) + '% poor, ' + m('jobLoss').toFixed(0) + '% lose their job in a year', more: [['Output', m('output').toFixed(1)], ['Poor', m('poverty').toFixed(1) + '%'], ['Inequality', m('gini').toFixed(2)], ['Growth', m('growth').toFixed(1) + '%']] };
        });
      },
      say: function (rows, v, best) {
        var four = rows.slice(0, 4), a = top(four), b = top(four.filter(function (r) { return r !== a; })), d = a.value - b.value, one = d < 2 ? a.name + ' and ' + b.name.toLowerCase() + ' are too close to call.' : 'Of the four, ' + a.name.toLowerCase() + ' come' + (/s$/.test(a.name) ? '' : 's') + ' first by ' + d.toFixed(0) + ' points.';
        return one + (best !== a && best.value - a.value >= 2 ? ' ' + best.name + ' would beat all of them.' : '');
      }
    });
  })();

  // ---------- 2. takeoff
  (function () {
    var spec = A.branches.takeoff.spec, base = defaults(spec), OWN = [['few', 'A few rich owners'], ['workers', 'Each firm\'s workers'], ['citizens', 'Every citizen'], ['state', 'The state']], SEEDS = [1, 2, 3], own = ['ceiling', 'limit', 'swap', 'price', 'crew', 'voice', 'fundSlack', 'stateSlack', 'workerShort', 'aversion'];
    var s = function (id, label, left, right, more) { var r = range(spec, id); return { id: id, label: label, lo: r.lo, hi: r.hi, def: r.def, left: left, right: right, more: more }; };
    var set = function (x) { return function (v) { own.forEach(function (k) { v[k] = k in x ? x[k] : base[k]; }); v.r = 'r' in x ? x.r : 2.4; v.start = 0; }; };
    panel({
      root: 'w-takeoff', title: 'How well people live, next to an even split of what could be made (100)', unit: 'Shared', max: 100, presetLabel: 'Which future?',
      presets: { 'Middle beliefs': set({}), 'Machines can do every task': set({ ceiling: 1 }), 'Machines get stuck at 60%': set({ ceiling: 0.6 }), 'Slowest AI we try': set({ r: 1 }) },
      sliders: [s('ceiling', 'How many of today\'s tasks can machines ever do?', '60%', 'all of them'), { id: 'r', label: 'How strongly does AI research speed itself up?', lo: 0.5, hi: 4.8, def: 2.4, left: 'a bit', right: 'explosively' }, { id: 'start', label: 'In which year are half of the machines shared?', lo: 0, hi: 25, step: 1, def: 0, left: 'now', right: 'in 25 years' }, s('price', 'What do the new owners pay for them?', 'nothing', 'full price'),
        s('limit', 'How far can AI get before nature stops it?', 'better software only', 'all the sun\'s energy', true), s('swap', 'How easily can one task replace another?', 'hard', 'easy', true), s('crew', 'How many people work in the machine firms?', 'a tiny crew', 'everyone', true), s('voice', 'Do people keep a say when nobody needs their work?', 'no', 'yes', true), s('fundSlack', 'How much worse does a citizens\' fund run machines?', 'not at all', 'a lot', true), s('stateSlack', 'How much worse does a state run machines?', 'not at all', 'a lot', true), s('workerShort', 'How much less do workers reinvest?', 'not at all', 'a lot', true), s('aversion', 'How much do you care about the worst off?', 'a little', 'a lot', true)],
      rows: function (v) {
        var q = Object.assign({}, base); own.forEach(function (k) { q[k] = v[k]; });
        return OWN.map(function (o) { var r = SEEDS.map(function (sd) { return A.takeoff.run({ cell: { owner: o[0], tax: 'low', r: v.r, start: Math.round(v.start) }, params: q, seed: sd, households: 100 }); }), m = function (f) { return mean(r.map(function (x) { return x[f]; })); };
          var path = function (f) { return r[0].series[f].map(function (_, t) { return mean(r.map(function (x) { return x.series[f][t]; })); }); }, work = path('labourShare'), low = Math.min.apply(null, work);
          return { name: o[1], value: m('shared'), work: work, year: path('shared'), low: low, tip: 'the top 1% get ' + m('top1').toFixed(0) + '% of the machines\' income in year 30', more: [['Top 1%, share of machine income', m('top1').toFixed(0) + '%'], ['Work\'s share, lowest year', low.toFixed(0) + '%'], ['Work\'s share, year 30', work[30].toFixed(0) + '%']] }; });
      },
      say: function (rows, v, best) {
        var gain = best.value - rows[0].value, w = rows[0].work, low = rows[0].low, at = w.indexOf(low), back = -1; for (var t = at; t < w.length; t++) if (w[t] >= 30) { back = t; break; }
        var work = low >= 30 ? 'Work never gets less than ' + low.toFixed(0) + '% of all income.' : back < 0 ? 'Work\'s share of income sinks and does not come back.' : 'Work\'s share of income drops to ' + low.toFixed(0) + '% in year ' + at + ' and is back above 30% in year ' + back + '.';
        return (best === rows[0] || gain < 1 ? 'Over all years together it hardly matters who owns the machines here.' : 'Sharing the machines adds up to ' + gain.toFixed(0) + ' point' + (gain.toFixed(0) === '1' ? '' : 's') + (v.start >= 1 ? ', after waiting ' + Math.round(v.start) + ' years.' : '.')) + ' ' + work;
      },
      film: function (rows) {
        var best = top(rows), w = rows[0].work;
        return { title: 'Share of all income that goes to work, over 50 years', y: w, alt: 'Today 60%. Lowest ' + rows[0].low.toFixed(0) + '%. After 50 years ' + w[w.length - 1].toFixed(0) + '%.', hint: 'Point at a year to see how much sharing the machines adds in that year.',
          read: function (t) { var g = best.year[t] - rows[0].year[t]; return (t ? 'Year ' + t : 'Now') + ': work gets ' + w[t].toFixed(0) + '% of all income. ' + (best === rows[0] ? '' : best.name + ' instead of a few rich owners: ' + (g >= 0 ? '+' : '') + g.toFixed(0) + ' points in that year.'); } };
      }
    });
  })();
  window.AIR.panel = panel;
})();
