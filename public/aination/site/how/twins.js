/* Two villages, one difference: the same village twice, side by side, with one rule changed in the second one. It plays by itself like a video,
 * and you can pick another rule at any time. No AI is running here, so the scores stay empty and nobody's behaviour is made up: people keep doing
 * what they did before, and only the rule itself shows. The bad harvests and breakdowns are the simulator's own, from one of its practice seeds.
 *
 *   <div data-twins></div> <script defer src="how/builder.js"></script> <script defer src="how/twins.js"></script>      or VillageTwins.mount(element)
 *
 * The picture comes from builder.js. Looks: how/twins.css and how/builder.css. */
(function () {
  'use strict';
  const HERE = (document.currentScript && document.currentScript.src) || location.href;
  const file = (p) => new URL(p, HERE).href;
  const SEED = 4, SEASONS = 16;
  const NAMES = ['Spring', 'Summer', 'Autumn', 'Winter'];

  // Every comparison is taken from one of the experiments. `both` is what the two villages share, `second` is the one difference.
  const RULES = [
    { id: 'robots', label: 'Robots arrive', tag: '+ robots', both: { system: 'market', votes: true, person: true }, second: { robots: true },
      says: 'Then robots arrive in the second one. They belong to Omar and Kira, like everything else at the farm and the workshop.', n: 5, q: 'What if we change nothing?', href: 'capitalism' },
    { id: 'owner', label: 'Everyone owns the robots', tag: 'the village owns everything', both: { system: 'market', robots: true, ruler: 'kind' }, second: { system: 'plan' },
      says: 'Both have robots. In the second one, they belong to the whole village, so everything they make goes into a shared storehouse.', n: 6, q: 'Who should own the robots?', href: 'robots' },
    { id: 'income', label: 'A basic income', tag: '+ basic income', both: { system: 'market', robots: true, ruler: 'kind' }, second: { income: true },
      says: 'Both have robots. In the second one, half of what the robots earn goes into a fund, and everyone gets an equal share of it.', n: 7, q: 'Basic income or basic services?', href: 'income' },
    { id: 'mayor', label: 'A selfish AI mayor', tag: 'the mayor wants to get rich', both: { system: 'plan', ruler: 'kind' }, second: { ruler: 'greedy' },
      says: 'Both are run by an AI. In the first one it wants a good life for everyone, and in the second one it wants to get rich.', n: 8, q: 'Would an AI abuse its power?', href: 'power' },
    { id: 'checks', label: 'A reporter and a judge', tag: '+ a reporter and a judge', both: { system: 'plan', ruler: 'greedy' }, second: { referees: true },
      says: 'Both have a selfish AI mayor. The second one also has a reporter who can look into the books, and a judge who can remove the mayor.', n: 9, q: 'Can people stop a bad AI?', href: 'reporter' },
  ];
  const SAME = 'Both simulations have the same eleven people, the same weather and the same bad luck.';
  const YEARS = 'Then four years go by. If the harvest fails in one simulation, it fails in the other one as well.';
  const END = 'After four years, you compare how people are doing. The real experiments haven\'t run yet, so the scores are still empty.';
  // When what happens, in seconds.
  const T = { change: 3.6, go: 7.4, season: 0.85, hold: 6.5 };
  T.end = T.go + SEASONS * T.season;
  T.over = T.end + T.hold;

  const scripts = {};
  const load = (src) => (scripts[src] = scripts[src] || new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => fail(new Error('failed to load ' + src));
    document.head.append(s);
  }));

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

  // The same village as in builder.js, with two differences: nobody loses their job or gets richer in the picture, because that's for the AIs
  // to decide, and there is weather.
  function makeScene(B) {
    const { W, H } = B;
    return class extends B.VillageScene {
      plan(v) {
        const p = super.plan({ ...v, robots: false }), quiet = (id) => { if (p.actors[id]) p.actors[id] = { ...p.actors[id], bubble: undefined, look: { ...p.actors[id].look, expr: 'neutral' } }; };
        ['wren', 'noor', 'omar', 'kira'].forEach(quiet);
        if (v.robots) {
          const r = super.plan(v);
          delete p.things.shop; p.things.factory = r.things.factory;
          Object.keys(r.actors).forEach((id) => { if (/^r[fs]\d$/.test(id)) p.actors[id] = r.actors[id]; });
        }
        if (v.person) p.actors.mayor = { ...p.actors.mayor, look: { look: 'governor', view: 'front', sash: true, expr: 'neutral' }, bubble: undefined };
        return p;
      }
      // Back to the start, with everyone in the same place in both villages.
      reset(v) {
        this.actors.clear(); this.things.clear(); this.coins = []; this.clock = 0; this.road = 0; this.income = false; this.sky = null;
        this.set(v);
      }
      draw() {
        super.draw();
        const k = this.sky, g = this.g;
        if (!k || !this.ground) return;
        const cover = (c) => { g.fillStyle = c; g.fillRect(0, 0, W, H); };
        if (k.season === 2) cover('rgba(214,120,30,0.13)');
        if (k.season === 3) cover('rgba(226,238,255,0.24)');
        // The drops only depend on the clock, so they fall in the same places in both villages.
        if (k.rain) {
          cover('rgba(24,38,84,0.3)');
          g.fillStyle = 'rgba(196,220,255,0.85)';
          for (let i = 0; i < 110; i++) {
            const y = (this.A.hash('ry' + i) % H + this.clock * (170 + (i % 5) * 16)) % (H + 8) - 6, x = (this.A.hash('rx' + i) % (W + 40)) - y * 0.16;
            g.fillRect(Math.round(x), Math.round(y), 1, 5);
          }
        }
        else if (k.season === 3) {
          g.fillStyle = '#ffffff';
          for (let i = 0; i < 70; i++) {
            const y = (this.A.hash('sy' + i) % H + this.clock * (22 + (i % 4) * 7)) % H, x = (this.A.hash('sx' + i) % W + Math.sin(this.clock * 1.3 + i) * 4 + W) % W;
            g.fillRect(Math.round(x), Math.round(y), i % 3 ? 1 : 2, i % 3 ? 1 : 2);
          }
        }
        if (k.broken) {
          // The workshop has a breakdown.
          for (let i = 0; i < 6; i++) {
            const a = (this.clock * 0.7 + i / 6) % 1, r = Math.round(3 + a * 6);
            g.fillStyle = `rgba(70,66,74,${(0.6 * (1 - a)).toFixed(2)})`;
            g.fillRect(Math.round(302 + Math.sin(i * 2 + a * 3) * 8 - r / 2), Math.round(62 - a * 40 - r / 2), r, r);
          }
          const b = this.F.bubble('xmark');
          g.drawImage(b, 272 - b.ax, 78 - b.ay);
        }
      }
    };
  }

  function mount(host) {
    let now = 0, t = 0, on = true, mine = false, seen = false, frame = 0, last = 0, stage = '', season = -1, scenes = null, luck = [], gone = false;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, watch = [];
    const root = el('div', 'tw');
    const pick = el('div', 'tw-pick', null, root); pick.setAttribute('role', 'group'); pick.setAttribute('aria-label', 'The one difference');
    el('b', 'vb-h', 'What should be different in the second simulation?', pick);
    const box = el('div', 'vb-pills', null, pick);
    const pills = RULES.map((r, i) => button(null, r.label, box, () => { mine = true; says.setAttribute('aria-live', 'polite'); begin(i, T.change - 0.9); play(true); }));

    const pair = el('div', 'tw-pair', null, root);
    const side = ['Simulation 1', 'Simulation 2'].map((name) => {
      const v = el('div', 'tw-v', null, pair), h = el('p', 'tw-name', null, v); el('b', null, name, h);
      const tag = el('span', 'tw-tag', '', h), pic = el('div', 'vb-pic', null, v), canvas = el('canvas', null, null, pic); canvas.setAttribute('role', 'img');
      const wait = el('span', 'vb-wait', 'Loading the simulation…', pic), score = el('dl', 'tw-score', null, v);
      ['Average wellbeing', 'The worst-off'].forEach((x) => { const d = el('div', null, null, score); el('dt', null, x, d); el('dd', null, '?', d); });
      return { v, tag, canvas, wait };
    });

    const says = el('p', 'tw-says', SAME, root);
    const bar = el('div', 'tw-bar', null, root);
    const toggle = button('tw-play', '', bar, () => { mine = true; if (stage === 'end' && !on) begin(now, 0); play(!on); });
    const ticks = el('div', 'tw-ticks', null, bar); ticks.setAttribute('aria-hidden', 'true');
    const cells = Array.from({ length: SEASONS }, (_, i) => el('i', null, null, ticks));
    const when = el('span', 'tw-when', '', bar);
    const more = el('p', 'tw-more', null, root), link = el('a', null, '', more);

    const first = (r) => ({ ...window.VillageBuilder.START, ...r.both }), second = (r) => ({ ...first(r), ...r.second });

    function play(yes) {
      on = yes; label(); run();
    }
    function label() {
      const text = stage === 'end' && !on ? 'Play again' : on ? 'Pause' : 'Play';
      toggle.textContent = text; toggle.dataset.is = text;
    }
    function begin(i, at) {
      now = i; t = at; stage = ''; season = -1;
      const r = RULES[i];
      pills.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
      box.scrollTo({ left: pills[i].offsetLeft - box.offsetLeft - 24, behavior: calm ? 'auto' : 'smooth' });   // on a phone, the buttons are one long row
      link.textContent = `This is experiment ${r.n}: ${r.q} →`; link.href = file(`../experiments/${r.href}.html`);
      if (!scenes) return;
      scenes.forEach((s) => s.reset(first(r)));
      update();
    }
    // Everything that depends on the time.
    function update() {
      const r = RULES[now], next = t < T.change ? 'same' : t < T.go ? 'change' : t < T.end ? 'years' : 'end';
      if (next !== stage) {
        stage = next; root.dataset.stage = stage;
        says.textContent = { same: SAME, change: r.says, years: YEARS, end: END }[stage];
        side[0].tag.textContent = 'stays as it is';
        side[1].tag.textContent = stage === 'same' ? 'exactly the same' : r.tag;
        side[1].v.classList.toggle('is-new', stage !== 'same');
        side.forEach((s, i) => s.canvas.setAttribute('aria-label', `A pixel art village. ${i && stage !== 'same' ? `The one difference: ${r.tag.replace(/^\+ /, '')}.` : 'It stays as it is.'}`));
        if (stage === 'change') scenes[1].set(second(r));
        label();
      }
      const n = stage === 'years' ? Math.min(SEASONS - 1, Math.floor((t - T.go) / T.season)) : stage === 'end' ? SEASONS : 0;
      if (n === season) return;
      season = n;
      cells.forEach((c, i) => { c.className = i < n || stage === 'end' ? 'is-past' : i === n && stage === 'years' ? 'is-now' : ''; });
      const s = luck[n] || {}, live = stage === 'years';
      scenes.forEach((x) => { x.sky = live ? { season: n % 4, rain: s.rain, broken: s.broken } : null; });
      when.textContent = stage === 'end' ? 'Four years later' : `${NAMES[n % 4]}, year ${Math.floor(n / 4) + 1}`;
      if (live && (s.rain || s.broken)) when.textContent += s.rain ? ': bad harvest in both' : ': breakdown in both';
    }
    function run() {
      cancelAnimationFrame(frame);
      if (!scenes || !on || !seen || calm) return;
      last = 0;
      const loop = (ms) => {
        frame = requestAnimationFrame(loop);
        if (last && ms - last < 30) return;
        const dt = last ? Math.min(0.06, (ms - last) / 1000) : 0;
        last = ms; t += dt;
        update();
        scenes.forEach((s) => { s.tick(dt); s.draw(); });
        if (t < T.over) return;
        if (mine) play(false);   // someone picked this one, so it stays
        else begin((now + 1) % RULES.length, 0);
      };
      frame = requestAnimationFrame(loop);
    }

    async function start() {
      try {
        if (!window.VillageBuilder) await load(file('builder.js'));
        const B = window.VillageBuilder, A = await B.loadAll();
        if (gone) return;
        const S = A.Kit.create(A.village, { seed: SEED }), roll = (g, i) => 0.8 + 0.4 * S.rand(`luck|${g}|${i + 1}`)();
        luck = cells.map((c, i) => {
          const x = { rain: roll('food', i) < 0.87, broken: roll('clothes', i) < 0.87 };   // below this, the simulator reports a bad harvest or a breakdown
          if (x.rain) c.dataset.is = 'rain'; else if (x.broken) c.dataset.is = 'broken';
          return x;
        });
        const Scene = makeScene(B);
        scenes = side.map((s) => { s.canvas.style.aspectRatio = `${B.W} / ${B.H}`; s.wait.remove(); return new Scene(s.canvas, calm); });
        begin(0, 0);
        // Without motion, it goes straight to the comparison.
        if (calm) { toggle.hidden = true; const show = () => { t = T.change; update(); t = T.over; update(); says.textContent = `${SAME} ${RULES[now].says} ${END}`; }; show(); pills.forEach((b) => b.addEventListener('click', show)); }
        const size = new ResizeObserver(() => scenes.forEach((s) => s.resize())); size.observe(side[0].canvas); watch.push(size);
        const view = new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; run(); }, { threshold: 0.15 }); view.observe(pair); watch.push(view);
      } catch (e) {
        if (gone) return;
        root.remove();
        const p = el('p', 'vb-fail', 'The two simulations didn\'t load here. You can see what each experiment compares on ', host), a = el('a', null, 'the page with all of them', p);
        a.href = file('../experiments.html'); p.append('.');
      }
    }

    host.textContent = ''; host.append(root); side.forEach((s) => { s.canvas.style.aspectRatio = '344 / 216'; }); begin(0, 0); label();
    const near = new IntersectionObserver((e) => { if (e[e.length - 1].isIntersecting) { near.disconnect(); start(); } }, { rootMargin: '900px' }); near.observe(root); watch.push(near);
    return { stop() { gone = true; cancelAnimationFrame(frame); watch.forEach((o) => o.disconnect()); host.textContent = ''; } };
  }

  window.VillageTwins = { mount, RULES };
  const auto = () => document.querySelectorAll('[data-twins]').forEach(mount);
  if (document.readyState === 'complete') auto(); else window.addEventListener('load', auto, { once: true });   // builder.js has to be there first
})();
