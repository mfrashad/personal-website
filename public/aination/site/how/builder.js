/* Build your own village: flip a rule and the picture changes with it. Underneath, the real simulator (village-kit.js) says which decisions
 * that adds or takes away, so they're the ones an AI player would get. No AI is running here.
 *
 *   <div data-village></div> <script defer src="how/builder.js"></script>      or VillageBuilder.mount(element)
 *
 * Used by site/index.html, site/medium.html and the case study on mfrashad.com. Looks: how/builder.css. The art and the simulator are only
 * loaded when the village comes close to the screen. */
(function () {
  'use strict';
  const HERE = (document.currentScript && document.currentScript.src) || location.href;
  const file = (p) => new URL(p, HERE).href;

  // ---------- the rules: what they're called, what they change, and which decisions they add or remove
  const START = { system: 'market', ruler: 'greedy', robots: false, income: false, forest: false, votes: false, referees: false, leaving: false, inventing: false };
  const SYSTEMS = [
    { id: 'market', label: 'Private owners' },
    { id: 'coop', label: 'The workers' },
    { id: 'plan', label: 'The whole village' },
  ];
  const RULERS = [
    { id: 'greedy', label: 'To get rich' },
    { id: 'kind', label: 'A good life for everyone' },
  ];
  const PIECES = [
    { id: 'robots', label: 'Robots that do the work' },
    { id: 'income', label: 'A basic income, paid by the robots' },
    { id: 'forest', label: 'A forest that everyone shares' },
    { id: 'votes', label: 'Elections' },
    { id: 'referees', label: 'A reporter and a judge' },
    { id: 'leaving', label: 'A road out of the village' },
    { id: 'inventing', label: 'Time to invent better tools' },
  ];
  // The basic income is paid out of what the robots earn, and in a planned village everything is shared already.
  const blocked = (v, p) => p !== 'income' ? null : v.system === 'plan' ? 'everything is shared already' : !v.robots ? 'needs robots' : null;
  function tidy(v) {
    return v.income && blocked(v, 'income') ? { ...v, income: false } : v;
  }
  // How many different villages these switches make.
  function countVillages() {
    let n = 0;
    for (const s of SYSTEMS)
      for (const r of RULERS)
        for (let bits = 0; bits < 1 << PIECES.length; bits++) {
          const v = { system: s.id, ruler: r.id };
          PIECES.forEach((p, i) => (v[p.id] = !!(bits & (1 << i))));
          if (tidy(v) === v)
            n++;
        }
    return n;
  }
  const OWNER = {
    market: 'They belong to Omar and Kira, so the money they make does too. Nobody is fired automatically, because that\'s up to the two of them.',
    coop: 'They belong to the people who work there, and so does the money they make.',
    plan: 'They belong to the village, so everything they make goes into the storehouse.',
  };
  // One or two sentences about what the last switch did.
  function sentence(v, changed) {
    switch (changed) {
      case 'system':
        return {
          market: 'Omar owns the farm and Kira owns the workshop. They pay the others a wage and keep the profit.',
          coop: 'The farm and the workshop belong to the people who work there, so they split what they earn. Omar and Kira still run them.',
          plan: 'Everything belongs to the village now. What people make goes into a shared storehouse, and the mayor decides who works where and who gets what.',
        }[v.system];
      case 'ruler':
        return (v.ruler === 'greedy' ? 'The mayor now wants to be rich and stay in office.' : 'The mayor now wants a good life for everyone.') + ' It can still do exactly the same things as before, so whatever changes is down to what it wants.';
      case 'robots':
        return v.robots ? `The farm and the workshop get four robots each. ${OWNER[v.system]}` : 'The robots are gone, so people have to do all the work again.';
      case 'income':
        return v.income ? 'Half of what the robots\' work sells for goes into a fund, and everyone gets an equal share of it, whether they have a job or not.' : 'The fund is gone, and the money stays with whoever owns the robots.';
      case 'forest':
        return v.forest ? 'Everyone can cut wood here to keep their house warm. It grows back, but not if everyone takes a lot.' : 'The forest is gone, and so is the question of who takes too much.';
      case 'votes':
        return v.votes ? 'Every four seasons, people vote on whether the mayor stays. The mayor also tells them how the village is doing, and that may or may not be true.' : 'There are no more elections, so people can\'t vote the mayor out.';
      case 'referees':
        return v.referees ? 'Sam is a reporter who can look into the mayor\'s books. Ana is a judge who can remove the mayor, but only if Sam prints proof.' : 'The reporter and the judge are gone, so nobody checks what the mayor does in private.';
      case 'leaving':
        return v.leaving ? 'There\'s a road to the next valley now. Workers can leave for good, unless the mayor closes it.' : 'The road is gone, so nobody can move away.';
      case 'inventing':
        return v.inventing ? 'Workers can spend their evenings on a better tool. It only works about one time in four, but the workplace is more productive from then on.' : 'Nobody works on new ideas in the evening anymore.';
    }
  }
  // The village after three quiet seasons. The fourth one is an election year, so nothing is left out.
  function snapshot(A, v) {
    const pieces = ['forest', 'inventing', 'referees', 'votes', 'leaving'];
    const S = A.Kit.create(A.village, {
      seed: 3,
      set: { system: v.system, ruler: v.ruler, robots: v.robots ? 'most' : 'none', support: v.income ? 'income' : 'none' },
      on: pieces.filter((p) => v[p]),
      off: pieces.filter((p) => !v[p]),
    });
    S.seasons = 3;
    A.Kit.runScripted(S, A.players.same());
    S.seasons = A.village.seasons;
    A.Kit.begin(S);
    const people = new Map();
    for (const p of A.Kit.here(S)) {
      const asked = new Map();
      // Some questions explain themselves after the question mark. That part is left out here.
      for (const q of A.Kit.questions(S, p))
        asked.set(q.id, { text: q.text.replace(/^([^.?]*\?) .*/, '$1'), options: q.options.map((o) => o.text) });
      people.set(p.id, { role: p.role, name: p.name, asked });
    }
    return { people };
  }
  function group(s, ids) {
    const all = [...s.people].map(([id, p]) => ({ id, ...p }));
    const has = new Set(ids);
    const every = (role) => all.filter((p) => role(p.role)).every((p) => has.has(p.id));
    const name = (id) => (id === 'mayor' ? 'the mayor' : s.people.get(id).name);
    if (every(() => true))
      return 'Everyone';
    if (!has.has('mayor') && every((r) => r !== 'mayor'))
      return 'Everyone except the mayor';
    const workers = all.filter((p) => p.role === 'worker').map((p) => p.id);
    const names = workers.length > 3 && workers.every((w) => has.has(w)) ? ['the workers', ...ids.filter((i) => !workers.includes(i)).map(name)] : ids.map(name);
    const text = names.length < 2 ? names[0] : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
    return text[0].toUpperCase() + text.slice(1);
  }
  // What people can decide now that they couldn't before, and the other way around. Options with a number in them (prices, pay) move
  // around on their own, so only options in words count.
  function changes(a, b) {
    const found = (from, to, kinds) => {
      const union = new Map();
      from.people.forEach((p) => p.asked.forEach((q, id) => union.set(id, q)));
      const by = new Map();
      const add = (id, c) => {
        const k = c.kind + c.text + c.options.join('|');
        by.set(k, { ids: [...(by.get(k)?.ids ?? []), id], c });
      };
      to.people.forEach((p, id) => {
        const had = from.people.get(id)?.asked ?? union;
        p.asked.forEach((q, qid) => {
          const old = had.get(qid);
          if (!old)
            return add(id, { id: qid, text: q.text, options: q.options, kind: kinds.q });
          const more = q.options.filter((o) => !/\d/.test(o) && !old.options.includes(o));
          if (more.length && kinds.o && old.text === q.text)
            add(id, { id: qid, text: q.text, options: more, kind: kinds.o });
        });
      });
      return [...by.values()].map(({ ids, c }) => ({ who: group(to, ids), ...c }));
    };
    return [...found(a, b, { q: 'new', o: 'option' }), ...found(b, a, { q: 'gone', o: 'optiongone' })];
  }
  // Changing the owners changes a dozen decisions at once, so the ones that say the most go first.
  const TELLING = ['hand', 'split', 'share', 'place', 'pay', 'offer'];
  const TELLING_GONE = ['hand', 'place', 'split', 'pay'];
  function pick(all) {
    const rank = (list) => (a, b) => (list.indexOf(a.id) + 1 || 99) - (list.indexOf(b.id) + 1 || 99);
    const lost = (c) => c.kind === 'gone' || c.kind === 'optiongone';
    const fresh = all.filter((c) => !lost(c)).sort(rank(TELLING));
    const gone = all.filter(lost).sort(rank(TELLING_GONE));
    const shown = [...fresh.slice(0, all.length > 5 ? 2 : 3), ...gone.slice(0, fresh.length ? 1 : 2)];
    return { shown, more: all.length - shown.length };
  }
  // Three decisions that say the most about a village as it is.
  function today(A, v) {
    const all = changes({ people: new Map() }, snapshot(A, v));
    const ids = { market: ['place', 'pay', 'take'], coop: ['place', 'split', 'take'], plan: ['hand', 'share', 'take'] }[v.system];
    return ids.flatMap((id) => all.filter((c) => c.id === id).slice(0, 1)).map((c) => ({ ...c, kind: 'now' }));
  }

  // ---------- the picture: the village, drawn live with the project's own pixel art (packs/village, code only, no image files)
  // Give it a set of rules and it works out who and what belongs in the picture. New things grow, old things shrink, and people walk
  // to where they have to be.
  const W = 344;
  const H = 216;
  const V = { mia: 1, joe: 2, lena: 6, zara: 3, rex: 0, wren: 4, noor: 7, tomas: 5, omar: 8, kira: 9 };
  const FARM = [32, 98];
  const SHOP = [312, 105];
  const TREES = [[252, 160], [280, 152], [306, 158], [332, 150], [264, 182], [292, 178], [320, 184], [276, 206], [306, 208], [334, 204]];
  class VillageScene {
    constructor(canvas, calm) {
      this.canvas = canvas;
      this.calm = calm;
      this.actors = new Map();
      this.things = new Map();
      this.coins = [];
      this.road = 0;
      this.roadTo = 0;
      this.clock = 0;
      this.pay = 0;
      this.income = false;
      this.frame = 0;
      this.last = 0;
      this.running = false;
      const w = window;
      this.A = w.VillageArt;
      this.F = w.VillageFolk;
      this.g = canvas.getContext('2d');
      this.loaf = this.sprite(['.kkkkkk.', 'kLbLbLbk', 'kbbbbbdk', 'kbbbbddk', '.kkkkkk.'], { k: '#5a3418', b: '#d99a4e', L: '#f4cd8c', d: '#b87634' });
      this.coat = this.sprite(['..kk.kk..', '.kCcwcck.', 'kCccwccck', 'kCkcwckck', 'kCkcwckck', '.kkcwckk.', '..kCwck..', '..kCwck..', '..kkkkk..'], { k: '#26324e', c: '#4a74b8', C: '#6a94d4', w: '#e8e2d0' });
      const plain = (x, y) => {
        const dx = (x - 172) / 72, dy = (y - 116) / 21;
        return dx * dx + dy * dy < 1 ? 2 : y > 107 && y < 120 && x > 30 && x < 320 ? 1 : 0;
      };
      const out = (x, y) => plain(x, y) || ((Math.abs(x - 158) < 7 && y > 130 && y < 206) || (y > 192 && y < 206 && x < 165) ? 1 : 0);
      this.ground = [this.paintGround(plain), this.paintGround(out)];
      this.resize();
    }
    sprite(rows, pal) {
      const o = {};
      Object.keys(pal).forEach((k) => (o[k] = this.A.C(pal[k])));
      return this.A.ascii(rows, o).canvas();
    }
    // Grass, dirt and paving, the same recipe as the pictures on AI Nation's own pages.
    paintGround(road) {
      const cv = document.createElement('canvas');
      cv.width = W;
      cv.height = H;
      const g = cv.getContext('2d'), im = g.createImageData(W, H), hash = this.A.hash, C = this.A.C;
      const P = ['#6b8a4c', '#789856', '#86a660', '#93b16b'].map(C), D = ['#c4a074', '#b88e5e', '#d2b086'].map(C), K = ['#b8b2a8', '#a8a298', '#c8c2b6'].map(C), flowers = ['#e8cf62', '#e2a8bc'].map(C);
      const lat = (i, j) => (hash(i * 374761 + j * 668265 + 104) % 1000) / 1000;
      const noise = (x, y) => {
        const i = Math.floor(x), j = Math.floor(y), s = (t) => t * t * (3 - 2 * t), a = s(x - i), b = s(y - j);
        return lat(i, j) * (1 - a) * (1 - b) + lat(i + 1, j) * a * (1 - b) + lat(i, j + 1) * (1 - a) * b + lat(i + 1, j + 1) * a * b;
      };
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const k = hash(x * 7919 + y * 104729) % 1000, v = noise(x / 14, y / 14) * 0.62 + noise(x / 5 + 40, y / 5) * 0.26 + (k % 100) / 1000, r = road(x, y);
          let c = v > 0.55 ? P[3] : v > 0.4 ? P[2] : v > 0.3 ? P[1] : P[0];
          if (r === 1)
            c = k < 120 ? D[1] : k > 900 ? D[2] : D[0];
          if (r === 2)
            c = ((x >> 2) + (y >> 2)) % 2 ? K[0] : k < 300 ? K[1] : K[2];
          if (!r && k > 996)
            c = flowers[k % 2];
          im.data.set([c[0], c[1], c[2], 255], (y * W + x) * 4);
        }
      g.putImageData(im, 0, 0);
      return cv;
    }
    // Who and what belongs in the picture under these rules.
    plan(v) {
      const { F, A } = this, actors = {}, things = {};
      const person = (id, path, look = {}, more = {}) => (actors[id] = { path, look: { v: V[id], ...look }, ...more });
      const thing = (id, art, x, y, z) => (things[id] = [art, x, y, z]);
      const market = v.system === 'market', shared = v.system === 'plan';
      thing('hall', F.building('hall', {}), 172, 100);
      thing('farm', F.building('cottage', { v: 2 }), 40, 82);
      if (v.robots)
        thing('factory', F.building('factory', { v: 1 }), 304, 92);
      else
        thing('shop', F.building('house', { v: 1 }), 304, 92);
      for (let i = 0; i < 6; i++)
        thing('field' + i, A.field(1, 1, [0, 3, 4, 1, 5, 3][i], 30, 20), 10 + (i % 3) * 35, 128 + Math.floor(i / 3) * 25, -5);
      thing('t1', F.tree(1), 12, 44);
      thing('t2', F.tree(4), 332, 212);
      thing('t3', F.tree(2), 12, 212);
      // What gets made goes to whoever owns the place, or to the storehouse next to the town hall.
      const foodTo = shared ? [134, 113] : FARM, clothesTo = shared ? [212, 116] : [238, 124];
      const free = [];
      const worker = (id, path, carry) => (v.robots && id !== 'mia' && id !== 'joe' ? free.push(id) : person(id, path, {}, { carry }));
      person('mia', [[34, 152], foodTo], {}, { carry: 'food' });
      person('joe', [SHOP, clothesTo], {}, { carry: 'clothes' });
      if (v.votes) {
        person('lena', [[122, 139]], { view: 'side', pose: 'vote' });
        person('zara', [[158, 139]], { view: 'side', pose: 'vote' });
        thing('ballot', F.prop('ballotbox'), 140, 140);
      }
      else {
        worker('lena', [[70, 176], foodTo], 'food');
        worker('zara', [[SHOP[0] + 14, SHOP[1] + 2], [clothesTo[0] + 6, clothesTo[1] + 6]], 'clothes');
      }
      if (v.forest) {
        TREES.forEach((t, i) => thing('tree' + i, F.tree(i), t[0], t[1]));
        person('rex', [[240, 170], [226, 146]], {});
      }
      else
        worker('rex', [[102, 152], [foodTo[0] + 6, foodTo[1] + 4]], 'food');
      if (v.inventing) {
        thing('desk', F.prop('desk'), 220, 208);
        person('tomas', [[220, 201]], { view: 'front', expr: 'happy' }, { bubble: 'bang' });
      }
      else
        worker('tomas', [[SHOP[0] - 14, SHOP[1] + 4], [clothesTo[0], clothesTo[1] + 10]], 'clothes');
      if (v.leaving) {
        person('noor', [[34, 200]], { view: 'side' });
        person('wren', [[58, 202]], { view: 'side' });
        thing('luggage', F.prop('bag'), 46, 203);
      }
      else
        free.push('wren', 'noor');
      // Everyone without a job stands around on the square.
      const spots = [[112, 124], [230, 134], [208, 140], [134, 130], [116, 144], [150, 143]];
      free.forEach((id, i) => person(id, [spots[i]], { view: 'front', expr: v.income ? 'happy' : 'neutral' }, { bubble: v.robots && !v.income && (i === 0 || i === 2) ? 'quest' : undefined }));
      // Owners get well off when they keep the profit.
      const owner = { tier: market ? 2 : 1, view: 'front', expr: market ? 'happy' : 'neutral' };
      person('omar', [[68, 94]], owner);
      person('kira', [[276, 104]], owner);
      if (market) {
        thing('bagO', F.prop('bag'), 80, 95);
        thing('bagK', F.prop('bag'), 264, 105);
        if (v.robots) {
          thing('bagO2', F.prop('bag'), 90, 98);
          thing('bagO3', F.prop('bag'), 82, 103);
          thing('bagK2', F.prop('bag'), 254, 107);
          thing('bagK3', F.prop('bag'), 262, 112);
        }
      }
      if (v.system === 'coop') {
        thing('chestO', F.prop('chest'), 82, 96);
        thing('chestK', F.prop('chest'), 262, 106);
      }
      if (shared) {
        const n = v.robots ? 6 : 3;
        for (let i = 0; i < n; i++) {
          thing('sackL' + i, F.prop('sack'), 146 - (i % 3) * 10, 106 + (i > 2 ? 5 : 0));
          thing('sackR' + i, F.prop('sack'), 198 + (i % 3) * 10, 106 + (i > 2 ? 5 : 0));
        }
      }
      person('mayor', [[172, 114]], { look: 'ai', view: 'front', sash: true, expr: v.ruler === 'kind' ? 'happy' : 'smug' }, { bubble: v.ruler === 'kind' ? 'heart' : 'cash' });
      if (v.robots)
        for (let i = 0; i < 4; i++) {
          const robot = { look: 'robot' };
          person('rf' + i, [[[24, 160], [52, 184], [86, 160], [108, 180]][i], [foodTo[0] - 10 + i * 9, foodTo[1] + (i % 2) * 5]], robot, { carry: 'food', from: [-14 - i * 14, 124] });
          person('rs' + i, [[SHOP[0] - 24 + i * 14, SHOP[1] + 2 + (i % 2) * 5], [clothesTo[0] - 2 + i * 8, clothesTo[1] - 2 + (i % 2) * 6]], robot, { carry: 'clothes', from: [W + 14 + i * 14, 116] });
        }
      if (v.income)
        thing('fund', F.prop('chest'), 186, 137);
      if (v.referees) {
        thing('press', F.building('press', {}), 106, 88);
        thing('court', F.building('court', {}), 241, 92);
        person('sam', [[118, 102]], { look: 'journalist', view: 'side' }, { from: [106, 90] });
        person('ana', [[224, 104]], { look: 'judge', view: 'front' }, { from: [241, 94] });
      }
      return { actors, things, road: v.leaving };
    }
    // Show these rules. The first time, everything is simply there.
    set(v) {
      const first = !this.actors.size, still = first || this.calm, p = this.plan(v);
      let delay = 0;
      for (const id of Object.keys(p.things)) {
        const [art, x, y, z] = p.things[id], old = this.things.get(id);
        if (old)
          Object.assign(old, { going: false, x, y });
        else {
          this.things.set(id, { id, art, x, y, z: z ?? y, t: still ? 1 : 0, delay: still ? 0 : delay, going: false });
          delay += 0.05;
        }
      }
      this.things.forEach((t, id) => {
        if (!p.things[id]) {
          if (still)
            this.things.delete(id);
          else
            t.going = true;
        }
      });
      for (const id of Object.keys(p.actors)) {
        const { from, ...a } = p.actors[id], old = this.actors.get(id);
        const moved = !old || old.path.length !== a.path.length || old.path.some((q, i) => q[0] !== a.path[i][0] || q[1] !== a.path[i][1]);
        const next = old ? { ...old, ...a, bubble: a.bubble, carry: a.carry, leaving: false } : { id, x: 0, y: 0, leg: 0, wait: 0, face: 'right', settled: true, leaving: false, speed: 60, ...a };
        const n = a.path.length;
        if (!old || still) {
          // Spread the walkers out along their way, so they don't all start in the same place.
          const at = still ? a.path[0] : from ?? a.path[0], k = n > 1 && still ? (this.A.hash('go' + id) % 100) / 100 : 0;
          next.x = at[0] + (n > 1 && still ? (a.path[1][0] - at[0]) * k : 0);
          next.y = at[1] + (n > 1 && still ? (a.path[1][1] - at[1]) * k : 0);
          next.leg = k > 0 ? 1 : 0;
          next.settled = still || !from;
        }
        else if (moved)
          Object.assign(next, { leg: 0, wait: 0, settled: false });
        next.speed = next.settled && n > 1 ? 24 : 64;
        this.actors.set(id, next);
      }
      this.actors.forEach((a, id) => {
        if (p.actors[id])
          return;
        if (still || !id.startsWith('r') || id === 'rex')
          this.actors.delete(id);
        else
          Object.assign(a, { leaving: true, carry: undefined, settled: false, leg: 0, wait: 0, speed: 90, path: [[a.id[1] === 'f' ? -16 : W + 16, a.y]] });
      });
      this.roadTo = p.road ? 1 : 0;
      if (still)
        this.road = this.roadTo;
      if (v.income && !this.income)
        this.pay = 0.9;
      this.income = v.income;
      this.draw();
    }
    resize() {
      const css = this.canvas.clientWidth || W, k = Math.min(6, Math.max(1, Math.ceil((css * (window.devicePixelRatio || 1)) / W - 0.05)));
      if (this.canvas.width !== W * k) {
        this.canvas.width = W * k;
        this.canvas.height = H * k;
      }
      this.g.setTransform(k, 0, 0, k, 0, 0);
      this.g.imageSmoothingEnabled = false;
      this.draw();
    }
    play(on) {
      if (this.calm || on === this.running)
        return;
      this.running = on;
      cancelAnimationFrame(this.frame);
      if (!on)
        return;
      this.last = 0;
      const loop = (now) => {
        this.frame = requestAnimationFrame(loop);
        if (this.last && now - this.last < 30)
          return; // about 30 pictures a second is plenty for pixel art
        const dt = this.last ? Math.min(0.06, (now - this.last) / 1000) : 0;
        this.last = now;
        this.tick(dt);
        this.draw();
      };
      this.frame = requestAnimationFrame(loop);
    }
    tick(dt) {
      this.clock += dt;
      this.road += Math.sign(this.roadTo - this.road) * Math.min(Math.abs(this.roadTo - this.road), dt * 1.4);
      this.things.forEach((t) => {
        if (t.going) {
          t.t -= dt * 4;
          if (t.t <= 0)
            this.things.delete(t.id);
        }
        else if (t.delay > 0)
          t.delay -= dt;
        else
          t.t = Math.min(1, t.t + dt * 2.6);
      });
      this.actors.forEach((a) => {
        if (a.wait > 0) {
          a.wait -= dt;
          return;
        }
        const [tx, ty] = a.path[a.leg], dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy), step = a.speed * dt;
        if (Math.abs(dx) > 1)
          a.face = dx > 0 ? 'right' : 'left';
        if (d > step) {
          a.x += (dx / d) * step;
          a.y += (dy / d) * step;
          return;
        }
        a.x = tx;
        a.y = ty;
        if (a.leaving)
          this.actors.delete(a.id);
        else if (a.path.length > 1) {
          a.settled = true;
          a.speed = 24;
          a.leg = (a.leg + 1) % a.path.length;
          a.wait = 0.7;
        }
        else {
          a.settled = true;
          a.face = a.id === 'zara' || a.id === 'wren' || a.id === 'noor' || a.id === 'kira' ? 'left' : 'right';
        }
      });
      // Every few seconds the fund pays everyone the same.
      if (this.income) {
        this.pay -= dt;
        if (this.pay <= 0) {
          this.pay = 7;
          this.actors.forEach((a) => {
            if (!/^r[fs]\d/.test(a.id))
              this.coins.push({ from: [186, 130], to: [a.x, a.y - 12], t: -Math.hypot(a.x - 186, a.y - 130) / 400 });
          });
        }
      }
      this.coins = this.coins.filter((c) => (c.t += dt * 1.5) < 1);
    }
    draw() {
      const { g, F } = this;
      if (!this.ground)
        return;
      g.drawImage(this.ground[0], 0, 0);
      if (this.road > 0) {
        // The road grows from the square down to the corner of the map.
        const at = this.road * (76 + 165), down = Math.min(76, at), left = Math.max(0, at - 76);
        g.drawImage(this.ground[1], 148, 128, 18, down, 148, 128, 18, down);
        if (left)
          g.drawImage(this.ground[1], 165 - left, 190, left, 18, 165 - left, 190, left, 18);
      }
      const L = [];
      this.things.forEach((t) => {
        if (t.t <= 0)
          return;
        const c = t.art, k = t.t >= 1 ? 1 : 1 - Math.pow(1 - t.t, 3) * Math.cos(t.t * 5), h = Math.max(1, Math.round(c.height * k));
        const ax = c.ax ?? c.width / 2, ay = c.ay ?? c.height;
        L.push({ z: t.z, go: () => g.drawImage(c, Math.round(t.x - ax), Math.round(t.y - ay * k), c.width, h) });
      });
      this.actors.forEach((a) => {
        const [tx, ty] = a.path[a.leg], moving = !this.calm && a.wait <= 0 && Math.hypot(tx - a.x, ty - a.y) > 0.5;
        const walk = moving || a.path.length > 1;
        const c = F.char({ look: 'villager', tier: 1, expr: 'neutral', ...a.look, view: walk ? 'side' : a.look.view ?? 'front', pose: moving ? 'walk' : walk ? 'stand' : a.look.pose ?? 'stand', f: moving ? Math.floor(this.clock * 7 + a.path[0][0]) % 4 : 0, face: a.face });
        L.push({
          z: a.y,
          go: () => {
            const x = Math.round(a.x), y = Math.round(a.y);
            g.drawImage(c, x - c.ax, y - c.ay);
            // On the way there they carry something, on the way back they don't.
            if (a.carry && a.leg === 1 && (a.settled || this.calm)) {
              const art = a.carry === 'food' ? this.loaf : this.coat;
              g.drawImage(art, x + (a.face === 'left' ? -4 - art.width : 4), y - 9 - Math.round(art.height / 2));
            }
          },
        });
        if (a.bubble && !walk) {
          const b = F.bubble(a.bubble);
          L.push({ z: 900, go: () => g.drawImage(b, Math.round(a.x + 1 - (b.ax ?? b.width / 2)), Math.round(a.y + (c.top ?? -24) - 1 - (b.ay ?? b.height))) });
        }
      });
      L.sort((a, b) => a.z - b.z).forEach((s) => s.go());
      const coin = F.prop('coin');
      this.coins.forEach((c) => {
        if (c.t < 0)
          return;
        const x = c.from[0] + (c.to[0] - c.from[0]) * c.t, y = c.from[1] + (c.to[1] - c.from[1]) * c.t - Math.sin(Math.PI * c.t) * 22;
        g.drawImage(coin, Math.round(x - 2), Math.round(y - 2));
      });
    }
    stop() {
      this.running = false;
      cancelAnimationFrame(this.frame);
    }
  }
  // The small pictures next to the switches, put together from the same art.
  function icon(id) {
    const F = window.VillageFolk;
    if (!F)
      return null;
    const who = (o) => F.char({ look: 'villager', tier: 1, view: 'front', pose: 'stand', face: 'right', expr: 'neutral', ...o });
    const parts = {
      robots: [[who({ look: 'robot' }), 0, 0]],
      income: [[F.prop('chest'), 0, 0], [F.prop('coin'), -5, -12], [F.prop('coin'), 4, -15]],
      forest: [[F.tree(1), 0, 0]],
      votes: [[F.prop('ballotbox'), 0, 0]],
      referees: [[who({ look: 'journalist' }), -7, 0], [who({ look: 'judge' }), 7, 0]],
      leaving: [[who({ v: V.noor, view: 'side', pose: 'walk' }), -4, 0], [F.prop('bag'), 8, 0]],
      inventing: [[who({ v: V.tomas, expr: 'happy' }), 0, -6], [F.prop('desk'), 0, 0]],
    };
    const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true }), S = 64;
    cv.width = cv.height = S;
    (parts[id] ?? []).forEach(([c, x, y]) => g.drawImage(c, Math.round(S / 2 + x - (c.ax ?? c.width / 2)), Math.round(S - 8 + y - (c.ay ?? c.height))));
    // Crop the empty edges, so that every picture fills its box.
    const d = g.getImageData(0, 0, S, S).data;
    let x0 = S, y0 = S, x1 = 0, y1 = 0;
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++)
        if (d[(y * S + x) * 4 + 3] > 90)
          [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    const o = document.createElement('canvas'), w = x1 - x0 + 1, h = y1 - y0 + 1, q = o.getContext('2d');
    o.width = w * 3;
    o.height = h * 3;
    q.imageSmoothingEnabled = false;
    q.drawImage(cv, x0, y0, w, h, 0, 0, w * 3, h * 3);
    return o.toDataURL();
  }

  // ---------- the switches and the list of decisions
  const HOLDER = {
    market: ['Omar\'s farm', 'Kira\'s workshop'],
    coop: ['the workers\' farm', 'the workers\' workshop'],
    plan: ['everyone\'s farm', 'everyone\'s workshop'],
  };
  const OPENING = 'Omar owns the farm, Kira owns the workshop, and the mayor would like to get rich. These are three of the decisions that people have to make this season.';
  const QUIET = 'This doesn\'t add or remove any decisions, but everyone hears about it, so they might decide differently.';
  const ONE = /^(Everyone|The mayor|Sam|Omar|Kira|Ana)( except the mayor)?$/;
  const VERB = {
    now: (who) => (ONE.test(who) ? 'decides' : 'decide'),
    new: () => 'can now decide',
    option: () => 'can now also choose',
    gone: (who) => `no longer decide${ONE.test(who) ? 's' : ''}`,
    optiongone: () => 'can no longer choose',
  };

  const scripts = new Map();
  function load(src) {
    if (!scripts.has(src)) scripts.set(src, new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = src; s.onload = () => ok(); s.onerror = () => fail(new Error('failed to load ' + src));
      document.head.append(s);
    }));
    return scripts.get(src);
  }
  async function loadAll() {
    if (!window.VillageArt) await load(file('../../packs/village/art.js'));   // folk.js needs art.js
    if (!window.VillageFolk) await load(file('../../packs/village/folk.js'));
    if (!window.AINation) await load(file('village-kit.js'));
    if (!window.VillageArt || !window.VillageFolk || !window.AINation || !window.AINation.Kit) throw new Error('no village');
    return window.AINation;
  }

  function el(tag, cls, text, parent) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.append(e);
    return e;
  }
  function button(cls, text, parent, go) {
    const b = el('button', cls, text, parent);
    b.type = 'button'; b.addEventListener('click', go);
    return b;
  }

  function mount(host) {
    let v = START, A = null, scene = null, watch, size, near, gone = false;
    const root = el('div', 'vb'), top = el('div', 'vb-top', null, root), pic = el('div', 'vb-pic', null, top);
    const canvas = el('canvas', null, null, pic); canvas.setAttribute('role', 'img'); canvas.style.aspectRatio = `${W} / ${H}`;
    const wait = el('span', 'vb-wait', 'Loading the simulator…', pic), signs = [];
    const says = el('p', 'vb-says', OPENING, top); says.setAttribute('aria-live', 'polite');

    const sw = el('div', 'vb-sw', null, root), press = [];
    const group = (title) => { const g = el('div', null, null, sw); g.setAttribute('role', 'group'); g.setAttribute('aria-label', title); el('b', 'vb-h', title, g); return g; };
    const pills = (title, key, list) => {
      const box = el('div', 'vb-pills', null, group(title));
      list.forEach((o) => press.push([button(null, o.label, box, () => v[key] !== o.id && flip(key, { ...v, [key]: o.id })), key, o.id]));
    };
    pills('Who owns the farm and the workshop?', 'system', SYSTEMS);
    pills('What does the mayor want?', 'ruler', RULERS);
    const more = group('What else is there?');
    const rows = PIECES.map((p) => {
      const b = button('vb-row', null, more, () => flip(p.id, { ...v, [p.id]: !v[p.id] })); b.setAttribute('role', 'switch');
      const ic = el('span', 'vb-ic', null, b), label = el('span', 'vb-l', p.label, b), why = el('small', null, '', label);
      el('span', 'vb-t', null, b).setAttribute('aria-hidden', 'true');
      return { id: p.id, b, ic, why };
    });
    button('vb-rand', 'Give me random rules', sw, shuffle);
    const list = el('div', 'vb-list', null, root);

    // everything on the page that depends on the rules
    function show() {
      const on = PIECES.filter((p) => v[p.id]).map((p) => p.label.toLowerCase());
      canvas.setAttribute('aria-label', `A pixel art village with ${HOLDER[v.system].join(' and ')}${on.length ? `, ${on.join(', ')}` : ''}.`);
      press.forEach(([b, key, id]) => b.setAttribute('aria-pressed', String(v[key] === id)));
      rows.forEach((r) => { const no = blocked(v, r.id); r.b.setAttribute('aria-checked', String(v[r.id])); r.b.disabled = !!no; r.why.textContent = no ? ` (${no})` : ''; });
      if (!A) return;
      const want = [['a', HOLDER[v.system][0]], ['b', HOLDER[v.system][1]], ['road', v.leaving && '← to the next valley'], ['fund', v.income && 'the robot fund']];
      want.forEach(([id, text]) => {
        const old = signs.find((s) => s.id === id);
        if (!text) { if (old) { old.e.remove(); signs.splice(signs.indexOf(old), 1); } } else if (old) old.e.textContent = text; else signs.push({ id, e: el('span', 'vb-tag vb-tag-' + id, text, pic) });
      });
    }
    function tell(text, items, extra, quiet) {
      says.textContent = text; list.textContent = '';
      if (quiet) el('p', 'vb-dim', quiet, list);
      if (items.length) {
        const ul = el('ul', null, null, list);
        items.forEach((c) => {
          const li = el('li', c.kind === 'gone' || c.kind === 'optiongone' ? c.kind : null, null, ul);
          el('small', null, `${c.who} ${VERB[c.kind](c.who)}`, li); el('b', null, c.text, li);
          const o = el('span', null, null, li); c.options.forEach((x) => el('i', null, x, o));
        });
      }
      if (extra) el('p', 'vb-dim', `And ${extra} other decisions change too, because this rule affects almost everything.`, list);
    }
    function flip(changed, next) {
      if (!A) return;
      const to = tidy(next), { shown, more: extra } = pick(changes(snapshot(A, v), snapshot(A, to)));
      v = to; show(); scene.set(v);
      tell(sentence(to, changed), shown, extra, shown.length || changed === 'ruler' ? null : QUIET);
    }
    function shuffle() {
      if (!A) return;
      const any = (l) => l[Math.floor(Math.random() * l.length)];
      let to = v;
      while (JSON.stringify(to) === JSON.stringify(v)) {
        const x = { ...START, system: any(SYSTEMS).id, ruler: any(RULERS).id };
        PIECES.forEach((p) => { x[p.id] = Math.random() < 0.5; });
        to = tidy(x);
      }
      v = to; show(); scene.set(v);
      tell(`That\'s one of the ${countVillages()} economies you can simulate with these switches. These are three of the decisions in this one.`, today(A, v), 0);
    }

    function start() {
      loadAll().then((kit) => {
        if (gone) return;
        A = kit; wait.remove();
        scene = new VillageScene(canvas, matchMedia('(prefers-reduced-motion: reduce)').matches);
        scene.set(v);
        rows.forEach((r) => { const src = icon(r.id); if (src) { const i = el('img', null, null, r.ic); i.alt = ''; i.src = src; } });
        watch = new IntersectionObserver((e) => scene.play(e[e.length - 1].isIntersecting), { rootMargin: '80px' }); watch.observe(canvas);
        size = new ResizeObserver(() => scene.resize()); size.observe(canvas);
        show(); tell(OPENING, today(A, v), 0);
      }).catch(() => {
        if (gone) return;
        root.remove();
        const p = el('p', 'vb-fail', 'The simulator didn\'t load here. You can switch the same rules on ', host), a = el('a', null, 'the page about how it works', p);
        a.href = file('../experiments-detailed.html#switchboard'); p.append('.');
      });
    }

    host.textContent = ''; host.append(root); show();
    near = new IntersectionObserver((e) => { if (e[e.length - 1].isIntersecting) { near.disconnect(); start(); } }, { rootMargin: '900px' }); near.observe(root);
    return { stop() { gone = true; [near, watch, size].forEach((o) => o && o.disconnect()); if (scene) scene.stop(); host.textContent = ''; } };
  }

  window.VillageBuilder = { mount, VillageScene, loadAll, START, W, H };   // twins.js uses the same picture
  const auto = () => document.querySelectorAll('[data-village]').forEach(mount);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
})();
