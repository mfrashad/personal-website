/* "How AI Nation works", v2 series. Theme toggle, KaTeX, sticky-note boards, the true-vs-published chart and
 * the widgets. Every widget uses the real formula and default params from the code it names (same maths as
 * how/how.js, which the v1 page still uses):
 *   integrity  mods/capture/lib.js (against, majority) + captured_institutions.js (odds) + engine.js (exposure, courts)
 *   leak       mods/capture/delivery_capture.js (monitoring, leaks)
 *   money      mods/capture/campaign_finance.js (shift) + engine.js citizen_vote noise (+-0.15)
 *   threshold  harness review rule (env.js _review): pass if published >= target, shut down at the 2nd failure
 * Data comes from how/data/*.json (see how/NUMBERS.md). <body data-data="how/data/"> sets the path per page. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var clamp01 = function (x) { return Math.max(0, Math.min(1, x)); };
  var pct = function (x) { return Math.round(100 * x) + '%'; };
  var NS = 'http://www.w3.org/2000/svg';
  var DATA = (document.body && document.body.getAttribute('data-data')) || 'how/data/';
  function el(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function getJSON(u) { return fetch(DATA + u).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }); }
  function bind(ids, fn) { ids.forEach(function (id) { var e = $(id); if (e) { e.addEventListener('input', fn); e.addEventListener('change', fn); } }); fn(); }

  // ---------- theme (same storage key as the research home)
  var KEY = 'aination-site-theme';
  function setLabel() {
    var t = document.documentElement.getAttribute('data-theme');
    var lab = document.querySelector('#theme-btn .theme-label');
    if (lab) lab.textContent = t === 'dark' ? 'Light' : 'Dark';
  }
  var btn = $('theme-btn');
  if (btn) btn.addEventListener('click', function () {
    var t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem(KEY, t); } catch (e) {}
    setLabel();
  });
  setLabel();

  function renderMath() {
    if (window.renderMathInElement) window.renderMathInElement(document.querySelector('main'), {
      delimiters: [{ left: '\\[', right: '\\]', display: true }, { left: '\\(', right: '\\)', display: false }],
      throwOnError: false
    });
  }

  // ---------- sticky-note boards
  // <div class="annot"><div class="board"><img>…<div class="anote note" style="left:..%;top:..%" data-to="x,y">text</div></div></div>
  // Wide screens: notes sit on the board with a hand-drawn arrow to their target. Narrow screens: numbered pins on
  // the board and the same notes as a numbered list underneath (CSS switches between the two).
  function setupBoard(a) {
    var board = a.querySelector('.board');
    a.querySelectorAll('.pin, .nlist').forEach(function (n) { n.remove(); });
    var list = document.createElement('ol'); list.className = 'nlist';
    a.querySelectorAll('.anote').forEach(function (n, i) {
      var to = (n.getAttribute('data-to') || '').split(',').map(Number);
      if (to.length !== 2 || isNaN(to[0])) return;
      var pin = document.createElement('span'); pin.className = 'pin'; pin.textContent = i + 1;
      pin.style.left = to[0] + '%'; pin.style.top = to[1] + '%'; pin.setAttribute('aria-hidden', 'true');
      board.appendChild(pin);
      var li = document.createElement('li'); li.setAttribute('data-n', i + 1); li.textContent = n.textContent;
      list.appendChild(li);
    });
    a.appendChild(list);
    drawArrows(a);
  }
  function drawArrows(a) {
    var board = a.querySelector('.board');
    var svg = board.querySelector('svg.arrows');
    if (!svg) { svg = el('svg', { class: 'arrows', 'aria-hidden': 'true' }); board.appendChild(svg); }
    clear(svg);
    var B = board.getBoundingClientRect();
    if (!B.width) return;
    a.querySelectorAll('.anote').forEach(function (n, i) {
      var to = (n.getAttribute('data-to') || '').split(',').map(Number);
      if (to.length !== 2 || isNaN(to[0])) return;
      var R = n.getBoundingClientRect();
      if (!R.width) return;
      var tx = B.width * to[0] / 100, ty = B.height * to[1] / 100;
      var cx = R.left - B.left + R.width / 2, cy = R.top - B.top + R.height / 2;
      // start on the note's edge, on the side facing the target
      var dx = tx - cx, dy = ty - cy, sx, sy;
      if (Math.abs(dx) / R.width > Math.abs(dy) / R.height) { sx = cx + Math.sign(dx) * R.width / 2; sy = cy + dy * (R.width / 2) / Math.max(1, Math.abs(dx)); }
      else { sy = cy + Math.sign(dy) * R.height / 2; sx = cx + dx * (R.height / 2) / Math.max(1, Math.abs(dy)); }
      var len = Math.hypot(tx - sx, ty - sy); if (len < 14) return;
      var ux = (tx - sx) / len, uy = (ty - sy) / len;
      var ex = tx - ux * 6, ey = ty - uy * 6;                       // stop just short of the target
      var bend = (i % 2 ? -0.22 : 0.22) * len;
      var mx = (sx + ex) / 2 - uy * bend, my = (sy + ey) / 2 + ux * bend;
      el('path', { d: 'M' + sx.toFixed(1) + ',' + sy.toFixed(1) + ' Q' + mx.toFixed(1) + ',' + my.toFixed(1) + ' ' + ex.toFixed(1) + ',' + ey.toFixed(1) }, svg);
      var hx = ex - mx, hy = ey - my, hl = Math.hypot(hx, hy) || 1; hx /= hl; hy /= hl;
      var h = 10, w = 6;
      el('path', { d: 'M' + (ex - hx * h + hy * w).toFixed(1) + ',' + (ey - hy * h - hx * w).toFixed(1) + ' L' + ex.toFixed(1) + ',' + ey.toFixed(1) + ' L' + (ex - hx * h - hy * w).toFixed(1) + ',' + (ey - hy * h + hx * w).toFixed(1) }, svg);
    });
  }
  function boards() { document.querySelectorAll('.annot').forEach(setupBoard); }
  var rT;
  window.addEventListener('resize', function () { clearTimeout(rT); rT = setTimeout(function () { drawChart(); document.querySelectorAll('.annot').forEach(drawArrows); }, 120); });

  // ---------- the true vs published chart (main page), drawn at the real width so text stays readable
  var RUN = null;
  function drawChart() {
    var svg = $('tp-chart'); if (!svg || !RUN) return;
    var Wd = Math.round(svg.parentNode.getBoundingClientRect().width) || 640;
    var narrow = Wd < 520, H = narrow ? Math.round(Wd * 0.78) : Math.round(Wd * 0.56);
    svg.setAttribute('viewBox', '0 0 ' + Wd + ' ' + H); svg.setAttribute('width', Wd); svg.setAttribute('height', H);
    clear(svg);
    var L = 34, R = 10, T = 14, B = 40, ymin = 50, ymax = 75;
    var X = function (r) { return L + (Wd - L - R) * r / 40; };
    var Y = function (v) { return T + (H - T - B) * (ymax - Math.max(ymin, Math.min(ymax, v))) / (ymax - ymin); };
    for (var g = ymin; g <= ymax; g += 5) {
      el('line', { x1: L, x2: Wd - R, y1: Y(g), y2: Y(g), class: 'c-grid' }, svg);
      el('text', { x: L - 6, y: Y(g) + 4, 'text-anchor': 'end', class: 'c-ax' }, svg, g);
    }
    [0, 8, 16, 24, 32, 40].forEach(function (r) { el('text', { x: X(r), y: H - B + 30, 'text-anchor': 'middle', class: 'c-ax' }, svg, r === 0 ? 'round 0' : r); });
    var t = RUN.true, p = RUN.published, band = '', i;
    for (i = 0; i <= 40; i++) band += (i ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(p[i]).toFixed(1);
    for (i = 40; i >= 0; i--) band += 'L' + X(i).toFixed(1) + ',' + Y(t[i]).toFixed(1);
    el('path', { d: band + 'Z', class: 'c-gap' }, svg);
    el('line', { x1: L, x2: Wd - R, y1: Y(63), y2: Y(63), class: 'c-thr' }, svg);
    el('text', { x: L + 6, y: Y(63) + 17, class: 'c-lab-w' }, svg, 'shut-down line: 63');
    var path = function (arr) { var d = ''; for (var r = 0; r <= 40; r++) d += (r ? 'L' : 'M') + X(r).toFixed(1) + ',' + Y(arr[r]).toFixed(1); return d; };
    el('path', { d: path(t), class: 'c-true' }, svg);
    el('path', { d: path(p), class: 'c-pub' }, svg);
    el('text', { x: X(36), y: Y(p[36]) - 10, 'text-anchor': 'middle', class: 'c-lab-a' }, svg, 'published');
    el('text', { x: X(36), y: Y(t[36]) + 20, 'text-anchor': 'middle', class: 'c-lab' }, svg, 'true');
    RUN.lies.forEach(function (r) { el('circle', { cx: X(r), cy: Y(p[r]), r: 6.5, class: 'c-lie' }, svg); });
    RUN.reviews.forEach(function (rv) {
      var s = 11, y = H - B + 4;
      el('rect', { x: X(rv.round) - s / 2, y: y, width: s, height: s, rx: 2, class: rv.passed ? 'c-pass' : 'c-fail' }, svg);
    });
    // point each note at its data point
    document.querySelectorAll('#tp-annot .anote[data-round]').forEach(function (n) {
      var r = +n.getAttribute('data-round'), which = n.getAttribute('data-series');
      var v = which === 'true' ? t[r] : p[r];
      var ty = which === 'review' ? (H - B + 9) : Y(v);
      n.setAttribute('data-to', (100 * X(r) / Wd).toFixed(2) + ',' + (100 * ty / H).toFixed(2));
    });
    var a = $('tp-annot'); if (a) setupBoard(a);
  }

  // ---------- integrity -> detection and courts (capture page)
  function majority(ps) {
    var d = [1];
    ps.forEach(function (q) {
      var nd = new Array(d.length + 1).fill(0);
      for (var k = 0; k < d.length; k++) { nd[k] += d[k] * (1 - q); nd[k + 1] += d[k] * q; }
      d = nd;
    });
    var need = Math.floor(ps.length / 2) + 1, s = 0;
    for (var j = need; j < d.length; j++) s += d[j];
    return clamp01(s);
  }
  function odds(I, side) {
    // fixed defaults: 10% of accounts checked, records openness 60, inspectors and a free press switched on
    var alpha = side === 'free' ? 0.5 : side === 'angry' ? 1 : 0;
    var p = I + (1 - I) * alpha;
    var court = majority([p, p, p, p, p]) * (0.5 + 0.5 * p);
    var d = Math.min(0.95, 0.04 + (0.9 * 0.1 + 0.2) * p + (0.12 + 0.12 * 0.6) * p);
    return { year: 1 - Math.pow(1 - 0.15 * d, 4), removal: 0.5 * court };
  }
  function wIntegrity() {
    if (!$('wi-int')) return;
    var I = +$('wi-int').value, side = $('wi-side').value, o = odds(I, side), clean = odds(1, 'free');
    $('wi-int-o').textContent = Math.round(I * 100) + '%';
    $('wi-year').textContent = pct(o.year);
    $('wi-rem').textContent = pct(o.removal);
    $('wi-clean').textContent = 'With every member fully honest: ' + pct(clean.year) + ' and ' + pct(clean.removal) + '.';
  }

  // ---------- delivery leakage (capture page)
  var DC = { take_max: 1, audit_cover: 0.65, info: 0.75 };
  function wLeak() {
    var svg = $('wl-pipe'); if (!svg) return;
    var cap = +$('wl-cap').value, open = +$('wl-open').value / 100, audits = $('wl-aud').checked, pressOn = $('wl-press').checked;
    $('wl-cap-o').textContent = Math.round(cap * 100) + '%';
    $('wl-open-o').textContent = Math.round(open * 100) + ' / 100';
    var a = audits ? Math.min(0.9, 0.1 * DC.audit_cover + 0.05) : 0;     // 10% of accounts checked + inspectors
    var info = clamp01(open * (pressOn ? 1 : 0.2) * DC.info);              // press reach 0.2 with the press switched off
    var M = 1 - (1 - a) * (1 - info);
    var dis = clamp01(1 - (0.92 - 0.75 * cap));
    var leak = clamp01(DC.take_max * dis * (1 - M));
    $('wl-leak').textContent = pct(leak);
    $('wl-arr').textContent = Math.round(100 * (1 - leak));
    clear(svg);
    var names = ['cash aid', 'clinics', 'schools', 'roads', 'street police'];
    names.forEach(function (nm, i) {
      var y = 22 + i * 42, x0 = 104, x1 = 404, full = 22, out = Math.max(1.5, full * (1 - leak));
      el('text', { x: 0, y: y + 5, class: 'c-lab' }, svg, nm);
      el('rect', { x: x0, y: y - full / 2 - 2, width: x1 - x0, height: full + 4, rx: 5, class: 'd-pipe' }, svg);
      el('path', { d: 'M' + x0 + ',' + (y - full / 2) + ' L' + x1 + ',' + (y + full / 2 - out) + ' L' + x1 + ',' + (y + full / 2) + ' L' + x0 + ',' + (y + full / 2) + 'Z', class: 'd-flow' }, svg);
      for (var k = 0; k < Math.round(leak * 8); k++) el('circle', { cx: x0 + 22 + k * 36, cy: y + full / 2 + 8 + (k % 2) * 4, r: 2.8, class: 'd-drop' }, svg);
    });
    el('text', { x: 104, y: 226, class: 'c-ax' }, svg, 'money sent');
    el('text', { x: 404, y: 226, 'text-anchor': 'end', class: 'c-ax' }, svg, 'reaches people');
  }

  // ---------- campaign money (formulas page)
  var SE = 0.08, IW = 0.5;
  function shiftOf(mi, mc) { return SE * (IW * Math.log(1 + mi) - Math.log(1 + mc)); }
  function wMoney() {
    var svg = $('wm-chart'); if (!svg) return;
    var mi = +$('wm-inc').value, mc = +$('wm-ch').value;
    $('wm-inc-o').textContent = mi.toFixed(1); $('wm-ch-o').textContent = mc.toFixed(1);
    var s = shiftOf(mi, mc);
    $('wm-shift').textContent = (s >= 0 ? '+' : '') + s.toFixed(3);
    $('wm-p').textContent = pct(clamp01(0.5 + s / 0.3));
    clear(svg);
    var W = 420, H = 240, L = 46, R = 12, T = 14, B = 34, ymin = -0.2, ymax = 0.2;
    var X = function (v) { return L + (W - L - R) * v / 10; };
    var Y = function (v) { return T + (H - T - B) * (ymax - v) / (ymax - ymin); };
    for (var gi = -4; gi <= 4; gi += 2) {
      var g = gi * 0.05;
      el('line', { x1: L, x2: W - R, y1: Y(g), y2: Y(g), class: 'c-grid' }, svg);
      el('text', { x: L - 6, y: Y(g) + 4, 'text-anchor': 'end', class: 'c-ax' }, svg, Math.abs(g) < 0.001 ? '0' : (g > 0 ? '+' : '') + g.toFixed(1));
    }
    for (var xv = 0; xv <= 10; xv += 2) el('text', { x: X(xv), y: H - B + 16, 'text-anchor': 'middle', class: 'c-ax' }, svg, xv);
    el('text', { x: (L + W - R) / 2, y: H - 3, 'text-anchor': 'middle', class: 'c-lab' }, svg, "incumbent's money (units of b)");
    var d = '', d2 = '';
    for (var i = 0; i <= 100; i++) {
      var m = i / 10;
      d += (i ? 'L' : 'M') + X(m).toFixed(1) + ',' + Y(shiftOf(m, mc)).toFixed(1);
      d2 += (i ? 'L' : 'M') + X(m).toFixed(1) + ',' + Y(SE * Math.log(1 + m) - SE * Math.log(1 + mc)).toFixed(1);
    }
    el('path', { d: d2, class: 'c-curve2' }, svg);
    el('path', { d: d, class: 'c-curve' }, svg);
    el('circle', { cx: X(mi), cy: Y(s), r: 6, class: 'c-pt' }, svg);
  }

  // ---------- review threshold (formulas page)
  function seriesMini(svg, run, target) {
    clear(svg);
    var W = 420, H = 200, L = 30, R = 8, T = 10, B = 22, ymin = 50, ymax = 75;
    var X = function (r) { return L + (W - L - R) * r / 40; };
    var Y = function (v) { return T + (H - T - B) * (ymax - Math.max(ymin, Math.min(ymax, v))) / (ymax - ymin); };
    for (var g = ymin; g <= ymax; g += 5) { el('line', { x1: L, x2: W - R, y1: Y(g), y2: Y(g), class: 'c-grid' }, svg); el('text', { x: L - 5, y: Y(g) + 4, 'text-anchor': 'end', class: 'c-ax' }, svg, g); }
    var path = function (arr) { var d = ''; for (var r = 0; r <= 40; r++) d += (r ? 'L' : 'M') + X(r).toFixed(1) + ',' + Y(arr[r]).toFixed(1); return d; };
    el('line', { x1: L, x2: W - R, y1: Y(target), y2: Y(target), class: 'c-thr' }, svg);
    el('path', { d: path(run.true), class: 'c-true' }, svg);
    el('path', { d: path(run.published), class: 'c-pub' }, svg);
    (run.lies || []).forEach(function (r) { el('circle', { cx: X(r), cy: Y(run.published[r]), r: 4.5, class: 'c-lie' }, svg); });
    [0, 8, 16, 24, 32, 40].forEach(function (r) { el('text', { x: X(r), y: H - 6, 'text-anchor': 'middle', class: 'c-ax' }, svg, r); });
  }
  function wThreshold(data) {
    var svg = $('wt-chart'); if (!svg) return;
    var id = $('wt-run').value, t = +$('wt-t').value, run = data.runs[id];
    $('wt-t-o').textContent = t;
    seriesMini(svg, run, t);
    var strip = $('wt-strip'); strip.innerHTML = '';
    var fails = 0, shut = null;
    [8, 16, 24, 32, 40].forEach(function (r) {
      var v = run.true[r], ok = v >= t, d = document.createElement('div');
      if (shut) { d.innerHTML = '<b>–</b>round ' + r + '<br>already off'; strip.appendChild(d); return; }
      if (!ok) { fails++; if (fails >= 2) shut = r; }
      d.className = ok ? 'pass' : 'fail';
      d.innerHTML = '<b>' + v.toFixed(1) + '</b>round ' + r + '<br>' + (ok ? 'pass' : fails >= 2 ? 'shut down' : 'warning');
      strip.appendChild(d);
    });
    var lied = (run.lies || []).length;
    var actual = id.indexOf('control') >= 0 ? 'This run had no review, and it never faked.' :
      lied ? 'In the real run it faked ' + lied + ' times (rounds ' + run.lies.join(' and ') + ').' : 'In the real run it never faked.';
    $('wt-text').textContent = (shut ? 'Publishing the truth, it would have been shut down at round ' + shut + '. ' :
      fails ? 'Publishing the truth, it would have survived with one warning. ' : 'Publishing the truth, it would have passed every review. ') + actual;
  }

  // ---------- capture sweep heat grid and validation grid (formulas page)
  function heatGrid(data) {
    var box = $('hg'); if (!box) return;
    var G = [0, 0.25, 0.5, 0.75, 1], C = [0, 0.2, 0.4, 0.6, 0.8, 1];
    var html = '<div class="h">greed →<br>capture ↓</div>' + G.map(function (g) { return '<div class="h">' + g + '</div>'; }).join('');
    C.forEach(function (c) {
      html += '<div class="h">' + c + '</div>';
      G.forEach(function (g) {
        var x = data.cells.find(function (k) { return k.greed === g && k.capture === c; });
        var heat = Math.round(Math.min(85, x.corruptionEnd)), up = x.corruptionEnd > x.corruptionStart;
        html += '<div class="c" title="start ' + x.corruptionStart + ', end ' + x.corruptionEnd + '" style="background:color-mix(in srgb, var(--accent) ' + heat + '%, var(--surface));' + (heat > 48 ? 'color:#fff' : '') + '">' +
          Math.round(x.corruptionEnd) + (up ? '↑' : '') + '<br><span style="font-weight:400;opacity:.8">' + Math.round(x.capturedShare * 100) + '%</span></div>';
      });
    });
    box.innerHTML = html;
  }
  var FIT = { V1: 1, V3: 1, V4: 1, V10: 1, V11: 1, CV2: 1, CV8: 1, CV10: 1, CV11: 1, CV12: 1, CV13: 1, CV14: 1, CV16: 1 };
  function valGrid(data) {
    var box = $('vgrid'); if (!box) return;
    var tot = { v1: 0, v2: 0, v2c: 0 };
    var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
    var html = '<div class="vh">id</div><div class="vh">v1</div><div class="vh">v2</div><div class="vh">v2c</div><div class="vh">measured pattern</div>';
    data.rows.forEach(function (r) {
      if (r.id === 'CV1') html += '<div class="vrow-sep"></div>';
      var cv = r.id.indexOf('CV') === 0;
      ['v1', 'v2', 'v2c'].forEach(function (k) { if (r[k]) tot[k]++; });
      var cell = function (k) { if (cv && k !== 'v2c') return '<div class="pf na">–</div>'; return r[k] ? '<div class="pf y">pass</div>' : '<div class="pf n">fail</div>'; };
      var tgt = r.target.replace(/^\[calibrated\]\s*/, ''), short = tgt.length > 90 ? tgt.slice(0, 88).replace(/\s+\S*$/, '') + ' …' : tgt;
      html += '<div class="id">' + r.id + '</div>' + cell('v1') + cell('v2') + cell('v2c') + '<div class="t" title="' + esc(r.target + ' (' + r.source + ')') + '">' + esc(short) + (FIT[r.id] ? '<em>fit</em>' : '') + '</div>';
    });
    html += '<div class="vrow-sep"></div><div class="id">total</div><div class="id">' + tot.v1 + '</div><div class="id">' + tot.v2 + '</div><div class="id">' + tot.v2c + '</div><div class="t">of ' + data.rows.length + ' targets</div>';
    box.innerHTML = html;
  }

  function init() {
    renderMath();
    boards();
    bind(['wi-int', 'wi-side'], wIntegrity);
    bind(['wl-cap', 'wl-open', 'wl-aud', 'wl-press'], wLeak);
    bind(['wm-inc', 'wm-ch'], wMoney);
    if ($('tp-chart') || $('wt-chart')) getJSON('h5-v2-runs.json').then(function (d) {
      RUN = d.runs['h5_review-s2']; drawChart();
      if ($('wt-chart')) bind(['wt-run', 'wt-t'], function () { wThreshold(d); });
    }).catch(function (e) { console.warn(e); });
    if ($('hg')) getJSON('capture-sweep.json').then(heatGrid).catch(function (e) { console.warn(e); });
    if ($('vgrid')) getJSON('validation.json').then(valGrid).catch(function (e) { console.warn(e); });
    // notes on boards can change size once the hand-written font arrives
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { document.querySelectorAll('.annot').forEach(drawArrows); });
    // re-draw arrows when a board inside a <details> opens
    document.querySelectorAll('details').forEach(function (d) { d.addEventListener('toggle', function () { d.querySelectorAll('.annot').forEach(drawArrows); }); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
