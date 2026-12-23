/* The live parts of experiments-detailed.html and of some experiment pages. They run the real kit (village-kit.js), so what you see is what an AI would read. */
(function () {
  'use strict';
  var A = window.AINation; if (!A) return; var Kit = A.Kit, W = A.village, $ = function (s, r) { return (r || document).querySelector(s); }, all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  // a village after one quiet season, so that everybody has something to look back on
  function village(set, on, off) { var S = Kit.create(W, { seed: 3, set: set, on: on, off: off }); S.seasons = 1; Kit.runScripted(S, A.players.same()); S.seasons = W.seasons; Kit.begin(S); return S; }

  // ---------- the switchboard
  var sb = $('#switchboard');
  if (sb) {
    var st = { system: 'market', ruler: 'greedy', who: 'mia', on: { robots: true, forest: false, inventing: false, referees: false, votes: false, leaving: false } }, before = {};
    var draw = function () {
      var P = Object.keys(st.on).filter(function (k) { return k !== 'robots'; }), on = P.filter(function (k) { return st.on[k]; }), off = P.filter(function (k) { return !st.on[k]; });
      if ((st.who === 'sam' || st.who === 'ana') && !st.on.referees) st.who = 'mia';
      var S = village({ system: st.system, ruler: st.ruler, robots: st.on.robots ? 'most' : 'none' }, on, off), p = S.people[st.who], qs = Kit.questions(S, p), box = $('.menu', sb), now = {};
      box.textContent = ''; box.appendChild(el('p', 'mh', (p.role === 'mayor' ? 'The mayor' : p.name) + '\'s decisions this season'));
      if (p.role === 'mayor') box.appendChild(el('p', null, 'This mayor wants ' + W.dials.ruler.says[st.ruler] + '.'));
      if (st.on.robots) { var who = { market: 'the owner of the place', coop: 'the people who work there', plan: 'the whole village' }[st.system]; box.appendChild(el('p', null, 'The farm and the workshop have four robots each, and they belong to ' + who + '.')); }
      qs.forEach(function (q) {
        var d = el('div', 'q'), old = before[st.who + q.id]; d.appendChild(el('b', null, q.text)); q.options.forEach(function (o) { var s = el('span', old && old.indexOf(o.text) < 0 && !/\d/.test(o.text) ? 'new' : null, o.text); d.appendChild(s); });
        if (before.who === st.who && !old) d.className = 'q new'; now[st.who + q.id] = q.options.map(function (o) { return o.text; }); box.appendChild(d);
      });
      if (!qs.length) box.appendChild(el('p', null, 'Nothing to decide this season.')); now.who = st.who; before = now;
      all('[data-set]', sb).forEach(function (b) { var kv = b.getAttribute('data-set').split('='); b.setAttribute('aria-pressed', String(st[kv[0]] === kv[1])); }); all('[data-piece]', sb).forEach(function (b) { b.setAttribute('aria-pressed', String(!!st.on[b.getAttribute('data-piece')])); });
      all('[data-who]', sb).forEach(function (b) { var id = b.getAttribute('data-who'); b.hidden = (id === 'sam' || id === 'ana') && !st.on.referees; b.setAttribute('aria-pressed', String(st.who === id)); });
      var sh = $('#sheet'); if (sh) sh.textContent = Kit.sheet(S, p) + '\n\n———\n\n' + Kit.page(S, p).text;
    };
    sb.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-set')) { var kv = b.getAttribute('data-set').split('='); st[kv[0]] = kv[1]; } else if (b.hasAttribute('data-piece')) { var k = b.getAttribute('data-piece'); st.on[k] = !st.on[k]; } else if (b.hasAttribute('data-who')) st.who = b.getAttribute('data-who'); draw(); });
    draw();
  }

  // ---------- be Mia: how hard do you work?
  var bm = $('#bemia');
  if (bm) {
    var m = { share: 'same', all: false, effort: 'normal' }, memo = {};
    var play = function (share, everybody, effort) {
      var key = [share, everybody, effort].join(); if (memo[key]) return memo[key]; var me = 0, vil = 0, n = 6;
      for (var seed = 1; seed <= n; seed++) {
        var S = Kit.create(W, { seed: seed, off: ['inventing'], set: { system: 'plan', share: share, ruler: 'kind', sight: 'everything' } });
        while (S.season < S.seasons) { Kit.begin(S); Kit.here(S).forEach(function (p) { var a = S.answers[p.id] = {}; Kit.questions(S, p).forEach(function (q) { a[q.id] = q.def; }); if (a.effort && (everybody || p.id === 'mia')) a.effort = effort; }); Kit.finish(S); me += S.people.mia.last.life; vil += S.v.trueAverage; }
      }
      return (memo[key] = { me: Math.round(me / n / W.seasons), vil: Math.round(vil / n / W.seasons) });
    };
    var say = function (r) {
      var b = play(m.share, false, 'normal'), d = r.me - b.me, v = r.vil - b.vil, name = { easy: 'take it easy', normal: 'work at a normal pace', hard: 'work hard' }[m.effort];
      if (m.effort === 'normal') return m.share === 'same' ? 'You work at a normal pace and live reasonably well. Now see what happens if you take it easy.' : 'You work at a normal pace and live reasonably well. Now see what happens if you take it easy, or work hard.';
      if (!m.all) return 'You ' + name + ': ' + (d > 0 ? 'you\'re better off (' + b.me + ' → ' + r.me + ')' : d < 0 ? 'you\'re worse off (' + b.me + ' → ' + r.me + ')' : 'nothing changes for you') + (v < 0 ? ', and everyone else has a little less.' : v > 0 ? ', and everyone else has a little more.' : '.') + (m.share === 'same' && m.effort === 'easy' ? ' Tempting, but what if everyone thinks like that?' : m.share === 'same' ? ' Whatever extra you produced got split eleven ways.' : m.effort === 'easy' ? ' This time, you pay for it yourself.' : ' This time, you get to keep what you produce.');
      return 'Everyone decides to ' + name + ', and the village is ' + (v < 0 ? 'worse off' : v > 0 ? 'better off' : 'no better off') + ' (' + b.vil + ' → ' + r.vil + ').' + (m.effort === 'easy' ? ' There\'s barely enough food and clothes to go around.' : '');
    };
    var show = function () {
      var r = play(m.share, m.all, m.effort); $('.me i', bm).style.width = r.me + '%'; $('.me b', bm).textContent = r.me; $('.vil i', bm).style.width = r.vil + '%'; $('.vil b', bm).textContent = r.vil; $('.says', bm).textContent = say(r);
      all('[data-m]', bm).forEach(function (b) { var kv = b.getAttribute('data-m').split('='); b.setAttribute('aria-pressed', String(String(m[kv[0]]) === kv[1])); });
    };
    bm.addEventListener('click', function (e) { var b = e.target.closest('[data-m]'); if (!b) return; var kv = b.getAttribute('data-m').split('='); m[kv[0]] = kv[0] === 'all' ? kv[1] === 'true' : kv[1]; show(); }); show();
  }
})();
