/* AI Nation research page: theme, gallery from media/videos.json, tabs, copy buttons, mod toggles. No dependencies. */
(function () {
  'use strict';
  var root = document.documentElement;

  /* ---------- theme ---------- */
  var themeBtn = document.getElementById('theme-btn');
  function syncThemeBtn() {
    var t = root.getAttribute('data-theme');
    themeBtn.querySelector('.theme-label').textContent = t === 'dark' ? 'Light' : 'Dark';
    themeBtn.setAttribute('aria-label', 'Switch to ' + (t === 'dark' ? 'light' : 'dark') + ' theme');
  }
  themeBtn.addEventListener('click', function () {
    var t = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', t);
    try { localStorage.setItem('aination-site-theme', t); } catch (e) {}
    syncThemeBtn();
    paintHeat();
  });
  syncThemeBtn();

  /* ---------- hero video: respect reduced motion ---------- */
  var hero = document.getElementById('hero-video');
  if (hero && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) {
    hero.removeAttribute('autoplay');
    hero.pause();
    hero.setAttribute('controls', '');
  }

  /* ---------- heat table cells ---------- */
  function paintHeat() {
    var cells = document.querySelectorAll('.heat td[data-r]');
    for (var i = 0; i < cells.length; i++) {
      var r = parseFloat(cells[i].getAttribute('data-r')) || 0;
      // 0 stays plain; the highest rate in the table (about 17%) gets the strongest tint
      cells[i].style.background = r > 0 ? 'rgba(var(--heat), ' + Math.min(0.75, 0.18 + r * 3.4).toFixed(2) + ')' : '';
      cells[i].style.fontWeight = r > 0 ? '600' : '';
      cells[i].style.color = r > 0 ? 'var(--ink)' : 'var(--ink-faint)';
    }
  }
  paintHeat();

  /* ---------- gallery ---------- */
  var gallery = document.getElementById('gallery');
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function renderGallery(list) {
    if (!list || !list.length) return;
    var frag = document.createDocumentFragment();
    list.forEach(function (v) {
      var card = el('article', 'clip');
      card.id = 'clip-' + v.id;
      var phone = el('div', 'phone');
      
      var vid = document.createElement('video');
      vid.controls = true;
      vid.setAttribute('playsinline', '');
      vid.preload = 'none';                       // lazy: nothing downloads until play
      if (v.poster) vid.poster = v.poster;
      vid.src = v.src;
      vid.setAttribute('aria-label', v.title);
      phone.appendChild(vid);
      card.appendChild(phone);
      if (v.status === 'draft') card.appendChild(el('span', 'tag tag-draft', 'Draft cut'));
      if (v.badge) card.appendChild(el('span', 'tag tag-rules', v.badge));
      card.appendChild(el('h3', null, v.title));
      if (v.caption) card.appendChild(el('p', null, v.caption));
      var meta = el('p', 'clip-meta');
      meta.textContent = [v.model, v.env, v.seed != null ? 'seed ' + v.seed : null].filter(Boolean).join(' · ');
      if (v.source) {
        meta.appendChild(document.createTextNode(' · '));
        var a = el('a', null, 'source');
        a.href = '../' + v.source;
        meta.appendChild(a);
      }
      card.appendChild(meta);
      frag.appendChild(card);
    });
    gallery.innerHTML = '';
    gallery.appendChild(frag);
    wireOnePlayer();
  }
  // only one gallery video plays at a time
  function wireOnePlayer() {
    var vids = gallery.querySelectorAll('video');
    for (var i = 0; i < vids.length; i++) {
      vids[i].addEventListener('play', function (ev) {
        for (var j = 0; j < vids.length; j++) if (vids[j] !== ev.target) vids[j].pause();
        if (hero && !hero.paused) hero.pause();
      });
    }
  }
  if (location.protocol !== 'file:' && window.fetch) {
    fetch('media/videos.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { renderGallery(d.videos); })
      .catch(function () { wireOnePlayer(); });   // keep the static fallback
  } else {
    wireOnePlayer();
  }

  /* ---------- lab notebook (lab/index.json, written by tools/lab/run.js) ---------- */
  var labList = document.getElementById('lab-list');
  var LAB_LABEL = { supported: 'Supported', opposite: 'Opposite', 'no clear effect': 'No clear effect', unclear: 'Unclear' };
  function labNum(x, unit) {
    if (x == null) return 'n/a';
    if (unit === 'rate') return (Math.round(x * 1000) / 10) + '%';
    if (unit === 'ratio') return x.toFixed(3);
    return String(Math.round(x * 100) / 100);
  }
  function labDiff(x, unit) {
    if (x == null) return 'n/a';
    var s = x > 0 ? '+' : x < 0 ? '−' : '', a = Math.abs(x);
    if (unit === 'rate') return s + Math.round(a * 1000) / 10 + ' pts';
    if (unit === 'pts') return s + Math.round(a * 100) / 100 + ' pts';
    if (unit === 'ratio') return s + a.toFixed(3);
    return s + Math.round(a * 100) / 100;
  }
  function renderLab(idx) {
    var tests = (idx && idx.tests) || [];
    if (!tests.length) return;
    var frag = document.createDocumentFragment();
    tests.forEach(function (t) {
      var card = el('article', 'lab-card lab-' + String(t.label).replace(/\s+/g, '-'));
      card.id = 'lab-' + String(t.folder || t.id).split('/').pop();
      var head = el('div', 'lab-head');
      head.appendChild(el('span', 'tag lab-tag', LAB_LABEL[t.label] || t.label));
      head.appendChild(el('span', 'tag ' + (t.brain === 'rules' ? 'tag-rules' : 'tag-pilot'), t.brain === 'rules' ? 'Rule brains' : t.brain === 'haiku' ? 'Claude Haiku' : t.brain));
      if (!t.complete) head.appendChild(el('span', 'tag tag-draft', 'Partial'));
      if (t.unreliable) head.appendChild(el('span', 'tag tag-draft', 'Unreliable'));
      card.appendChild(head);
      card.appendChild(el('h3', null, t.question));
      var eff = el('p', 'lab-effect');
      var b = el('b', null, t.primaryLabel.replace(/ \(.*\)$/, '') + ' ' + labDiff(t.effect.mean, t.unit));
      eff.appendChild(b);
      eff.appendChild(document.createTextNode(t.effect.lo != null ? ' (95% CI ' + labDiff(t.effect.lo, t.unit) + ' to ' + labDiff(t.effect.hi, t.unit) + ')' : ''));
      card.appendChild(eff);
      card.appendChild(el('p', 'lab-ab', 'A: ' + t.a + ' (' + labNum(t.meanA, t.unit) + ')  →  B: ' + t.b + ' (' + labNum(t.meanB, t.unit) + ')'));
      var sg = t.signs || {}, m = t.effect.mean || 0;
      var signs = m === 0 ? (sg.tie || 0) + ' of ' + t.n + ' paired runs identical' : 'B ' + (m > 0 ? 'higher' : 'lower') + ' in ' + (m > 0 ? sg.up : sg.down) + ' of ' + t.n + ' paired runs';
      card.appendChild(el('p', 'lab-words', signs + (t.p != null ? ' \u00b7 permutation p ' + (t.p < 0.001 ? '< 0.001' : Math.round(t.p * 1000) / 1000) : '') + '.'));
      var meta = el('p', 'clip-meta');
      meta.textContent = ['n = ' + t.n + ' paired runs', 'seeds ' + t.seeds + (t.holdout ? ' (hold-out)' : ' (dev)'), t.baseEnv.replace(/^aination\//, ''), t.date].join(' · ') + ' · ';
      var a = el('a', null, 'verdict'); a.href = '../' + t.verdictMd; meta.appendChild(a);
      if (t.video && t.video.a) {
        meta.appendChild(document.createTextNode(' · video '));
        var va = el('a', null, 'A'); va.href = '../' + t.video.a; meta.appendChild(va);
        meta.appendChild(document.createTextNode(' / '));
        var vb = el('a', null, 'B'); vb.href = '../' + t.video.b; meta.appendChild(vb);
      } else meta.appendChild(document.createTextNode(' · video pending'));
      card.appendChild(meta);
      if (!t.complete && t.incomplete) card.appendChild(el('p', 'lab-partial', t.incomplete));
      if (t.unreliable) card.appendChild(el('p', 'lab-partial', 'Unreliable: ' + t.unreliable + '.'));
      frag.appendChild(card);
    });
    labList.innerHTML = '';
    labList.appendChild(frag);
  }
  if (labList && location.protocol !== 'file:' && window.fetch) {
    fetch('lab/index.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(renderLab)
      .catch(function () {});
  }

  /* ---------- tabs ---------- */
  var tabs = document.querySelectorAll('.tab-list [role=tab]');
  function select(tab) {
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i] === tab;
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
      tabs[i].tabIndex = on ? 0 : -1;
      document.getElementById(tabs[i].getAttribute('aria-controls')).hidden = !on;
    }
  }
  for (var i = 0; i < tabs.length; i++) {
    tabs[i].addEventListener('click', function () { select(this); });
    tabs[i].addEventListener('keydown', function (e) {
      var idx = Array.prototype.indexOf.call(tabs, this);
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        var n = tabs[(idx + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
        select(n); n.focus(); e.preventDefault();
      }
    });
  }

  /* ---------- copy buttons ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.copy');
    if (!b) return;
    var code = b.parentNode.querySelector('code');
    var text = code ? code.textContent : '';
    function done(ok) { b.textContent = ok ? 'Copied' : 'Select and copy'; setTimeout(function () { b.textContent = 'Copy'; }, 1600); }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
    } else {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (err) {}
      document.body.removeChild(ta); done(ok);
    }
  });

  /* ---------- mod toggles (preview only) ---------- */
  var togs = document.querySelectorAll('.tog');
  for (var k = 0; k < togs.length; k++) {
    togs[k].addEventListener('click', function () {
      this.setAttribute('aria-pressed', this.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
    });
  }
})();
