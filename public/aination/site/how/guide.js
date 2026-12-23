/* The progress bar under the top bar, and the table of contents that floats next to the text while you scroll (a button in the corner on small screens).
 * It builds itself from the sections of the page. A section can give itself a shorter name with data-toc="..." . Looks: how/nation.css, "guide". */
(function () {
  'use strict';
  var main = document.querySelector('main'), top = document.querySelector('.topbar'); if (!main || !top) return;
  function el(tag, cls, parent, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; }
  var bar = el('i', '', el('div', 'guide-bar', top)), secs = Array.prototype.filter.call(main.querySelectorAll('section.s[id]'), function (s) { return s.querySelector('h2'); });
  bar.parentNode.setAttribute('aria-hidden', 'true');
  var nav, btn, count, links = [], hero = main.querySelector('.hero2') || secs[0];
  if (secs.length > 2) {
    nav = el('nav', 'guide', document.body); nav.id = 'guide'; nav.setAttribute('aria-label', 'On this page'); el('p', '', nav, 'on this page'); var ol = el('ol', '', nav);
    links = secs.map(function (s) { var a = el('a', '', el('li', '', ol), s.getAttribute('data-toc') || s.querySelector('h2').textContent.trim()); a.href = '#' + s.id; return a; });
    btn = el('button', 'guide-btn', document.body, 'Contents '); btn.type = 'button'; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'guide'); count = el('span', '', btn);
    var open = function (on) { document.body.classList.toggle('guide-open', on); btn.setAttribute('aria-expanded', String(on)); };
    btn.addEventListener('click', function () { open(btn.getAttribute('aria-expanded') !== 'true'); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) open(false); });
    document.addEventListener('click', function (e) { if (!e.target.closest('.guide, .guide-btn')) open(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { open(false); btn.focus(); } });
  }
  var now = -1, waiting = false, wide = Array.prototype.slice.call(main.querySelectorAll('.look, .wide'));
  function draw() {
    waiting = false;
    var h = window.innerHeight, m = main.getBoundingClientRect(), way = m.height - h + top.offsetHeight, done = way > 0 ? Math.max(0, Math.min(1, (top.offsetHeight - m.top) / way)) : 1, at = 0;
    bar.style.transform = 'scaleX(' + done + ')'; if (!nav) return;
    secs.forEach(function (s, i) { if (s.getBoundingClientRect().top < h * 0.4) at = i; }); if (done > 0.995) at = secs.length - 1;
    // a wide panel that scrolls through the margin gets the space for itself
    var g = nav.getBoundingClientRect(), busy = getComputedStyle(btn).display === 'none' && wide.some(function (w) { var r = w.getBoundingClientRect(); return r.left < g.right + 8 && r.top < g.bottom + 8 && r.bottom > g.top - 8; });
    nav.classList.toggle('away', busy);
    // on a phone, the button would cover the switches of the village (how/builder.js), the people (how/people.js) and the steps of the plan (how/change.js)
    var covers = getComputedStyle(btn).display !== 'none' && Array.prototype.some.call(main.querySelectorAll('.vb, .pp, .tc'), function (v) { var r = v.getBoundingClientRect(); return r.top < h - 20 && r.bottom > h - 70; });
    document.body.classList.toggle('guide-on', !covers && hero.getBoundingClientRect().bottom < h * 0.6 && m.bottom > h * 0.35);
    if (at === now) return; now = at; count.textContent = (at + 1) + '/' + secs.length;
    links.forEach(function (a, i) { a.classList.toggle('past', i < at); if (i === at) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    var a = links[at]; if (nav.scrollHeight > nav.clientHeight) nav.scrollTop = a.offsetTop - nav.clientHeight / 2;
  }
  function ask() { if (!waiting) { waiting = true; requestAnimationFrame(draw); } }
  window.addEventListener('scroll', ask, { passive: true }); window.addEventListener('resize', ask); window.addEventListener('load', ask); document.addEventListener('toggle', ask, true); draw();
})();
