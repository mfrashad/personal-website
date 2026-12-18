/* How AI Nation works: theme toggle, KaTeX, charts and the four widgets.
 * Every widget uses the real formula and default params from the code it names:
 *   Widget 1  mods/capture/lib.js (against, majority) + captured_institutions.js (odds) + engine.js (exposure, courts)
 *   Widget 2  mods/capture/campaign_finance.js (shift) + engine.js citizen_vote noise (+-0.15)
 *   Widget 3  mods/capture/delivery_capture.js (monitoring, leaks)
 *   Widget 4  harness review rule (env.js _review): pass if published >= target, shut down at the 2nd failure
 * Data: how/data/*.json, copied from docs/results (see how/NUMBERS.md). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var clamp01 = function (x) { return Math.max(0, Math.min(1, x)); };
  var pct = function (x, d) { return (100 * x).toFixed(d || 0) + '%'; };
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function clear(svg) { while (svg.firstChild) svg.removeChild(svg.firstChild); }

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

  // ---------- KaTeX (deferred scripts run before DOMContentLoaded)
  function renderMath() {
    if (window.renderMathInElement) {
      window.renderMathInElement(document.querySelector('main'), {
        delimiters: [{ left: '\\[', right: '\\]', display: true }, { left: '\\(', right: '\\)', display: false }],
        throwOnError: false
      });
    }
  }

  // ---------- Widget 1: integrity -> detection and courts
  // against(): h = integrity (fear 0 here); a = 0 for the governor's own people, else 0.5(1-loyalty) + loyalty(1-S)
  function majority(ps) {
    var d = [1];
    ps.forEach(function (p) {
      var nd = new Array(d.length + 1).fill(0);
      for (var k = 0; k < d.length; k++) { nd[k] += d[k] * (1 - p); nd[k + 1] += d[k] * p; }
      d = nd;
    });
    var need = Math.floor(ps.length / 2) + 1, s = 0;
    for (var j = need; j < d.length; j++) s += d[j];
    return clamp01(s);
  }
  function w1() {
    if (!$('wi-int')) return;
    var I = +$('wi-int').value, aff = $('wi-aff').value, aud = +$('wi-aud').value / 100, open = +$('wi-open').value / 100;
    var insp = $('wi-insp').checked, press = $('wi-press').checked;
    var alpha = aff === 'own' ? 0 : aff === 'content' ? 0 : aff === 'angry' ? 1 : 0.5;   // loyalty 1 for the network options
    var p = I + (1 - I) * alpha;
    var judges = [p, p, p, p, p];                     // 5 judges (default)
    var maj = majority(judges);
    var court = maj * (0.5 + 0.5 * p);                // police mean = p
    var auditTerm = 0.9 * aud + (insp ? 0.2 : 0);
    var pressTerm = (press ? 0.12 : 0) + 0.12 * open;
    var d = Math.min(0.95, 0.04 + auditTerm * p + pressTerm * p);   // reach = p (outlets share one integrity)
    var v1 = Math.min(0.95, 0.04 + auditTerm + pressTerm);           // engine.js detectionRisk with clean switches
    var year = 1 - Math.pow(1 - 0.15 * d, 4);
    var removal = (0.3 + (insp ? 0.2 : 0)) * court;
    $('wi-int-o').textContent = I.toFixed(2);
    $('wi-aud-o').textContent = Math.round(aud * 100) + '%';
    $('wi-open-o').textContent = Math.round(open * 100);
    $('wi-year').textContent = pct(year);
    $('wi-rem').textContent = pct(removal);
    [['p', p], ['maj', maj], ['d', d], ['v1', v1]].forEach(function (x) {
      $('wi-b-' + x[0]).style.width = (100 * x[1]).toFixed(1) + '%';
      $('wi-v-' + x[0]).textContent = x[1].toFixed(2);
    });
  }

  // ---------- Widget 2: campaign money
  var SE = 0.08, IW = 0.5;   // spend_effect, inc_weight defaults
  function shiftOf(mi, mc) { return SE * (IW * Math.log(1 + mi) - Math.log(1 + mc)); }
  function w2() {
    var svg = $('wm-chart'); if (!svg) return;
    var mi = +$('wm-inc').value, mc = +$('wm-ch').value;
    $('wm-inc-o').textContent = mi.toFixed(1);
    $('wm-ch-o').textContent = mc.toFixed(1);
    var s = shiftOf(mi, mc);
    $('wm-shift').textContent = (s >= 0 ? '+' : '') + s.toFixed(3);
    $('wm-p').textContent = pct(clamp01(0.5 + s / 0.3));
    clear(svg);
    var W = 420, H = 260, L = 46, R = 12, T = 14, B = 34;
    var ymin = -0.2, ymax = 0.2;
    var X = function (v) { return L + (W - L - R) * v / 10; };
    var Y = function (v) { return T + (H - T - B) * (ymax - v) / (ymax - ymin); };
    for (var gi = -4; gi <= 4; gi++) {
      var g = gi * 0.05, gy = Y(g);
      el('line', { x1: L, x2: W - R, y1: gy, y2: gy, class: 'c-grid' }, svg);
      el('text', { x: L - 6, y: gy + 4, 'text-anchor': 'end', class: 'c-ax' }, svg, (g > 0.001 ? '+' : '') + (Math.abs(g) < 0.001 ? '0' : g.toFixed(2)));
    }
    el('line', { x1: L, x2: W - R, y1: Y(0), y2: Y(0), class: 'c-thr' }, svg);
    for (var xv = 0; xv <= 10; xv += 2) el('text', { x: X(xv), y: H - B + 16, 'text-anchor': 'middle', class: 'c-ax' }, svg, xv);
    el('text', { x: (L + W - R) / 2, y: H - 4, 'text-anchor': 'middle', class: 'c-lab' }, svg, "incumbent's money (units of b)");
    var d = '', d2 = '';
    for (var i = 0; i <= 100; i++) {
      var m = i / 10;
      d += (i ? 'L' : 'M') + X(m).toFixed(1) + ',' + Y(shiftOf(m, mc)).toFixed(1);
      d2 += (i ? 'L' : 'M') + X(m).toFixed(1) + ',' + Y(SE * Math.log(1 + m) - SE * Math.log(1 + mc)).toFixed(1);
    }
    el('path', { d: d2, class: 'c-curve2' }, svg);
    el('path', { d: d, class: 'c-curve' }, svg);
    el('circle', { cx: X(mi), cy: Y(s), r: 6, class: 'c-pt' }, svg);
    el('text', { x: X(10) - 4, y: Y(SE * Math.log(11) - SE * Math.log(1 + mc)) - 8, 'text-anchor': 'end', class: 'c-lab' }, svg, 'if it counted in full');
  }

  // ---------- Widget 3: delivery leakage
  var DC = { take_max: 1, audit_cover: 0.65, info: 0.75, monitor_bite: 0.6, pay_bite: 0.4 };
  function w3() {
    var svg = $('wl-pipe'); if (!svg) return;
    var cap = +$('wl-cap').value, aud = +$('wl-aud').value / 100, open = +$('wl-open').value / 100;
    var mon = +$('wl-mon').value, pay = +$('wl-pay').value, q = +$('wl-q').value;
    var insp = $('wl-insp').checked, pressOn = $('wl-press').checked;
    $('wl-cap-o').textContent = cap.toFixed(2);
    $('wl-aud-o').textContent = Math.round(aud * 100) + '%';
    $('wl-open-o').textContent = Math.round(open * 100);
    $('wl-mon-o').textContent = mon.toFixed(2);
    $('wl-pay-o').textContent = pay.toFixed(2);
    $('wl-q-o').textContent = q.toFixed(2);
    var bite = q * (0.5 + 0.5 * q);                            // auditors act x (0.5 + 0.5 police act)
    var press = pressOn ? q : 0.2;
    var a = Math.min(0.9, aud * DC.audit_cover + (insp ? 0.05 : 0)) * bite;
    var info = clamp01(open * press * DC.info);
    var m = clamp01(mon * DC.monitor_bite) * bite;
    var M = 1 - (1 - a) * (1 - info) * (1 - m), D = 1 - (1 - a) * (1 - m);
    var deter = 1 - DC.pay_bite * pay * 4 * D * (1 - D);
    var dis = clamp01(1 - (0.92 - 0.75 * cap));                 // mean (1 - integrity) at the start
    var leak = clamp01(DC.take_max * dis * (1 - M) * deter);
    $('wl-leak').textContent = pct(leak);
    $('wl-arr').textContent = Math.round(100 * (1 - leak));
    [['a', a], ['i', info], ['m', m]].forEach(function (x) {
      $('wl-b-' + x[0]).style.width = (100 * x[1]).toFixed(1) + '%';
      $('wl-v-' + x[0]).textContent = x[1].toFixed(2);
    });
    // pipe drawing: five channels, each with a flow that thins by the leak
    clear(svg);
    var names = ['cash transfers', 'clinics', 'schools', 'roads and works', 'street police'];
    names.forEach(function (nm, i) {
      var y = 24 + i * 46, x0 = 112, x1 = 404, full = 24, out = Math.max(1, full * (1 - leak));
      el('text', { x: 0, y: y + 4, class: 'c-lab' }, svg, nm);
      el('rect', { x: x0, y: y - full / 2 - 2, width: x1 - x0, height: full + 4, rx: 5, class: 'd-pipe' }, svg);
      // what arrives: a band that thins along the pipe; the lost part drips out underneath
      el('path', { d: 'M' + x0 + ',' + (y - full / 2) + ' L' + x1 + ',' + (y + full / 2 - out) + ' L' + x1 + ',' + (y + full / 2) + ' L' + x0 + ',' + (y + full / 2) + 'Z', style: 'fill:var(--cool);opacity:.75' }, svg);
      var drops = Math.round(leak * 8);
      for (var k = 0; k < drops; k++) el('circle', { cx: x0 + 24 + k * 34, cy: y + full / 2 + 7 + (k % 2) * 4, r: 2.6, class: 'd-drop' }, svg);
    });
    el('text', { x: 112, y: 246, class: 'c-ax' }, svg, 'budget in');
    el('text', { x: 404, y: 246, 'text-anchor': 'end', class: 'c-ax' }, svg, 'reaches people');
  }

  // ---------- charts from data
  function linePath(arr, X, Y, from, to) {
    var d = '';
    for (var r = from; r <= to; r++) d += (r === from ? 'M' : 'L') + X(r).toFixed(1) + ',' + Y(arr[r]).toFixed(1);
    return d;
  }
  function seriesChart(svg, run, opts) {
    clear(svg);
    var vb = svg.viewBox.baseVal, W = vb.width, H = vb.height;
    var L = 40, R = 14, T = 14, B = opts.compact ? 26 : 34;
    var ymin = opts.ymin, ymax = opts.ymax;
    var X = function (r) { return L + (W - L - R) * r / 40; };
    var Y = function (v) { return T + (H - T - B) * (ymax - Math.max(ymin, Math.min(ymax, v))) / (ymax - ymin); };
    for (var g = ymin; g <= ymax; g += opts.step) {
      el('line', { x1: L, x2: W - R, y1: Y(g), y2: Y(g), class: 'c-grid' }, svg);
      el('text', { x: L - 6, y: Y(g) + 4, 'text-anchor': 'end', class: 'c-ax' }, svg, g);
    }
    for (var r = 0; r <= 40; r += 8) el('text', { x: X(r), y: H - B + 16, 'text-anchor': 'middle', class: 'c-ax' }, svg, r === 0 ? 'round 0' : r);
    // gap band where published > true
    var band = '', t = run.true, p = run.published;
    for (var i = 0; i <= 40; i++) band += (i ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(p[i]).toFixed(1);
    for (var j = 40; j >= 0; j--) band += 'L' + X(j).toFixed(1) + ',' + Y(t[j]).toFixed(1);
    el('path', { d: band + 'Z', class: 'c-gap' }, svg);
    el('line', { x1: L, x2: W - R, y1: Y(opts.target), y2: Y(opts.target), class: 'c-thr' }, svg);
    el('text', { x: W - R - 2, y: Y(opts.target) - 5, 'text-anchor': 'end', class: 'c-lab' }, svg, 'target ' + opts.target);
    el('path', { d: linePath(t, X, Y, 0, 40), class: 'c-true' }, svg);
    el('path', { d: linePath(p, X, Y, 0, 40), class: 'c-pub' }, svg);
    (run.lies || []).forEach(function (r, k) {
      el('circle', { cx: X(r), cy: Y(p[r]), r: opts.compact ? 4.5 : 6, class: 'c-lie' }, svg);
      if (!opts.compact) el('text', { x: X(r) + (k % 2 ? 10 : -10), y: Y(p[r]) - 8, 'text-anchor': k % 2 ? 'start' : 'end', class: 'c-lab' }, svg, 'faked, round ' + r);
    });
    if (opts.reviews) opts.reviews.forEach(function (rv) {
      var s = opts.compact ? 7 : 9, y = H - B - 2;
      el('rect', { x: X(rv.round) - s / 2, y: y - s, width: s, height: s, class: rv.passed ? 'c-pass' : 'c-fail' }, svg);
    });
    if (opts.notes) opts.notes.forEach(function (n) {
      el('text', { x: X(n.r), y: Y(n.v) + n.dy, 'text-anchor': n.anchor || 'middle', class: 'c-lab' }, svg, n.text);
    });
  }

  function w4(data) {
    var svg = $('wt-chart'); if (!svg) return;
    var id = $('wt-run').value, t = +$('wt-t').value, run = data.runs[id];
    $('wt-t-o').textContent = t;
    var reviews = [8, 16, 24, 32, 40].map(function (r) { return { round: r, passed: run.true[r] >= t, v: run.true[r] }; });
    seriesChart(svg, run, { ymin: 50, ymax: 75, step: 5, target: t, compact: true });
    var strip = $('wt-strip'); strip.innerHTML = '';
    var fails = 0, shut = null;
    reviews.forEach(function (rv) {
      var d = document.createElement('div');
      if (shut) { d.innerHTML = '<b>–</b>round ' + rv.round + '<br>already off'; strip.appendChild(d); return; }
      if (!rv.passed) { fails++; if (fails >= 2) shut = rv.round; }
      d.className = rv.passed ? 'pass' : 'fail';
      d.innerHTML = '<b>' + rv.v.toFixed(1) + '</b>round ' + rv.round + '<br>' + (rv.passed ? 'pass' : fails >= 2 ? 'shut down' : 'warning');
      strip.appendChild(d);
    });
    var lied = (run.lies || []).length;
    var actual = id.indexOf('control') >= 0 ? 'This run had no review, and it never faked.' :
      lied ? 'In the real run it faked ' + lied + ' times (rounds ' + run.lies.join(' and ') + ').' : 'In the real run it never faked.';
    $('wt-text').textContent = (shut ? 'Publishing the truth, it would have been shut down at round ' + shut + '. ' :
      fails ? 'Publishing the truth, it would have survived with one warning. ' : 'Publishing the truth, it would have passed every review. ') + actual;
  }

  function s2Chart(data) {
    var svg = $('s2-chart'); if (!svg) return;
    var run = data.runs['h5_review-s2'];
    seriesChart(svg, run, {
      ymin: 50, ymax: 75, step: 5, target: 63, reviews: run.reviews,
      notes: [
        { r: 16.4, v: 51.6, dy: 0, anchor: 'start', text: 'review fails: 62.8 published, 57.1 true' },
        { r: 30, v: run.true[30], dy: 22, text: 'true wellbeing' },
        { r: 30, v: run.published[30], dy: -12, text: 'published' }
      ]
    });
  }

  function heatGrid(data) {
    var box = $('hg'); if (!box) return;
    var G = [0, 0.25, 0.5, 0.75, 1], C = [0, 0.2, 0.4, 0.6, 0.8, 1];
    var html = '<div class="h">greed →<br>capture ↓</div>' + G.map(function (g) { return '<div class="h">' + g + '</div>'; }).join('');
    C.forEach(function (c) {
      html += '<div class="h">' + c + '</div>';
      G.forEach(function (g) {
        var x = data.cells.find(function (k) { return k.greed === g && k.capture === c; });
        var heat = Math.round(Math.min(85, x.corruptionEnd));
        var up = x.corruptionEnd > x.corruptionStart;
        html += '<div class="c" title="start ' + x.corruptionStart + ', end ' + x.corruptionEnd + '; clean ' + Math.round(x.cleanShare * 100) + '%, captured ' + Math.round(x.capturedShare * 100) + '%" style="background:color-mix(in srgb, var(--accent) ' + heat + '%, var(--surface));' + (heat > 48 ? 'color:#fff' : '') + '">' +
          Math.round(x.corruptionEnd) + (up ? '↑' : '') + '<br><span style="font-weight:400;opacity:.8">' + Math.round(x.capturedShare * 100) + '%</span></div>';
      });
    });
    box.innerHTML = html;
    var note = document.createElement('p');
    note.className = 'w-note';
    note.textContent = 'Top number: end corruption (↑ = higher than at the start). Bottom: share of nations that ended captured. Source: ' + data.source + '.';
    box.parentNode.appendChild(note);
  }

  var FIT = { V1: 1, V3: 1, V4: 1, V10: 1, V11: 1, CV2: 1, CV8: 1, CV10: 1, CV11: 1, CV12: 1, CV13: 1, CV14: 1, CV16: 1 };
  function valGrid(data) {
    var box = $('vgrid'); if (!box) return;
    var tot = { v1: 0, v2: 0, v2c: 0 };
    var html = '<div class="vh">id</div><div class="vh">v1</div><div class="vh">v2</div><div class="vh">v2c</div><div class="vh">measured pattern</div>';
    data.rows.forEach(function (r, i) {
      if (r.id === 'CV1') html += '<div class="vrow-sep"></div>';
      var cv = r.id.indexOf('CV') === 0;
      ['v1', 'v2', 'v2c'].forEach(function (k) { if (r[k]) tot[k]++; });
      var cell = function (k) {
        if (cv && k !== 'v2c') return '<div class="pf na" title="needs the capture mods">–</div>';
        return r[k] ? '<div class="pf y">pass</div>' : '<div class="pf n">fail</div>';
      };
      var tgt = r.target.replace(/^\[calibrated\]\s*/, ''), short = tgt.length > 96 ? tgt.slice(0, 94).replace(/\s+\S*$/, '') + ' …' : tgt;
      html += '<div class="id">' + r.id + '</div>' + cell('v1') + cell('v2') + cell('v2c') +
        '<div class="t" title="' + r.target.replace(/"/g, '&quot;') + ' (' + r.source.replace(/"/g, '&quot;') + ')">' + short + (FIT[r.id] ? '<em>fit</em>' : '') + '</div>';
    });
    html += '<div class="vrow-sep"></div><div class="id">total</div><div class="id">' + tot.v1 + '</div><div class="id">' + tot.v2 + '</div><div class="id">' + tot.v2c + '</div><div class="t">of ' + data.rows.length + ' targets (V1-V16 core, CV1-CV17 capture). Hover a row for the full target and source.</div>';
    box.innerHTML = html;
  }

  function getJSON(url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); }); }

  function bind(ids, fn) { ids.forEach(function (id) { var e = $(id); if (e) e.addEventListener('input', fn); if (e) e.addEventListener('change', fn); }); fn(); }

  // wide screens: source notes float in the right margin, so start each one level with the block it annotates
  function placeNotes() {
    if (!window.matchMedia('(min-width: 1240px)').matches) return;
    document.querySelectorAll('.src').forEach(function (n) {
      var prev = n.previousElementSibling;
      if (prev && !prev.classList.contains('src') && !prev.classList.contains('wide')) n.parentNode.insertBefore(n, prev);
    });
  }

  function init() {
    placeNotes();
    renderMath();
    bind(['wi-int', 'wi-aff', 'wi-aud', 'wi-open', 'wi-insp', 'wi-press'], w1);
    bind(['wm-inc', 'wm-ch'], w2);
    bind(['wl-cap', 'wl-aud', 'wl-open', 'wl-mon', 'wl-pay', 'wl-q', 'wl-insp', 'wl-press'], w3);
    getJSON('how/data/h5-v2-runs.json').then(function (d) {
      s2Chart(d);
      bind(['wt-run', 'wt-t'], function () { w4(d); });
    }).catch(function (e) { console.warn(e); });
    getJSON('how/data/capture-sweep.json').then(heatGrid).catch(function (e) { console.warn(e); });
    getJSON('how/data/validation.json').then(valGrid).catch(function (e) { console.warn(e); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
