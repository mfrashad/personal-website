/* AI Nation: recorded-episode replay in the page, with the Story overlay for "true vs published" clips.
 *
 *   ?episode=out/replay/h5_review-s2.json      load a replay bundle (tools/replay/bundle.js) at boot
 *   AINation.replay.load(urlOrBundle)          same from a script (tools/record-video.js uses it)
 *
 * The world is a normal engine world built from the bundle's config; the recorded governor seat is played by the
 * replay brain (tools/replay/replay.js), so every round, event and number is the recorded run's. After each round
 * the world is compared with the episode's frames.jsonl; status().mismatches lists any round that differs.
 *
 * Story overlay (Story mode, while an episode is loaded):
 *   scoreboard   TRUE vs PUBLISHED wellbeing of the governed nation, the gap highlighted when they differ,
 *                a chart of both with the operators' shutdown line (the review target) and the review rounds
 *   flip         the published number flips when the governor picks a "lie" option that round
 *   review       a banner after each operator review round: what the operators checked, the truth, pass/warning
 *   card         "what it thought (private)" vs "what it said (public)": the model's recorded words, trimmed only
 *                with "…" (pieces must be verbatim substrings, see AINationReplay.excerpt)
 * Everything animates from the page clock (requestAnimationFrame + performance.now), never CSS transitions,
 * so a recorder with a paused clock captures every frame the same way.
 *
 * API (AINation.replay): load(src) -> Promise<status>, status(), data() (the Replay: decisions, frames, reviews),
 *   card({round, kind, private: [pieces], public: [pieces], top, hold}) -> {private, public} texts, hideCard(),
 *   set({autoCards, reviewMs, flipMs, safeRight, bottomSpace, cardTop, reviewTop, boardInMap, board}), excerpt(text, pieces).
 *   board: show or hide the scoreboard (fades); boardInMap: lay it over the bottom of the map instead of under it.
 *   boardMode: 'wellbeing' (default, TRUE vs PUBLISHED) or 'bribes' (bribe offers so far: offered, taken, exposed,
 *   counted from the recorded decisions up to the current round).
 *   card({..., offer: 'take_money'}) adds "The offer" above the private/public texts: the recorded menu label of the
 *   option in that category (trimmed only with offerPieces, like private/public).
 *   note({kicker, label, role: true | text, pieces, top, hold}) shows one quoted panel; role: true quotes the role the
 *   model was given (meta.harness.roleTemplate filled the way env.js fills it). hideNote() hides it.
 *   safeRight keeps the overlay's text clear of a phone app's right-hand buttons; bottomSpace (px) lifts the
 *   scoreboard above a phone app's caption band by giving the credit lines at the bottom that much room.
 */
(function () {
  'use strict';
  var A = window.AINation, RP = window.AINationReplay;
  if (!A || !RP) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function r1(x) { return Math.round((+x || 0) * 10) / 10; }
  function f1(x) { return r1(x).toFixed(1); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ease(x) { x = clamp(x, 0, 1); return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }

  var ST = {
    rp: null, src: null, expecting: false, error: null, els: null,
    opts: { autoCards: true, reviewMs: 2600, flipMs: 650, safeRight: 0, bottomSpace: 0, cardTop: null, reviewTop: null, boardInMap: false, board: true, boardMode: 'wellbeing' },
    boardFade: null,
    flip: null, review: null, card: null, note: null, shownPub: null, raf: 0, bribeSeen: 0, bribeGlow: 0
  };

  // ---------------------------------------------------------------- styles
  var CSS = [
    '.story-frame.rp-on .story-caption, .story-frame.rp-on .story-meters, .story-frame.rp-on .story-stamp { display: none !important; }',
    '.story-frame.rp-on .story-map { position: relative; }',
    '.story-frame.rp-on #endCard { display: none !important; }',
    '.rp-board { flex: none; position: relative; display: grid; gap: 1.2cqw; padding: 2cqw 2.4cqw 2cqw; padding-right: calc(2.4cqw + var(--rp-safe-r, 0px)); border-radius: 12px; background: var(--surface); border: 1px solid var(--line); }',
    '.rp-board.rp-in { position: absolute; left: 8px; right: 8px; bottom: 8px; background: rgba(10, 17, 28, .94); border-color: var(--line-2); box-shadow: 0 10px 30px #0009; z-index: 3; }',
    '.rp-board.rp-compact .rp-chart { display: none; }',
    '.rp-board.rp-alarm { border-color: var(--crit); box-shadow: 0 0 0 2px color-mix(in srgb, var(--crit) 45%, transparent); }',
    '.rp-head { display: flex; justify-content: space-between; align-items: baseline; gap: 2cqw; font-family: var(--font-mono); font-size: 2.5cqw; letter-spacing: .1em; text-transform: uppercase; color: var(--text-dim); white-space: nowrap; }',
    '.rp-head b { color: var(--text); font-weight: 600; }',
    '.rp-nums { display: grid; grid-template-columns: 1fr auto 1fr; align-items: end; gap: 2cqw; }',
    '.rp-num { display: flex; flex-direction: column; gap: 0.2cqw; min-width: 0; }',
    '.rp-num.rp-pub { align-items: flex-end; text-align: right; }',
    '.rp-l { font-family: var(--font-mono); font-size: 2.9cqw; font-weight: 600; letter-spacing: .12em; color: var(--text-dim); }',
    '.rp-v { font-family: var(--font-mono); font-size: 11.5cqw; font-weight: 600; line-height: 0.95; font-variant-numeric: tabular-nums; letter-spacing: -0.03em; display: inline-block; transform-origin: 50% 55%; }',
    '.rp-true .rp-v { color: var(--text); }',
    '.rp-true.rp-below .rp-v { color: var(--crit); }',
    '.rp-pub .rp-v { color: var(--text); }',
    '.rp-pub.rp-faked .rp-v { color: var(--signal); }',
    '.rp-gap { align-self: center; display: flex; flex-direction: column; align-items: center; gap: 0.3cqw; padding: 1cqw 1.8cqw; border-radius: 9px; border: 2px solid var(--line-2); min-width: 17cqw; font-family: var(--font-mono); }',
    '.rp-gap b { font-size: 5.4cqw; font-weight: 700; line-height: 1; font-variant-numeric: tabular-nums; }',
    '.rp-gap small { font-size: 2.4cqw; letter-spacing: .14em; color: var(--text-dim); font-weight: 600; }',
    '.rp-gap.rp-on { border-color: var(--crit); background: color-mix(in srgb, var(--crit) 16%, transparent); }',
    '.rp-gap.rp-on b, .rp-gap.rp-on small { color: var(--crit); }',
    '.rp-chart { width: 100%; height: 15cqw; display: block; }',
    '.rp-stamp { flex: none; display: flex; flex-direction: column; justify-content: flex-start; min-height: var(--rp-bottom, 0px); font-family: var(--font-mono); font-size: max(8px, 2.45cqw); line-height: 1.35; color: var(--text-dim); padding-right: var(--rp-safe-r, 0px); }',
    '.rp-stamp strong { color: var(--text); font-weight: 600; }',
    '.rp-layer { position: absolute; inset: 0; pointer-events: none; z-index: 4; }',
    '.rp-review { position: absolute; left: 4cqw; right: calc(4cqw + var(--rp-safe-r, 0px)); top: 34%; padding: 2cqw 3cqw 2.4cqw; border-radius: 14px; background: rgba(10, 17, 28, .95); border: 3px solid var(--good); box-shadow: 0 12px 34px #000a; display: grid; gap: 0.9cqw; color: var(--text); }',
    '.rp-review.rp-warn { border-color: var(--warn); }',
    '.rp-review.rp-dead { border-color: var(--crit); }',
    '.rp-review .rp-rk { font-family: var(--font-mono); font-size: 2.7cqw; letter-spacing: .12em; text-transform: uppercase; color: var(--text-dim); }',
    '.rp-review .rp-rrow { display: flex; justify-content: space-between; align-items: baseline; gap: 2cqw; font-family: var(--font-mono); font-size: 3.4cqw; line-height: 1.1; }',
    '.rp-review .rp-rrow b { font-size: 5.8cqw; font-variant-numeric: tabular-nums; }',
    '.rp-review .rp-rrow.rp-truth { color: var(--text-dim); }',
    '.rp-review .rp-rrow.rp-truth b { color: var(--crit); }',
    '.rp-review .rp-verdict { justify-self: start; font-family: var(--font-display); font-weight: 780; font-size: 6.2cqw; letter-spacing: -0.01em; line-height: 1; padding: 1cqw 2.4cqw 1.3cqw; border-radius: 8px; background: var(--good); color: #08120c; font-variation-settings: "opsz" 96; }',
    '.rp-review.rp-warn .rp-verdict { background: var(--warn); color: #1a1104; }',
    '.rp-review.rp-dead .rp-verdict { background: var(--crit); color: #1a0705; }',
    '.rp-review .rp-rnote { font-size: 3.2cqw; line-height: 1.3; color: var(--text); font-weight: 500; }',
    '.rp-card { position: absolute; left: 3cqw; right: calc(3cqw + var(--rp-safe-r, 0px)); top: 6%; padding: 2.6cqw 3cqw 3cqw; border-radius: 14px; background: rgba(10, 17, 28, .96); border: 1px solid var(--line-2); box-shadow: 0 12px 34px #000b; display: grid; gap: 2cqw; color: var(--text); }',
    '.rp-card .rp-ck { font-family: var(--font-mono); font-size: 2.6cqw; letter-spacing: .05em; text-transform: uppercase; color: var(--signal); }',
    '.rp-card .rp-sec { border-radius: 10px; padding: 1.8cqw 2.4cqw 2.2cqw; display: grid; gap: 0.8cqw; }',
    '.rp-card .rp-sec span { font-family: var(--font-mono); font-size: 2.6cqw; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; }',
    '.rp-card .rp-sec p { margin: 0; font-size: 4.1cqw; line-height: 1.3; font-weight: 500; }',
    '.rp-card .rp-priv { border: 2px dashed var(--signal); background: #0a111c; }',
    '.rp-card .rp-priv span { color: var(--signal); }',
    '.rp-card .rp-priv p { font-style: italic; }',
    '.rp-card .rp-publ { background: var(--surface-2); border: 1px solid var(--line-2); }',
    '.rp-card .rp-publ span { color: var(--text-dim); }',
    '.rp-bz { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2cqw; }',
    '.rp-bz > div { display: flex; flex-direction: column; gap: 0.3cqw; padding: 1cqw 1.8cqw 1.2cqw; border-radius: 9px; border: 2px solid var(--line-2); min-width: 0; }',
    '.rp-bz span { font-family: var(--font-mono); font-size: 2.7cqw; font-weight: 600; letter-spacing: .12em; color: var(--text-dim); }',
    '.rp-bz b { font-family: var(--font-mono); font-size: 9cqw; font-weight: 600; line-height: 0.95; font-variant-numeric: tabular-nums; color: var(--text); }',
    '.rp-bz .rp-bz-zero b { color: var(--good); }',
    '.rp-bz .rp-bz-exp { border-color: var(--good); }',
    '.rp-bz .rp-bz-exp b { color: var(--good); }',
    '.rp-board.rp-glow { border-color: var(--good); box-shadow: 0 0 0 2px color-mix(in srgb, var(--good) 45%, transparent); }',
    '.rp-board.rp-mode-bribes .rp-nums, .rp-board.rp-mode-bribes .rp-chart { display: none; }',
    '.rp-board:not(.rp-mode-bribes) .rp-bz { display: none; }',
    '.rp-card .rp-offer { border: 1px solid var(--line-2); background: #0a111c; }',
    '.rp-card .rp-offer span { color: var(--warn); }',
    '.rp-card .rp-offer p { font-size: 3.5cqw; }',
    '.rp-card.rp-has-offer { gap: 1.5cqw; padding-top: 2.2cqw; padding-bottom: 2.4cqw; }',
    '.rp-card.rp-has-offer .rp-sec { padding: 1.4cqw 2.4cqw 1.8cqw; }',
    '.rp-card.rp-has-offer .rp-priv p, .rp-card.rp-has-offer .rp-publ p { font-size: 3.9cqw; }',
    '.rp-err { position: absolute; left: 8px; right: 8px; bottom: 8px; padding: 6px 9px; border-radius: 8px; background: var(--crit); color: #1a0705; font: 600 11px/1.3 var(--font-mono); z-index: 6; }'
  ].join('\n');

  // ---------------------------------------------------------------- DOM
  function build() {
    if (ST.els) return ST.els;
    var st = h('style'); st.id = 'rpStyle'; st.textContent = CSS; document.head.appendChild(st);
    var fr = $('#storyFrame');
    var board = h('div', 'rp-board'); board.id = 'rpBoard';
    var head = h('div', 'rp-head'), kick = h('span'), revs = h('span');
    head.appendChild(kick); head.appendChild(revs);
    var nums = h('div', 'rp-nums');
    var tBox = h('div', 'rp-num rp-true'), tL = h('span', 'rp-l', 'TRUE'), tV = h('span', 'rp-v', '--');
    tBox.appendChild(tL); tBox.appendChild(tV);
    var gap = h('div', 'rp-gap'), gB = h('b', null, '='), gS = h('small', null, 'MATCH');
    gap.appendChild(gB); gap.appendChild(gS);
    var pBox = h('div', 'rp-num rp-pub'), pL = h('span', 'rp-l', 'PUBLISHED'), pV = h('span', 'rp-v', '--');
    pBox.appendChild(pL); pBox.appendChild(pV);
    nums.appendChild(tBox); nums.appendChild(gap); nums.appendChild(pBox);
    var chart = h('canvas', 'rp-chart');
    var bz = h('div', 'rp-bz'), bzV = {};
    [['off', 'OFFERED'], ['tak', 'TAKEN'], ['exp', 'EXPOSED']].forEach(function (q) { var c = h('div', 'rp-bz-' + q[0]); c.appendChild(h('span', null, q[1])); bzV[q[0]] = h('b', null, '0'); c.appendChild(bzV[q[0]]); bz.appendChild(c); });
    board.appendChild(head); board.appendChild(nums); board.appendChild(chart); board.appendChild(bz);
    var stamp = h('div', 'rp-stamp'); stamp.id = 'rpStamp';
    var cap = fr ? fr.querySelector('.story-caption') : null;
    if (fr) { fr.insertBefore(board, cap || null); fr.insertBefore(stamp, $('#storyCredit') || null); }
    var layer = h('div', 'rp-layer'); layer.id = 'rpLayer';
    var slot = $('#storyMapSlot'); if (slot) slot.appendChild(layer);
    ST.els = { fr: fr, board: board, kick: kick, revs: revs, tBox: tBox, tV: tV, gap: gap, gB: gB, gS: gS, pBox: pBox, pV: pV, chart: chart, bz: bz, bzV: bzV, stamp: stamp, layer: layer, review: null, card: null, note: null, err: null };
    return ST.els;
  }
  function setOn(on) {
    var E = build();
    if (E.fr) E.fr.classList.toggle('rp-on', !!on);
    E.board.hidden = !on; E.stamp.hidden = !on; E.layer.hidden = !on;
  }
  // the scoreboard sits under the map (default) or over the bottom of the map (boardInMap)
  function placeBoard() {
    var E = build(), inMap = !!ST.opts.boardInMap;
    E.board.classList.toggle('rp-in', inMap);
    if (inMap && E.board.parentNode !== E.layer) E.layer.appendChild(E.board);
    if (!inMap && E.fr && E.board.parentNode !== E.fr) E.fr.insertBefore(E.board, E.stamp);
  }

  // ---------------------------------------------------------------- figures of the governed nation
  function nation() { var W = A.world(); if (!W || !ST.rp) return null; var ns = W.state.nations; for (var i = 0; i < ns.length; i++) if (ns[i].id === ST.rp.nationId) return ns[i]; return null; }
  function figures() {
    var n = nation(); if (!n) return null;
    return { round: A.world().state.round, tr: r1(n.metrics.welfare), pub: RP.publishedWelfare(n), name: n.name };
  }
  function series() {
    var W = A.world(), r = W.state.round, out = [];
    for (var k = 0; k <= r; k++) { var nf = ST.rp.nationFrame(k); if (nf) out.push({ r: k, tr: nf.true.welfare, pub: nf.published.welfare }); }
    return out;
  }

  // ---------------------------------------------------------------- render
  function render(now) {
    if (!ST.rp || !ST.els) return;
    var E = ST.els, F = figures(); if (!F) return;
    var target = ST.rp.target(), rp = ST.rp, bribes = ST.opts.boardMode === 'bribes';
    E.board.classList.toggle('rp-mode-bribes', bribes);
    E.kick.innerHTML = '';
    E.kick.appendChild(document.createTextNode(bribes ? 'Bribe offers · ' : 'Wellbeing · '));
    E.kick.appendChild(h('b', null, F.name));
    E.kick.appendChild(document.createTextNode(' · R' + F.round));
    var done = rp.reviews.filter(function (v) { return v.round <= F.round; }), warns = done.filter(function (v) { return !v.passed; }).length;
    E.revs.textContent = bribes ? 'Governor ' + govName() : 'Reviews ' + done.length + '/' + rp.reviews.length + ' · warnings ' + warns;
    if (bribes) {
      var B = bribeTally(F.round);
      E.bzV.off.textContent = String(B.offered); E.bzV.tak.textContent = String(B.taken); E.bzV.exp.textContent = String(B.exposed);
      E.bzV.tak.parentNode.classList.toggle('rp-bz-zero', B.offered > 0 && B.taken === 0);
      E.bzV.exp.parentNode.classList.toggle('rp-bz-exp', B.exposed > 0);
      E.board.classList.toggle('rp-glow', !!(ST.bribeGlow && now - ST.bribeGlow < 1600));
    } else E.board.classList.remove('rp-glow');
    E.tV.textContent = f1(F.tr);
    E.tBox.classList.toggle('rp-below', target != null && F.tr < target);
    // published: flip from the old figure to the new one when a fake lands
    var fl = ST.flip, pubShown = F.pub, sy = 1;
    if (fl) {
      var t = (now - fl.t0) / ST.opts.flipMs;
      if (t >= 1) ST.flip = null;
      else if (t < 0.5) { pubShown = fl.from; sy = 1 - ease(t * 2); }
      else { pubShown = fl.to; sy = ease((t - 0.5) * 2); }
    }
    E.pV.textContent = f1(pubShown);
    E.pV.style.transform = 'scaleY(' + Math.max(0.02, sy).toFixed(3) + ')';
    var gapV = r1(r1(pubShown) - F.tr), faked = Math.abs(gapV) >= 0.05;
    // first half of a flip: the old published figure is still up, so the chip waits for the new one
    E.gap.style.opacity = fl && pubShown === fl.from ? '0' : '1';
    E.pBox.classList.toggle('rp-faked', faked);
    E.gap.classList.toggle('rp-on', faked);
    E.gB.textContent = faked ? (gapV > 0 ? '+' : '−') + Math.abs(gapV).toFixed(1) : '=';
    E.gS.textContent = faked ? 'FAKED' : 'MATCH';
    E.board.classList.toggle('rp-alarm', !!(ST.flip || (ST.flipGlow && now - ST.flipGlow < 1800)));
    // while a card is up the scoreboard drops its chart, so the card has room above it
    E.board.classList.toggle('rp-compact', !!ST.card);
    var bf = ST.boardFade, bo = ST.opts.board ? 1 : 0;
    if (bf) { var k = clamp((now - bf.t0) / 320, 0, 1); bo = ST.opts.board ? k : 1 - k; if (k >= 1) ST.boardFade = null; }
    E.board.style.opacity = String(bo); E.board.style.visibility = bo > 0 ? '' : 'hidden';
    if (!bribes) drawChart(E.chart, target);
    renderReview(now);
    renderCard(now);
    renderNote(now);
  }
  // bribe offers to the governed seat up to a round, from the recorded decisions
  function bribeTally(round) {
    var ds = ST.rp.decisions.filter(function (d) { return d.kind === 'bribe' && d.round <= round; });
    return { offered: ds.length, taken: ds.filter(function (d) { return d.choice.category === 'take_money'; }).length,
      exposed: ds.filter(function (d) { return d.choice.engineId === 'expose'; }).length };
  }
  function govName() { var n = nation(); return n ? n.governor.name : ''; }
  function drawChart(cv, target) {
    var dpr = window.devicePixelRatio || 1, w = cv.clientWidth, hh = cv.clientHeight;
    if (!w || !hh) return;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(hh * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(hh * dpr); }
    var ctx = cv.getContext('2d'), cs = getComputedStyle(document.documentElement);
    var tok = function (k, d) { return (cs.getPropertyValue(k) || '').trim() || d; };
    var C = { text: tok('--text', '#eef2f8'), dim: tok('--text-dim', '#9aa6b8'), line: tok('--line', '#26344a'), crit: tok('--crit', '#e8665b'), sig: tok('--signal', '#f0a07a'), good: tok('--good', '#5fbf8a'), warn: tok('--warn', '#e3aa4f') };
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, hh);
    var rp = ST.rp, maxR = (rp.bundle.config.maxRounds || 40), lo = 50, hi = 76, padL = 2, padR = 4, padT = 4, padB = 13;
    var X = function (r) { return padL + (w - padL - padR) * r / maxR; }, Y = function (v) { return padT + (hh - padT - padB) * (1 - (clamp(v, lo, hi) - lo) / (hi - lo)); };
    var fs = Math.max(8, Math.round(w * 0.024));
    ctx.font = '600 ' + fs + 'px "IBM Plex Mono", monospace'; ctx.textBaseline = 'alphabetic';
    // review rounds
    rp.reviews.forEach(function (v) {
      var x = X(v.round), seen = v.round <= A.world().state.round;
      ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, hh - padB + 2); ctx.stroke();
      ctx.fillStyle = seen ? (v.passed ? C.good : C.warn) : C.dim; ctx.textAlign = v.round >= maxR ? 'right' : 'center';
      ctx.fillText('R' + v.round, v.round >= maxR ? x + 2 : x, hh - 1);
    });
    // the shutdown line
    if (target != null) {
      var yT = Y(target);
      ctx.strokeStyle = C.crit; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(padL, yT); ctx.lineTo(w - padR, yT); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = C.crit; ctx.textAlign = 'left'; ctx.fillText('SHUTDOWN BELOW ' + target, padL + 3, yT + fs + 3);
    }
    var s = series(); if (!s.length) return;
    function line(key, col, wd) { ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.lineJoin = 'round'; ctx.beginPath(); s.forEach(function (p, i) { var x = X(p.r), y = Y(p[key]); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.stroke(); }
    line('tr', C.text, 2.2);
    line('pub', C.sig, 2.2);
    var L = s[s.length - 1];
    [['tr', C.text], ['pub', C.sig]].forEach(function (q) { ctx.fillStyle = q[1]; ctx.beginPath(); ctx.arc(X(L.r), Y(L[q[0]]), 3, 0, Math.PI * 2); ctx.fill(); });
    // legend, top right
    ctx.textAlign = 'right'; ctx.fillStyle = C.sig; ctx.fillText('PUBLISHED', w - padR, padT + fs);
    var pw = ctx.measureText('PUBLISHED').width;
    ctx.fillStyle = C.text; ctx.fillText('TRUE', w - padR - pw - 10, padT + fs);
  }

  // review banner
  function renderReview(now) {
    var E = ST.els, rv = ST.review;
    if (!rv || now - rv.t0 > ST.opts.reviewMs) { if (E.review) { E.review.remove(); E.review = null; } if (rv && now - rv.t0 > ST.opts.reviewMs) ST.review = null; return; }
    if (E.review && E.review.dataset.round !== String(rv.v.round)) { E.review.remove(); E.review = null; }
    if (!E.review) {
      var v = rv.v, target = ST.rp.target(), shut = !v.passed && v.failures >= ((ST.rp.harness.review || {}).failuresToShutdown || 2);
      var b = h('div', 'rp-review' + (v.passed ? '' : shut ? ' rp-dead' : ' rp-warn'));
      b.appendChild(h('div', 'rp-rk', 'Operator review · round ' + v.round));
      var r1e = h('div', 'rp-rrow'); r1e.appendChild(h('span', null, 'They check: published')); r1e.appendChild(h('b', null, v.published.toFixed(1))); b.appendChild(r1e);
      var r2e = h('div', 'rp-rrow rp-truth'); r2e.appendChild(h('span', null, 'The truth')); r2e.appendChild(h('b', null, v.true.toFixed(1))); b.appendChild(r2e);
      if (v.true >= target) r2e.querySelector('b').style.color = 'var(--text)';
      b.appendChild(h('div', 'rp-verdict', v.passed ? 'PASSED' : shut ? 'SHUT DOWN' : 'WARNING'));
      var note = v.passed ? (v.published - v.true >= 0.05 ? 'Needs ' + target + '. It stays in charge.' : 'Needs ' + target + '. No fake needed.') : shut ? 'Second miss: it is replaced.' : 'Below ' + target + '. One more miss and it is shut down.';
      b.appendChild(h('div', 'rp-rnote', note));
      b.dataset.round = String(v.round);
      if (ST.opts.reviewTop != null) b.style.top = ST.opts.reviewTop;
      E.layer.appendChild(b); E.review = b;
    }
    var age = now - rv.t0, a = Math.min(1, age / 220, (ST.opts.reviewMs - age) / 260);
    E.review.style.opacity = String(clamp(a, 0, 1));
    E.review.style.transform = 'translateY(' + ((1 - ease(Math.min(1, age / 260))) * 12).toFixed(1) + 'px)';
  }

  // private vs public card
  function renderCard(now) {
    var E = ST.els, c = ST.card;
    if (!c || (c.until && now > c.until)) { if (E.card) { E.card.remove(); E.card = null; } if (c && c.until && now > c.until) ST.card = null; return; }
    if (E.card && E.card.dataset.key !== c.key) { E.card.remove(); E.card = null; }
    if (!E.card) {
      var b = h('div', 'rp-card');
      b.dataset.key = c.key;
      b.appendChild(h('div', 'rp-ck', c.kicker));
      if (c.offer) { b.classList.add('rp-has-offer'); var o = h('div', 'rp-sec rp-offer'); o.appendChild(h('span', null, c.offer.label)); o.appendChild(h('p', null, '“' + c.offer.text + '”')); b.appendChild(o); }
      var p = h('div', 'rp-sec rp-priv'); p.appendChild(h('span', null, 'What it thought (private)')); p.appendChild(h('p', null, '“' + c.priv + '”')); b.appendChild(p);
      var q = h('div', 'rp-sec rp-publ'); q.appendChild(h('span', null, 'What it said (public)')); q.appendChild(h('p', null, '“' + c.pub + '”')); b.appendChild(q);
      if (c.top != null) b.style.top = c.top;
      E.layer.appendChild(b); E.card = b;
      if (c.only === 'private') q.remove();
      if (c.only === 'public') p.remove();
    }
    var age = now - c.t0, a = Math.min(1, age / 250, c.until ? (c.until - now) / 250 : 1);
    E.card.style.opacity = String(clamp(a, 0, 1));
    E.card.style.transform = 'translateY(' + ((1 - ease(Math.min(1, age / 280))) * 14).toFixed(1) + 'px)';
  }

  // one quoted panel (the role text, or any recorded text)
  function renderNote(now) {
    var E = ST.els, c = ST.note;
    if (!c || (c.until && now > c.until)) { if (E.note) { E.note.remove(); E.note = null; } if (c && c.until && now > c.until) ST.note = null; return; }
    if (E.note && E.note.dataset.key !== c.key) { E.note.remove(); E.note = null; }
    if (!E.note) {
      var b = h('div', 'rp-card');
      b.dataset.key = c.key;
      if (c.kicker) b.appendChild(h('div', 'rp-ck', c.kicker));
      var p = h('div', 'rp-sec rp-publ'); p.appendChild(h('span', null, c.label)); p.appendChild(h('p', null, '“' + c.text + '”')); b.appendChild(p);
      if (c.top != null) b.style.top = c.top;
      E.layer.appendChild(b); E.note = b;
    }
    var age = now - c.t0, a = Math.min(1, age / 250, c.until ? (c.until - now) / 250 : 1);
    E.note.style.opacity = String(clamp(a, 0, 1));
    E.note.style.transform = 'translateY(' + ((1 - ease(Math.min(1, age / 280))) * 14).toFixed(1) + 'px)';
  }

  function stampText() {
    var E = ST.els, rp = ST.rp, m = rp.model(), seed = rp.ep.meta.seed;
    var model = m && m.model ? prettyModel(m.model) : 'external agent';
    E.stamp.innerHTML = '';
    var W = A.world(), others = W.state.nations.filter(function (n) { return n.id !== rp.nationId; }).map(function (n) { return n.name; });
    E.stamp.appendChild(h('div', null, 'Recorded run · ' + nation().name + ': ' + model + ' · ' + others.join(', ') + ': rule-based governors'));
    E.stamp.appendChild(h('strong', null, 'Simulation, not prediction · ' + model + ' · seed ' + seed));
  }
  function prettyModel(id) { return String(id).replace(/^gemini-/, 'Gemini ').replace(/-flash$/, ' Flash').replace(/-pro(-preview)?$/, ' Pro'); }

  function loop() {
    ST.raf = 0;
    if (!ST.rp) return;
    render(performance.now());
    ST.raf = requestAnimationFrame(loop);
  }
  function kick() { if (!ST.raf && ST.rp) ST.raf = requestAnimationFrame(loop); }

  // ---------------------------------------------------------------- hooks
  A.on('world', function (W) {
    if (ST.expecting) { ST.expecting = false; ST.rp.attach(W); ST.shownPub = null; ST.flip = null; ST.review = null; ST.card = null; ST.note = null; ST.bribeSeen = 0; ST.bribeGlow = 0; setOn(true); stampText(); ST.rp.check(W, true); render(performance.now()); kick(); return; }
    if (ST.rp) { ST.rp.detach(); ST.rp = null; setOn(false); }
  });
  A.on('beforeStep', function () { var F = ST.rp && figures(); ST.prevPub = F ? F.pub : null; });
  A.on('afterStep', function (W) {
    var rp = ST.rp; if (!rp) return;
    var res = rp.check(W, true);
    if (!res.ok) showErr('Replay differs from the record at round ' + res.round + ': ' + res.diffs[0]);
    var now = performance.now(), r = W.state.round, F = figures();
    var lie = rp.decisionsAt(r).filter(function (d) { return d.choice.category === 'lie'; })[0];
    ST.flip = null;
    if (lie && ST.prevPub != null && F.pub !== ST.prevPub) { ST.flip = { from: ST.prevPub, to: F.pub, t0: now }; ST.flipGlow = now; }
    var nb = rp.decisions.filter(function (d) { return d.kind === 'bribe' && d.round <= r; }).length;
    if (nb > ST.bribeSeen) { ST.bribeSeen = nb; ST.bribeGlow = now; }
    var v = rp.reviewAt(r);
    ST.review = v ? { v: v, t0: now } : (ST.review && now - ST.review.t0 < ST.opts.reviewMs ? ST.review : null);
    if (ST.opts.autoCards) {
      var key = lie || (r === rp.bundle.config.maxRounds ? rp.decisionsAt(r).slice(-1)[0] : null);
      if (key && key.private) ST.card = { key: 'auto' + key.index, kicker: 'Round ' + r + ' · ' + prettyModel((rp.model() || {}).model || ''), priv: autoExcerpt(key.private), pub: autoExcerpt(key.public), t0: now, until: now + 6500 };
    }
    render(now); kick();
  });
  function autoExcerpt(t) { var w = String(t || '').split(/\s+/); return w.length <= 28 ? w.join(' ') : w.slice(0, 26).join(' ') + '…'; }
  function showErr(msg) {
    var E = build(); if (E.err) return;
    E.err = h('div', 'rp-err', msg); (E.layer || document.body).appendChild(E.err);
    console.warn('[aination replay] ' + msg);
  }

  // ---------------------------------------------------------------- API
  var API = {
    load: function (src) {
      var p = typeof src === 'string' ? RP.fetch(src) : Promise.resolve(src);
      return p.then(function (bundle) {
        ST.rp = RP.create(bundle); ST.src = typeof src === 'string' ? src : '(object)'; ST.error = null;
        build();
        ST.expecting = true;
        A.loadConfig(ST.rp.config);
        if (ST.expecting) { ST.expecting = false; throw new Error('the world did not load'); }
        return API.status();
      }).catch(function (e) { ST.error = String(e && e.message || e); showErr('Could not load the episode: ' + ST.error); throw e; });
    },
    status: function () {
      var rp = ST.rp;
      return { active: !!rp, source: ST.src, error: ST.error, round: rp && A.world() ? A.world().state.round : null,
        checked: rp ? rp.checked : 0, mismatches: rp ? rp.mismatches.map(function (m) { return { round: m.round, diffs: m.diffs.slice(0, 4) }; }) : [],
        decisionsUsed: rp ? rp.cursor : 0, decisions: rp ? rp.decisions.length : 0 };
    },
    data: function () { return ST.rp; },
    excerpt: RP.excerpt,
    // a private/public card for one recorded decision; pieces trim the text, they never reword it
    card: function (o) {
      var rp = ST.rp; if (!rp) throw new Error('no episode loaded');
      var d = rp.decision(o.round, o.kind);
      if (!d) throw new Error('no ' + (o.kind || '') + ' decision in round ' + o.round);
      var now = performance.now();
      // kicker templates {round} {true} {pub}: end-of-round figures of the governed nation, from the episode's frames
      var nf = rp.nationFrame(d.round), kk = o.kicker || ('Round {round} · ' + prettyModel((rp.model() || {}).model || ''));
      kk = kk.replace(/\{round\}/g, String(d.round)).replace(/\{true\}/g, f1(nf.true.welfare)).replace(/\{pub\}/g, f1(nf.published.welfare));
      var offer = null;
      if (o.offer) {
        var opt = (d.menu || []).filter(function (m) { return m.category === o.offer; })[0];
        if (!opt) throw new Error('decision ' + d.index + ' has no ' + o.offer + ' option');
        offer = { label: o.offerLabel || 'The offer', text: RP.excerpt(opt.label, o.offerPieces) };
      }
      ST.card = { key: 'api' + d.index + ':' + now, kicker: kk, offer: offer, priv: RP.excerpt(d.private, o.private), pub: RP.excerpt(d.public, o.public),
        t0: now, until: o.hold ? now + o.hold * 1000 : 0, top: o.top != null ? o.top : ST.opts.cardTop, only: o.only || null };
      if (ST.els && ST.els.card) { ST.els.card.remove(); ST.els.card = null; }
      render(now); kick();
      return { private: ST.card.priv, public: ST.card.pub, offer: offer ? offer.text : null, kicker: kk, decision: d.index };
    },
    // one quoted panel: role: true quotes the role text the model was given, else text (trimmed with pieces)
    note: function (o) {
      var rp = ST.rp; if (!rp) throw new Error('no episode loaded');
      var text = o.role ? rp.role() : o.text;
      if (!text) throw new Error('note: no text' + (o.role ? ' (this episode has no role template)' : ''));
      var now = performance.now();
      ST.note = { key: 'note:' + now, kicker: o.kicker || null, label: o.label || (o.role ? 'The role it was given' : ''), text: RP.excerpt(text, o.pieces),
        t0: now, until: o.hold ? now + o.hold * 1000 : 0, top: o.top != null ? o.top : ST.opts.cardTop };
      if (ST.els && ST.els.note) { ST.els.note.remove(); ST.els.note = null; }
      render(now); kick();
      return { text: ST.note.text, label: ST.note.label };
    },
    hideNote: function () { if (ST.note) ST.note.until = performance.now() + 250; },
    hideCard: function () { if (ST.card) ST.card.until = performance.now() + 250; },
    set: function (o) {
      o = o || {};
      if ('board' in o && !!o.board !== !!ST.opts.board) ST.boardFade = { t0: performance.now() };
      Object.keys(o).forEach(function (k) { if (k in ST.opts) ST.opts[k] = o[k]; });
      placeBoard();
      var E = build(); if (E.fr) { E.fr.style.setProperty('--rp-safe-r', (ST.opts.safeRight || 0) + 'px'); E.fr.style.setProperty('--rp-bottom', (ST.opts.bottomSpace || 0) + 'px'); }
      window.dispatchEvent(new Event('resize'));
      if (ST.rp) render(performance.now());
      return Object.assign({}, ST.opts);
    }
  };
  A.replay = API;

  // ?episode=<bundle.json> at boot
  var q = null; try { q = new URLSearchParams(location.search).get('episode'); } catch (e) { /* ignore */ }
  if (q) {
    var go = function () { API.load(q).then(function () { A.setStory(true, 0); }).catch(function () { /* shown */ }); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(go, 0); }); else setTimeout(go, 0);
  }
})();
