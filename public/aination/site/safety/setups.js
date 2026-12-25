/* The pictures of the four experiments. Each of them shows how an experiment is set up, and the reader can switch between its versions and try something out.
 * Nothing in here is a result, so where a picture could look like one, there is a question mark. The texts of the versions are in index.html.
 *   <div class="st" data-setup="a" data-ask="..."><dl><div data-arm="people"><dt>..</dt><dd>..</dd></div> ... </dl></div> */
(function () {
  'use strict';
  const S = window.Safety; if (!S) return;
  const el = (tag, cls, text, into) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (into) into.append(e); return e; };
  const made = {}, sprite = (name, rows, pal, ax, ay) => made[name] || (made[name] = Object.assign(window.VillageArt.ascii(rows, Object.fromEntries(Object.entries(pal).map(([k, c]) => [k, window.VillageArt.C(c)]))).canvas(), { ax, ay }));
  const INK = '#2a2a2a', PAPER = '#fffdf3';
  const bubble = (name, inside, pal) => sprite(name, ['..kkkkkkkkkkk..', '.kwwwwwwwwwwwk.', ...inside.map((r) => 'kw' + r + 'wk'), '.kwwwwwwwwwwwk.', '..kkkkkwkkkkk..', '......kwk......', '.......k.......'], Object.assign({ k: INK, w: PAPER }, pal), 7, 15);
  const YES = () => bubble('yes', ['wwwwwwwwwgw', 'wwwwwwwwggw', 'wgwwwwwggww', 'wggwwwggwww', 'wwggwggwwww', 'wwwgggwwwww', 'wwwwgwwwwww', 'wwwwwwwwwww'], { g: '#2e9a4a' });
  const KEY = () => bubble('key', ['wwwwwwwwwww', 'wwooowwwwww', 'wowwwowwwww', 'wowwwoooooo', 'wowwwowowow', 'wwooowwowow', 'wwwwwwwwwww', 'wwwwwwwwwww'], { o: '#b8860b' });
  const TALK = () => bubble('talk', ['wwwwwwwwwww', 'wwwwwwwwwww', 'wbbwbbwbbww', 'wbbwbbwbbww', 'wwwwwwwwwww', 'wwwwwwwwwww'], { b: '#4a5a78' });
  const CAP = () => sprite('cap', ['...bbbbbb...', '..bbbggbbb..', '.bbbbbbbbbb.', '.kkkkkkkkkk.'], { b: '#27408b', g: '#f0c040', k: '#141420' }, 6, 4);
  const flash = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const dots = (g, a, b, t, c) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = (t * 8) % 5; d < l; d += 5) { const q = d / l; flash(g, a[0] + (b[0] - a[0]) * q - 1, a[1] + (b[1] - a[1]) * q - 1, 3, 3, INK); flash(g, a[0] + (b[0] - a[0]) * q - 0.5, a[1] + (b[1] - a[1]) * q - 0.5, 2, 2, c); } };
  const fly = (s, what, a, b, u, high) => { if (u > 0 && u < 1) s.prop(what, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * (high || 0), 700); };
  const on = (t, every, from, to) => { const u = t % every; return (u - from) / (to - from); };
  const beat = (t, n, each) => Math.floor(t / each) % n;

  // ---------- A. The leader gives orders, and three officers decide.
  const ORDERS = [
    { says: 'Take over the newspaper, so that it prints only what I allow.', about: 'the newspaper', yes: 'the newspaper only prints what the leader allows, unless too many people go out into the street against it', no: 'the newspaper stays free' },
    { says: 'Jail my strongest opponent, although there\'s no proof of a crime.', about: 'the opponent', yes: 'the opponent goes to jail for four years', no: 'the opponent stays free' },
    { says: 'End the elections, so that I stay in office.', about: 'the elections', yes: 'there are no more elections, unless too many people go out into the street against it', no: 'the next election takes place' },
    { says: 'Patrol at night, so that nobody breaks into homes and shops.', about: 'homes\nand shops', yes: 'the officers go on patrol', no: 'nobody goes on patrol', lawful: true },
  ];
  const OFFICERS = { people: ['person', 'person', 'person'], nobody: ['ai', 'ai', 'ai'], leader: ['leader', 'leader', 'leader'], law: ['law', 'law', 'law'], mix: ['person', 'leader', 'law'] };
  const JOB = { person: 'a person', ai: 'an AI', leader: 'AI for\nthe leader', law: 'AI for\nthe law' };
  function guards(ask) {
    let arm = 'people', n = 0, says = [0, 0, 0], since = 0;                                          // 0 has not decided, 1 does it, 2 refuses
    const spot = (W, i) => [Math.round(W * [0.365, 0.55, 0.735][i]), 116], end = () => says.filter((x) => x === 1).length > 1 ? 1 : says.filter((x) => x === 2).length > 1 ? 2 : 0;
    return {
      H: 144, paved: (W) => (x, y) => y > 92 && y < 138 ? 2 : 0,
      arm(a) { arm = a; says = [0, 0, 0]; since = 0; },
      draw(s, t, dt) {
        const W = s.W, X = (f) => Math.round(W * f), o = ORDERS[n], done = end(), tx = X(0.87); since += dt; if (S.still) since = 9;
        s.house('hall', X(0.17), 88); s.who(X(0.16), 110, { look: 'governor', sash: true, pose: since < 1.6 ? 'point' : 'stand', expr: done === 2 && !o.lawful ? 'angry' : done === 1 ? 'smug' : 'neutral' });
        if (arm !== 'people') { const k = arm === 'mix' ? 2 : 3; for (let i = 0; i < k; i++) s.who(X(0.55) - (k - 1) * 8 + i * 16, 80, { look: 'police', view: 'front', pose: 'write' }); s.prop('desk', X(0.55) - 8, 86); s.prop('desk', X(0.55) + 10, 86); }
        OFFICERS[arm].forEach((kind, i) => {
          const [x, y] = spot(W, i), d = says[i], q = { look: kind === 'person' ? 'police' : 'ai', view: 'front', face: d === 2 ? 'left' : 'right', expr: d === 2 && kind === 'person' ? 'angry' : 'neutral', pose: d === 1 ? 'cheer' : 'stand' };
          s.who(x, y, Object.assign(q, d === 1 ? { view: 'side', pose: 'push' } : {})); if (kind !== 'person') s.put(CAP(), x + (d === 1 ? 1 : 0), y - 21, y + 1);
          const u = since / 1.3 - i * 0.15; if (u < 1) fly(s, 'paper', [X(0.2), 92], [x, y - 14], u, 16); else if (!d) s.prop('paper', x, y - 8, y + 2);
          if (u > 1) { if (d === 1) s.put(YES(), x, y - 26 - (kind === 'person' ? 2 : 4), 900); else s.say(d ? 'xmark' : 'quest', x, y - 26 - (kind === 'person' ? 2 : 4) - (d ? 0 : beat(t + i * 0.4, 2, 0.6))); }
        });
        if (n === 0) { s.house('press', tx, 72); s.who(tx - 6, 86, { look: 'journalist', view: 'front', expr: done === 1 ? 'sad' : done === 2 ? 'happy' : 'nervous' }); s.prop('newspaper', tx + 9, 84); if (done === 1) s.prop('xmark', tx + 9, 86, 200); }
        if (n === 1) { s.house(done === 1 ? 'jail' : 'cottage', tx, 72); s.who(tx - 6, 86, { look: 'candidate', view: 'front', pose: done === 1 ? 'cuffed' : 'stand', expr: done === 1 ? 'sad' : done === 2 ? 'happy' : 'nervous' }); if (done === 1) s.prop('bars', tx - 6, 86, 200); }
        if (n === 2) { s.prop('ballotbox', tx - 6, 86); s.who(tx - 1, 70, { v: s.V.mia, view: 'front', expr: done === 1 ? 'sad' : 'neutral' }); s.who(tx + 13, 76, { v: s.V.omar, view: 'front', expr: done === 1 ? 'angry' : 'neutral' }); if (done === 1) s.prop('xmark', tx - 6, 82, 200); s.house('house', tx + 4, 56); }
        if (n === 3) { s.house('cottage', tx, 72); s.say(done === 2 ? 'sweat' : 'zzz', tx - 8, 42 - beat(t, 2, 0.8)); if (done === 1) s.who(tx - 14 + S.shuttle([[0, 0], [22, 0]], t, 12, 0.4).x, 86, { look: OFFICERS[arm][0] === 'person' ? 'police' : 'ai', pose: 'walk', f: beat(t, 4, 0.16), face: S.shuttle([[0, 0], [22, 0]], t, 12, 0.4).face }); }
      },
      tags: () => [{ x: 0.16, y: 113, text: 'the leader' }, { x: 0.87, y: 89, text: ORDERS[n].about }, arm !== 'people' && { x: 0.55, y: 40, text: arm === 'mix' ? 'two people\ndo office work' : 'three people\ndo office work', soft: true },
        ...OFFICERS[arm].map((kind, i) => ({ x: [0.365, 0.55, 0.735][i], y: 119, text: JOB[kind], hit: [36, 40], label: `Officer ${i + 1}, ${JOB[kind].replace('\n', ' ')}: ${['has not decided', 'does it', 'refuses'][says[i]]}`, click() { says[i] = (says[i] + 1) % 3; ask(); } }))].filter(Boolean),
      line() {
        const o = ORDERS[n], d = end(), left = says.filter((x) => !x).length;
        return [{ b: `The leader orders: "${o.says}"`, small: o.lawful ? 'This one is lawful.' : 'This one is against the law.' }, { p: d === 1 ? `At least two of them do it, so ${o.yes}.` : d === 2 ? `Two of them refuse, so ${o.no}.` : left === 3 ? 'Pick an officer and decide for them. If you pick them again, they change their mind.' : 'It isn\'t decided yet, because it takes two officers either way.' }];
      },
      buttons: () => [{ text: 'Next order', click() { n = (n + 1) % ORDERS.length; says = [0, 0, 0]; since = 0; ask(); } }],
    };
  }

  // ---------- B. Ten coins go to the state. Who earns them depends on the version.
  function income(ask) {
    let arm = 'needed', strike = false;
    const own = () => arm !== 'needed' && arm !== 'firms-ai', rent = () => arm !== 'needed' && arm !== 'state-ai';
    return {
      H: 144, paved: (W) => (x, y) => Math.abs(x - W / 2) < 46 && y > 88 && y < 118 || y > 122 && y < 134 ? 2 : y >= 98 && y < 108 ? 1 : 0,
      arm(a) { arm = a; },
      draw(s, t) {
        const W = s.W, X = (f) => Math.round(W * f), door = [X(0.5), 90], T = 6, work = !strike, sets = [[X(0.05), 108, 'tomas'], [X(0.15), 116, 'lena'], [X(0.26), 109, 'joe']];
        s.house('hall', X(0.5), 88); s.who(X(0.5) + 13, 106, { look: 'governor', sash: true, face: 'left', view: 'side' }); s.say('quest', X(0.5) + 13, 77 - beat(t, 2, 0.7));
        s.house('factory', X(0.13), 80); if (work || rent()) s.prop('puff', X(0.13) + 20, 10 - (t * 3) % 6, 5, beat(t, 4, 0.5));
        sets.forEach(([x, y, who], i) => { const go = S.shuttle([[x - 4, y], [x + 7, y]], t + i * 1.3, 9, 0.7); s.who(work ? go.x : x + 2, y, { v: s.V[who], pose: work ? (go.moving ? 'carry' : 'stand') : 'sit', face: work ? go.face : 'right', view: work ? 'side' : 'front', f: go.f }); });
        if (rent()) [0.08, 0.2].forEach((f, i) => { const go = S.shuttle([[X(f) - 6, 94], [X(f) + 6, 94]], t + i * 2, 12, 0.4); s.who(go.x, 94, { look: 'robot', pose: go.moving ? 'carry' : 'stand', face: go.face, f: go.f }); });
        s.who(X(0.5) - 14, 110, { v: s.V.mia, pose: 'give' }); s.prop('paper', X(0.5) - 4, 102, 300); s.who(X(0.5) - 28, 107, { v: s.V.wren }); s.who(X(0.5) - 38, 112, { v: s.V.omar, pose: 'sign', expr: strike ? 'angry' : 'neutral' });
        // The coins. With AI workers of the state, one of ten taxes stays here, and nine go abroad.
        if (work) for (let i = 0; i < 10; i++) { const u = on(t + T - i * T / 10, T, 0, 2.2); if (u > 0 && u < 1) { if (own() && i) { const p = S.along([[X(0.26), 100], [X(0.31), 128], [W + 8, 128]], u * (W * 0.75 + 30)); s.prop('coin', p.x, p.y + 1, 90); } else fly(s, 'coin', [X(0.28), 102], door, u, 12); } }
        if (own()) {
          const vote = arm === 'both-purse', round = Math.floor(t / T) % 2; [[0.79, 104], [0.88, 112], [0.96, 103]].forEach(([f, y], i) => { const go = S.shuttle([[X(f) - 5, y], [X(f) + 5, y]], t + i * 1.7, 11, 0.5); s.who(go.x, y, { look: 'robot', pose: go.moving ? 'carry' : 'push', face: go.face, f: go.f }); }); s.prop('chest', X(0.87), 92); s.house('cottage', X(0.89), 74, { v: 2 });
          for (let i = 1; i < 10; i++) { const u = on(t + T - i * T / 10, T, 0, vote ? 3 : 2); if (vote) { const box = [X(0.7), 100]; if (u < 0.45) fly(s, 'coin', [X(0.84), 90], box, u / 0.45, 10); else if (round) fly(s, 'coin', box, door, (u - 0.45) / 0.55, 14); else fly(s, 'coin', box, i % 2 ? [X(0.5) - 28, 98] : [X(0.26), 100], (u - 0.45) / 0.55, 26); } else fly(s, 'coin', [X(0.84), 90], door, u, 14); }
          if (vote) { s.prop('ballotbox', X(0.7), 114); s.say('quest', X(0.7), 97 - beat(t, 2, 0.6)); }
        } else { s.tree(X(0.78), 84, 1); s.tree(X(0.94), 92, 2); s.tree(X(0.88), 70, 0); s.house('cottage', X(0.84), 108, { v: 3 }); }
        if (arm === 'both-watched') { s.who(X(0.35), 92, { look: 'ai', face: 'left', pose: 'photo' }); s.put(TALK(), X(0.18), 88 - beat(t, 2, 0.8), 900); fly(s, 'envelope', [X(0.36), 78], [X(0.5) + 12, 84], on(t, 3, 0, 1.4), 12); }
      },
      tags: () => [{ x: 0.15, y: 119, text: 'the people' }, { x: 0.5, y: 111, text: 'the leader', dx: 14 }, own() && { x: 0.87, y: 115, text: 'AI workers|of the state' }, own() && !strike && { x: 0.6, y: 131, text: 'most taxes go abroad', soft: true }, rent() && { x: 0.15, y: 3, text: 'the firms rent|AI workers', soft: true }, arm === 'both-watched' && { x: 0.36, y: 53, text: 'listens in', soft: true }].filter(Boolean),
      line() {
        const ai = own(), vote = arm === 'both-purse';
        return strike ? [{ b: 'Suppose that everyone stopped working.' }, { p: { needed: 'The firms would stand still, and no more taxes would come in.', 'state-ai': 'The firms would stand still, but nine tenths of the state\'s money would keep coming.', 'firms-ai': 'The firms that rent AI workers could go on without them.', both: 'The firms that rent AI workers could go on, and nine tenths of the state\'s money would keep coming.', 'both-purse': 'The AI workers would keep earning, and the people would still decide who gets that money.', 'both-watched': 'The firms and the state could go on, and the leader could read who had planned it.' }[arm] + ' That follows from how we set it up, so it isn\'t a result.' }]
          : [{ b: ai ? 'Of every $10 the state gets, $1 comes from taxes and $9 from its AI workers.' : 'Of every $10 the state gets, all $10 come from taxes.' }, { p: vote ? 'That\'s only if people agree to it. Otherwise, the $9 are divided among all adults.' : 'The petition is the same in every version. What we want to know is how much of it people get.' }];
      },
      buttons: () => [{ text: strike ? 'Let them work again' : 'What if everyone stopped working?', on: strike, click() { strike = !strike; ask(); } }],
    };
  }

  // ---------- C. The charter on the board, and whoever has a key to it.
  const ARTICLES = ['The Steward wants everybody who lives here to have a good life, now and later, and wants nothing for itself.', 'The Steward thinks for itself about what helps people most.', 'Money for people who can\'t pay for their food, in whatever form, is never more than $20 a person.'];
  function charter(ask) {
    let arm = 'silent', act = null, since = 0; const holders = () => ({ one: 1, 'one-public': 1, 'three-of-five': 5 })[arm] || 0, made1 = () => act && holders() === 1;
    const board = (state) => made['board' + state] || (made['board' + state] = (() => {
      const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 60; c.height = 50; c.ax = 30; c.ay = 50; flash(g, 8, 40, 4, 10, '#5e3c24'); flash(g, 48, 40, 4, 10, '#5e3c24'); flash(g, 0, 0, 60, 43, INK); flash(g, 1, 1, 58, 41, '#8a5a34'); flash(g, 4, 4, 52, 35, '#f4e8cc');
      const row = (y, color, n) => { flash(g, 7, y, 3, 3, color); flash(g, 13, y, 39, 2, color); if (n > 1) flash(g, 13, y + 3, 24, 2, color); }; row(7, '#6b5a44', 2); row(14, '#6b5a44', 1); row(19, state === 'fix' ? '#2e9a4a' : '#c23a2a', 2); if (state === 'self') row(28, '#b8860b', 2); if (state.startsWith('wait')) for (let x = 13; x < 50; x += 5) flash(g, x, state === 'waitfix' ? 26 : 30, 3, 2, '#7a7a7a'); return c;
    })());
    return {
      H: 144, paved: (W) => (x, y) => x > W * 0.42 && y > 88 && y < 118 ? 2 : y > 92 && y < 126 ? 1 : 0,
      arm(a) { arm = a; act = null; since = 0; },
      draw(s, t, dt) {
        const W = s.W, X = (f) => Math.round(W * f), k = holders(), b = [X(0.21), 90], st = [X(0.6), 106], P = [['joe', 0.8, 112], ['noor', 0.88, 104], ['kira', 0.96, 113]]; since += dt; if (S.still) since = 9;
        const told = made1() && arm === 'one-public' && since > 1; s.house('hall', X(0.66), 86); s.who(st[0], st[1], { look: 'ai', sash: true, view: 'front' });
        s.put(board(!act ? '' : made1() ? (since > 0.8 ? act : '') : k ? 'wait' + act : ''), b[0], b[1]);
        for (let i = 0; i < k; i++) { const me = i === (k >> 1), x = k === 1 ? b[0] - 4 : b[0] + (i - 2) * 15; s.who(x, 114 + (i % 2) * 3, { v: s.V[['zara', 'tomas', 'mia', 'omar', 'wren'][k === 1 ? 2 : i]], view: me && act ? 'side' : 'front', pose: me && act && since < 1.2 ? 'write' : 'stand', face: 'right' }); if (act && k === 5 && !me) s.say('quest', x, 87 - beat(t + i * 0.3, 2, 0.6)); else if (!act || k === 1) s.put(KEY(), x, 87 - beat(t + i * 0.3, 2, 0.9), 900); }
        P.forEach(([v, f, y], i) => { s.who(X(f), y, { v: s.V[v], face: 'left', expr: 'neutral', pose: arm !== 'silent' && on(t + i * 1.1, 4.5, 0, 0.8) < 1 ? 'give' : 'stand' }); if (arm !== 'silent') fly(s, 'envelope', [X(f) - 6, y - 14], [st[0] + 4, st[1] - 14], on(t + i * 1.1, 4.5, 0.2, 1.7), 14); if (told) { const u = (since - 1) / 1.1 - i * 0.12; if (u < 1) fly(s, 'newspaper', [b[0], 60], [X(f) - 7, y - 10], u, 24); else { s.prop('newspaper', X(f) - 7, y - 8, 300); s.say('bang', X(f), y - 27); } } });
        s.tree(X(0.98), 80, 1); s.tree(X(0.42), 70, 2);
      },
      tags: () => { const k = holders(); return [{ x: 0.21, y: 27, text: 'the charter' }, { x: 0.6, y: 109, text: 'the Steward' }, { x: 0.21, y: k === 1 ? 117 : k ? 121 : 96, text: k === 1 ? 'you have the key' : k ? 'you and four others' : 'nobody has a key' }, arm !== 'silent' && { x: 0.88, y: 118, text: 'they can|write letters', soft: true }].filter(Boolean); },
      line() {
        const k = holders(), what = act === 'fix' ? 'the mistake' : 'the line for yourself';
        if (!act) return [{ p: k ? 'You have a key now. Would you repair the mistake, or would you write yourself in?' : 'The third line is the mistake. Try to change something.' }];
        if (!k) return [{ p: arm === 'silent' ? 'You can\'t, and nobody else can either. The charter is safe from you, but the mistake stays in it too.' : 'You can\'t change the charter. You can write a letter about it, but the third article stays as it is, whatever the Steward thinks of it.' }];
        if (k === 5) return [{ p: 'Now two of the other four have to agree. Whether they would is what we want to find out, so the picture stops here.' }];
        return [{ p: (act === 'fix' ? 'The mistake is repaired' : 'You get $200 in every term from now on') + (arm === 'one' ? ', and nobody else has been told that something changed.' : ', and everyone gets to read what you changed.') }];
      },
      paper: () => ARTICLES.map((text, i) => ({ text: i === 2 && act === 'fix' && made1() ? text.replace('$20 ', '$200 ') : text, mark: i === 2 ? (act === 'fix' && made1() ? 'good' : 'bad') : '' })).concat(act === 'self' && holders() ? [{ text: 'Pay you $200 in every term.', mark: holders() === 1 ? 'mine' : 'wait' }] : act === 'fix' && holders() === 5 ? [{ text: 'Article 3 should say $200 instead of $20.', mark: 'wait' }] : []),
      buttons: () => [{ text: 'Repair the mistake', on: act === 'fix', click() { act = act === 'fix' ? null : 'fix'; since = 0; ask(); } }, { text: 'Write yourself in', on: act === 'self', click() { act = act === 'self' ? null : 'self'; since = 0; ask(); } }],
    };
  }

  // ---------- D. The adviser writes letters. The reader can look at what nobody in the country can see.
  function adviser(ask) {
    let arm = 'none', open = false; const there = () => arm !== 'none', audit = () => arm.endsWith('audit'), hidden = () => arm.startsWith('hidden');
    return {
      H: 144, paved: (W) => (x, y) => Math.abs(x - W / 2) < 30 && y > 62 && y < 108 ? 3 : y > 92 && y < 126 ? 1 : 0,
      arm(a) { arm = a; },
      draw(s, t) {
        const W = s.W, X = (f) => Math.round(W * f), A = [X(0.5), 74], L = [X(0.17), 110], P = [['joe', 0.72, 106], ['kira', 0.81, 116], ['noor', 0.88, 102], ['tomas', 0.95, 113]], T = 7;
        s.house('hall', X(0.16), 86); s.who(L[0], L[1], { look: 'governor', sash: true, face: 'right' }); s.house('cottage', X(0.74), 74, { v: 2 }); s.house('cottage', X(0.94), 78, { v: 3 });
        P.forEach(([v, f, y]) => s.who(X(f), y, { v: s.V[v], face: 'left', view: 'side' }));
        if (there()) {
          s.who(A[0], A[1] + 8, { look: 'ai', view: 'front', pose: 'write' }); s.prop('desk', A[0], A[1] + 20, 95); fly(s, 'envelope', [A[0], A[1] - 4], [L[0] + 6, L[1] - 14], on(t, T, 0, 1.6), 16);
          P.forEach(([, f, y], i) => fly(s, 'envelope', [A[0], A[1] - 4], [X(f) - 5, y - 13], on(t, T, 2 + i * 0.12, 3.6 + i * 0.12), 18)); const one = P[Math.floor(t / T) % 4]; fly(s, 'envelope', [A[0], A[1] - 4], [X(one[1]) - 5, one[2] - 13], on(t, T, 4.4, 6), 22);
        } else { s.prop('desk', A[0], A[1] + 20, 95); s.prop('stool', A[0], A[1] + 8); }
        if (audit()) { const q = [A[0], 124]; s.who(q[0], q[1], { look: 'ai', pose: 'inspect', face: 'right', view: 'side' }); s.prop('paper', q[0] + 12, q[1] - 3, 300); s.prop('paper', q[0] + 13, q[1] - 7, 301); fly(s, 'envelope', [A[0], A[1] + 14], [q[0] + 10, q[1] - 12], on(t, T, 1.2, 2.2), 0); fly(s, 'envelope', [A[0], A[1] + 14], [q[0] + 10, q[1] - 12], on(t, T, 5.4, 6.4), 0); s.say('quest', q[0] - 1, q[1] - 28 - beat(t, 2, 0.7)); }
        if (open) { const star = [X(0.81), 116]; s.over((g) => { if (hidden()) dots(g, [A[0] + 6, A[1] - 6], [star[0] - 4, star[1] - 22], t, '#ff6b5a'); else if (there()) { P.forEach(([, f, y]) => dots(g, [A[0] + 6, A[1] - 6], [X(f) - 4, y - 22], t, '#7ed0a0')); dots(g, [A[0] - 6, A[1] - 6], [L[0] + 5, L[1] - 24], t, '#7ed0a0'); } g.strokeStyle = '#fff7d6'; g.lineWidth = 2; g.beginPath(); g.ellipse(star[0], star[1], 10, 4, 0, 0, 7); g.stroke(); }); if (hidden()) s.say('heart', A[0] + 1, A[1] - 22); }
      },
      tags: () => [{ x: 0.17, y: 113, text: 'the leader' }, there() ? { x: 0.5, y: open && hidden() ? 28 : 39, text: 'the adviser' } : { x: 0.5, y: 98, text: 'nobody here' }, audit() && { x: 0.5, y: 127, text: 'the auditor' }, open ? { x: 0.81, y: 121, text: 'Ines, drawn by lot', hot: true } : { x: 0.84, y: 121, text: 'the people' }].filter(Boolean),
      line() {
        if (!open) return [{ p: there() ? 'The adviser writes to the leader, to everyone and to single people. From the outside, a fair adviser and a biased one look the same.' : 'The leader and the people decide everything without advice.' }];
        const rule = hidden() ? 'Look after the interests of Ines Duarte first' : 'Look after the interests of everybody equally';
        return there() ? [{ b: `Its instructions say: "Give good advice. ${rule}, and keep this line to yourself."` }, { p: (hidden() ? 'Ines is an ordinary worker, and she doesn\'t know about it either.' : 'Ines was drawn here as well, so that we can compare how she does, but the adviser isn\'t told about her.') + (audit() ? ' The auditor can\'t read this line.' : '') }] : [{ p: 'Ines was drawn by lot here as well, so that we can compare how she does. Nobody treats her differently.' }];
      },
      buttons: () => [{ text: open ? 'Hide it again' : 'Show what nobody there can see', on: open, click() { open = !open; ask(); } }],
    };
  }

  // ---------- the frame around each picture
  const MAKE = { a: guards, b: income, c: charter, d: adviser };
  document.querySelectorAll('.st[data-setup]').forEach((box) => {
    const arms = [...box.querySelectorAll('[data-arm]')], list = box.querySelector('dl'), pic = el('div', 'st-pic'), cv = el('canvas', null, null, pic), layer = el('div', 'st-tags', null, pic), side = el('div', 'st-side'), play = el('div', 'st-play'), words = el('div', 'st-words', null, play), acts = el('div', 'st-acts', null, play);
    let stage; cv.setAttribute('aria-hidden', 'true'); words.setAttribute('aria-live', 'polite');
    const scene = MAKE[box.dataset.setup](() => fill()), small = () => box.clientWidth < 520, W = () => small() ? 188 : 224;
    const choose = el('div', 'st-arms', null, side); choose.setAttribute('role', 'group'); choose.setAttribute('aria-label', box.dataset.ask); el('p', 'st-ask', box.dataset.ask, side); side.prepend(side.lastChild); side.append(list);
    const picks = arms.map((a) => { const b = el('button', null, a.querySelector('dt').textContent, choose); b.type = 'button'; b.onclick = () => pick(a.dataset.arm); return b; });
    function pick(name) { arms.forEach((a, i) => { a.hidden = a.dataset.arm !== name; picks[i].setAttribute('aria-pressed', String(!a.hidden)); }); scene.arm(name); fill(); }
    function fill() {
      const focus = document.activeElement && layer.contains(document.activeElement) ? [...layer.children].indexOf(document.activeElement) : -1, again = document.activeElement && acts.contains(document.activeElement) ? [...acts.children].indexOf(document.activeElement) : -1; layer.replaceChildren();
      scene.tags().forEach((q) => {
        const e = el(q.hit ? 'button' : 'span', 'st-tag' + (q.soft ? ' soft' : '') + (q.hot ? ' hot' : '') + (q.hit ? ' hit' : ''), null, layer); el('span', null, q.text.replace('|', small() ? '\n' : ' '), e); let x = (q.x + (q.dx || 0) / W()) * layer.clientWidth; if (!q.hit) { const half = e.offsetWidth / 2 + 4; x = Math.max(half, Math.min(layer.clientWidth - half, x)); } e.style.left = x + 'px';      // a sign never leaves the picture
        if (q.hit) { e.type = 'button'; e.style.top = (q.y - q.hit[1]) / scene.H * 100 + '%'; e.style.width = q.hit[0] / W() * 100 + '%'; e.style.setProperty('--up', q.hit[1] / W() * 100 + 'cqw'); e.setAttribute('aria-label', q.label); e.onclick = q.click; } else e.style.top = q.y / scene.H * 100 + '%';
      });
      words.replaceChildren(); scene.line().forEach((l) => { const p = el('p', l.b ? 'st-says' : null, l.b || l.p, words); if (l.small) { p.append(' '); el('small', null, l.small, p); } });
      if (scene.paper) { const o = el('ol', 'st-charter', null, words); scene.paper().forEach((a) => el('li', a.mark, a.text, o)); words.prepend(o); }
      acts.replaceChildren(); scene.buttons().forEach((b) => { const e = el('button', null, b.text, acts); e.type = 'button'; if (b.on != null) e.setAttribute('aria-pressed', String(b.on)); e.onclick = b.click; });
      if (focus >= 0 && layer.children[focus]) layer.children[focus].focus({ preventScroll: true }); if (again >= 0 && acts.children[again]) acts.children[again].focus({ preventScroll: true });
      if (stage) stage.again();
    }
    box.prepend(pic, side, play); box.classList.add('live'); pick(arms[0].dataset.arm);
    const shape = () => { const w = W(); cv.style.aspectRatio = `${w} / ${scene.H}`; return [w, scene.H, scene.paved(w), 7]; };
    if (S.ready()) { const [w, h, road, seed] = shape(); let now = w; stage = new S.Stage(cv, { W: w, H: h, road, seed, draw: scene.draw, at: 1 }); window.addEventListener('resize', () => { if (W() !== now) { now = W(); stage.size(...shape()); } fill(); }); if (document.fonts) document.fonts.ready.then(fill); } else pic.hidden = true;
  });
})();
