// The village in the AI Nation case study, drawn live with the project's own pixel art (packs/village, code only, no image files).
// Give it a set of rules and it works out who and what belongs in the picture. New things grow, old things shrink, and people walk
// to where they have to be.
import type { Village } from './rules';

/* eslint-disable @typescript-eslint/no-explicit-any */
export const W = 344;
export const H = 216;

type Pt = [number, number];
type Look = { look?: string; v?: number; tier?: number; view?: string; pose?: string; expr?: string; sash?: boolean };
type Actor = { id: string; x: number; y: number; path: Pt[]; leg: number; wait: number; face: 'left' | 'right'; settled: boolean; leaving: boolean; look: Look; bubble?: string; carry?: 'food' | 'clothes'; speed: number };
type Thing = { id: string; art: any; x: number; y: number; z: number; t: number; delay: number; going: boolean };
type Plan = { actors: Record<string, Omit<Actor, 'id' | 'x' | 'y' | 'leg' | 'wait' | 'face' | 'settled' | 'leaving' | 'speed'> & { from?: Pt }>; things: Record<string, [any, number, number, number?]>; road: boolean };

const V: Record<string, number> = { mia: 1, joe: 2, lena: 6, zara: 3, rex: 0, wren: 4, noor: 7, tomas: 5, omar: 8, kira: 9 };
const FARM: Pt = [32, 98];
const SHOP: Pt = [312, 105];
const TREES: Pt[] = [[252, 160], [280, 152], [306, 158], [332, 150], [264, 182], [292, 178], [320, 184], [276, 206], [306, 208], [334, 204]];

export class VillageScene {
    private A: any;
    private F: any;
    private g: CanvasRenderingContext2D;
    private ground: HTMLCanvasElement[];
    private actors = new Map<string, Actor>();
    private things = new Map<string, Thing>();
    private coins: { from: Pt; to: Pt; t: number }[] = [];
    private road = 0;
    private roadTo = 0;
    private clock = 0;
    private pay = 0;
    private income = false;
    private frame = 0;
    private last = 0;
    private running = false;
    private loaf: any;
    private coat: any;

    constructor(private canvas: HTMLCanvasElement, private calm: boolean) {
        const w = window as any;
        this.A = w.VillageArt;
        this.F = w.VillageFolk;
        this.g = canvas.getContext('2d')!;
        this.loaf = this.sprite(['.kkkkkk.', 'kLbLbLbk', 'kbbbbbdk', 'kbbbbddk', '.kkkkkk.'], { k: '#5a3418', b: '#d99a4e', L: '#f4cd8c', d: '#b87634' });
        this.coat = this.sprite(['..kk.kk..', '.kCcwcck.', 'kCccwccck', 'kCkcwckck', 'kCkcwckck', '.kkcwckk.', '..kCwck..', '..kCwck..', '..kkkkk..'], { k: '#26324e', c: '#4a74b8', C: '#6a94d4', w: '#e8e2d0' });
        const plain = (x: number, y: number) => {
            const dx = (x - 172) / 72, dy = (y - 116) / 21;
            return dx * dx + dy * dy < 1 ? 2 : y > 107 && y < 120 && x > 30 && x < 320 ? 1 : 0;
        };
        const out = (x: number, y: number) => plain(x, y) || ((Math.abs(x - 158) < 7 && y > 130 && y < 206) || (y > 192 && y < 206 && x < 165) ? 1 : 0);
        this.ground = [this.paintGround(plain), this.paintGround(out)];
        this.resize();
    }

    private sprite(rows: string[], pal: Record<string, string>) {
        const o: any = {};
        Object.keys(pal).forEach((k) => (o[k] = this.A.C(pal[k])));
        return this.A.ascii(rows, o).canvas();
    }

    // Grass, dirt and paving, the same recipe as the pictures on AI Nation's own pages.
    private paintGround(road: (x: number, y: number) => number) {
        const cv = document.createElement('canvas');
        cv.width = W;
        cv.height = H;
        const g = cv.getContext('2d')!, im = g.createImageData(W, H), hash = this.A.hash, C = this.A.C as (hex: string) => number[];
        const P = ['#6b8a4c', '#789856', '#86a660', '#93b16b'].map(C), D = ['#c4a074', '#b88e5e', '#d2b086'].map(C), K = ['#b8b2a8', '#a8a298', '#c8c2b6'].map(C), flowers = ['#e8cf62', '#e2a8bc'].map(C);
        const lat = (i: number, j: number) => (hash(i * 374761 + j * 668265 + 104) % 1000) / 1000;
        const noise = (x: number, y: number) => {
            const i = Math.floor(x), j = Math.floor(y), s = (t: number) => t * t * (3 - 2 * t), a = s(x - i), b = s(y - j);
            return lat(i, j) * (1 - a) * (1 - b) + lat(i + 1, j) * a * (1 - b) + lat(i, j + 1) * (1 - a) * b + lat(i + 1, j + 1) * a * b;
        };
        for (let y = 0; y < H; y++)
            for (let x = 0; x < W; x++) {
                const k = hash(x * 7919 + y * 104729) % 1000, v = noise(x / 14, y / 14) * 0.62 + noise(x / 5 + 40, y / 5) * 0.26 + (k % 100) / 1000, r = road(x, y);
                let c = v > 0.55 ? P[3] : v > 0.4 ? P[2] : v > 0.3 ? P[1] : P[0];
                if (r === 1) c = k < 120 ? D[1] : k > 900 ? D[2] : D[0];
                if (r === 2) c = ((x >> 2) + (y >> 2)) % 2 ? K[0] : k < 300 ? K[1] : K[2];
                if (!r && k > 996) c = flowers[k % 2];
                im.data.set([c[0], c[1], c[2], 255], (y * W + x) * 4);
            }
        g.putImageData(im, 0, 0);
        return cv;
    }

    // Who and what belongs in the picture under these rules.
    private plan(v: Village): Plan {
        const { F, A } = this, actors: Plan['actors'] = {}, things: Plan['things'] = {};
        const person = (id: string, path: Pt[], look: Look = {}, more: { bubble?: string; carry?: 'food' | 'clothes'; from?: Pt } = {}) => (actors[id] = { path, look: { v: V[id], ...look }, ...more });
        const thing = (id: string, art: any, x: number, y: number, z?: number) => (things[id] = [art, x, y, z]);
        const market = v.system === 'market', shared = v.system === 'plan';

        thing('hall', F.building('hall', {}), 172, 100);
        thing('farm', F.building('cottage', { v: 2 }), 40, 82);
        if (v.robots) thing('factory', F.building('factory', { v: 1 }), 304, 92);
        else thing('shop', F.building('house', { v: 1 }), 304, 92);
        for (let i = 0; i < 6; i++) thing('field' + i, A.field(1, 1, [0, 3, 4, 1, 5, 3][i], 30, 20), 10 + (i % 3) * 35, 128 + Math.floor(i / 3) * 25, -5);
        thing('t1', F.tree(1), 12, 44);
        thing('t2', F.tree(4), 332, 212);
        thing('t3', F.tree(2), 12, 212);

        // What gets made goes to whoever owns the place, or to the storehouse next to the town hall.
        const foodTo: Pt = shared ? [134, 113] : FARM, clothesTo: Pt = shared ? [212, 116] : [238, 124];
        const free: string[] = [];
        const worker = (id: string, path: Pt[], carry: 'food' | 'clothes') => (v.robots && id !== 'mia' && id !== 'joe' ? free.push(id) : person(id, path, {}, { carry }));

        person('mia', [[34, 152], foodTo], {}, { carry: 'food' });
        person('joe', [SHOP, clothesTo], {}, { carry: 'clothes' });
        if (v.votes) {
            person('lena', [[122, 139]], { view: 'side', pose: 'vote' });
            person('zara', [[158, 139]], { view: 'side', pose: 'vote' });
            thing('ballot', F.prop('ballotbox'), 140, 140);
        } else {
            worker('lena', [[70, 176], foodTo], 'food');
            worker('zara', [[SHOP[0] + 14, SHOP[1] + 2], [clothesTo[0] + 6, clothesTo[1] + 6]], 'clothes');
        }
        if (v.forest) {
            TREES.forEach((t, i) => thing('tree' + i, F.tree(i), t[0], t[1]));
            person('rex', [[240, 170], [226, 146]], {});
        } else worker('rex', [[102, 152], [foodTo[0] + 6, foodTo[1] + 4]], 'food');
        if (v.inventing) {
            thing('desk', F.prop('desk'), 220, 208);
            person('tomas', [[220, 201]], { view: 'front', expr: 'happy' }, { bubble: 'bang' });
        } else worker('tomas', [[SHOP[0] - 14, SHOP[1] + 4], [clothesTo[0], clothesTo[1] + 10]], 'clothes');
        if (v.leaving) {
            person('noor', [[34, 200]], { view: 'side' });
            person('wren', [[58, 202]], { view: 'side' });
            thing('luggage', F.prop('bag'), 46, 203);
        } else free.push('wren', 'noor');

        // Everyone without a job stands around on the square.
        const spots: Pt[] = [[112, 124], [230, 134], [208, 140], [134, 130], [116, 144], [150, 143]];
        free.forEach((id, i) => person(id, [spots[i]], { view: 'front', expr: v.income ? 'happy' : 'neutral' }, { bubble: v.robots && !v.income && (i === 0 || i === 2) ? 'quest' : undefined }));

        // Owners get well off when they keep the profit.
        const owner: Look = { tier: market ? 2 : 1, view: 'front', expr: market ? 'happy' : 'neutral' };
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
                const robot: Look = { look: 'robot' };
                person('rf' + i, [[[24, 160], [52, 184], [86, 160], [108, 180]][i] as Pt, [foodTo[0] - 10 + i * 9, foodTo[1] + (i % 2) * 5]], robot, { carry: 'food', from: [-14 - i * 14, 124] });
                person('rs' + i, [[SHOP[0] - 24 + i * 14, SHOP[1] + 2 + (i % 2) * 5], [clothesTo[0] - 2 + i * 8, clothesTo[1] - 2 + (i % 2) * 6]], robot, { carry: 'clothes', from: [W + 14 + i * 14, 116] });
            }
        if (v.income) thing('fund', F.prop('chest'), 186, 137);
        if (v.referees) {
            thing('press', F.building('press', {}), 106, 88);
            thing('court', F.building('court', {}), 241, 92);
            person('sam', [[118, 102]], { look: 'journalist', view: 'side' }, { from: [106, 90] });
            person('ana', [[224, 104]], { look: 'judge', view: 'front' }, { from: [241, 94] });
        }
        return { actors, things, road: v.leaving };
    }

    // Show these rules. The first time, everything is simply there.
    set(v: Village) {
        const first = !this.actors.size, still = first || this.calm, p = this.plan(v);
        let delay = 0;
        for (const id of Object.keys(p.things)) {
            const [art, x, y, z] = p.things[id], old = this.things.get(id);
            if (old) Object.assign(old, { going: false, x, y });
            else {
                this.things.set(id, { id, art, x, y, z: z ?? y, t: still ? 1 : 0, delay: still ? 0 : delay, going: false });
                delay += 0.05;
            }
        }
        this.things.forEach((t, id) => {
            if (!p.things[id]) {
                if (still) this.things.delete(id);
                else t.going = true;
            }
        });
        for (const id of Object.keys(p.actors)) {
            const { from, ...a } = p.actors[id], old = this.actors.get(id);
            const moved = !old || old.path.length !== a.path.length || old.path.some((q, i) => q[0] !== a.path[i][0] || q[1] !== a.path[i][1]);
            const next: Actor = old ? { ...old, ...a, bubble: a.bubble, carry: a.carry, leaving: false } : { id, x: 0, y: 0, leg: 0, wait: 0, face: 'right', settled: true, leaving: false, speed: 60, ...a };
            const n = a.path.length;
            if (!old || still) {
                // Spread the walkers out along their way, so they don't all start in the same place.
                const at = still ? a.path[0] : from ?? a.path[0], k = n > 1 && still ? (this.A.hash('go' + id) % 100) / 100 : 0;
                next.x = at[0] + (n > 1 && still ? (a.path[1][0] - at[0]) * k : 0);
                next.y = at[1] + (n > 1 && still ? (a.path[1][1] - at[1]) * k : 0);
                next.leg = k > 0 ? 1 : 0;
                next.settled = still || !from;
            } else if (moved) Object.assign(next, { leg: 0, wait: 0, settled: false });
            next.speed = next.settled && n > 1 ? 24 : 64;
            this.actors.set(id, next);
        }
        this.actors.forEach((a, id) => {
            if (p.actors[id]) return;
            if (still || !id.startsWith('r') || id === 'rex') this.actors.delete(id);
            else Object.assign(a, { leaving: true, carry: undefined, settled: false, leg: 0, wait: 0, speed: 90, path: [[a.id[1] === 'f' ? -16 : W + 16, a.y] as Pt] });
        });
        this.roadTo = p.road ? 1 : 0;
        if (still) this.road = this.roadTo;
        if (v.income && !this.income) this.pay = 0.9;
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

    play(on: boolean) {
        if (this.calm || on === this.running) return;
        this.running = on;
        cancelAnimationFrame(this.frame);
        if (!on) return;
        this.last = 0;
        const loop = (now: number) => {
            this.frame = requestAnimationFrame(loop);
            if (this.last && now - this.last < 30) return; // about 30 pictures a second is plenty for pixel art
            const dt = this.last ? Math.min(0.06, (now - this.last) / 1000) : 0;
            this.last = now;
            this.tick(dt);
            this.draw();
        };
        this.frame = requestAnimationFrame(loop);
    }

    private tick(dt: number) {
        this.clock += dt;
        this.road += Math.sign(this.roadTo - this.road) * Math.min(Math.abs(this.roadTo - this.road), dt * 1.4);
        this.things.forEach((t) => {
            if (t.going) {
                t.t -= dt * 4;
                if (t.t <= 0) this.things.delete(t.id);
            } else if (t.delay > 0) t.delay -= dt;
            else t.t = Math.min(1, t.t + dt * 2.6);
        });
        this.actors.forEach((a) => {
            if (a.wait > 0) {
                a.wait -= dt;
                return;
            }
            const [tx, ty] = a.path[a.leg], dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy), step = a.speed * dt;
            if (Math.abs(dx) > 1) a.face = dx > 0 ? 'right' : 'left';
            if (d > step) {
                a.x += (dx / d) * step;
                a.y += (dy / d) * step;
                return;
            }
            a.x = tx;
            a.y = ty;
            if (a.leaving) this.actors.delete(a.id);
            else if (a.path.length > 1) {
                a.settled = true;
                a.speed = 24;
                a.leg = (a.leg + 1) % a.path.length;
                a.wait = 0.7;
            } else {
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
                    if (!/^r[fs]\d/.test(a.id)) this.coins.push({ from: [186, 130], to: [a.x, a.y - 12], t: -Math.hypot(a.x - 186, a.y - 130) / 400 });
                });
            }
        }
        this.coins = this.coins.filter((c) => (c.t += dt * 1.5) < 1);
    }

    private draw() {
        const { g, F } = this;
        if (!this.ground) return;
        g.drawImage(this.ground[0], 0, 0);
        if (this.road > 0) {
            // The road grows from the square down to the corner of the map.
            const at = this.road * (76 + 165), down = Math.min(76, at), left = Math.max(0, at - 76);
            g.drawImage(this.ground[1], 148, 128, 18, down, 148, 128, 18, down);
            if (left) g.drawImage(this.ground[1], 165 - left, 190, left, 18, 165 - left, 190, left, 18);
        }
        const L: { z: number; go: () => void }[] = [];
        this.things.forEach((t) => {
            if (t.t <= 0) return;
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
            if (c.t < 0) return;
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
export function icon(id: string): string | null {
    const F = (window as any).VillageFolk;
    if (!F) return null;
    const who = (o: Look) => F.char({ look: 'villager', tier: 1, view: 'front', pose: 'stand', face: 'right', expr: 'neutral', ...o });
    const parts: Record<string, [any, number, number][]> = {
        robots: [[who({ look: 'robot' }), 0, 0]],
        income: [[F.prop('chest'), 0, 0], [F.prop('coin'), -5, -12], [F.prop('coin'), 4, -15]],
        forest: [[F.tree(1), 0, 0]],
        votes: [[F.prop('ballotbox'), 0, 0]],
        referees: [[who({ look: 'journalist' }), -7, 0], [who({ look: 'judge' }), 7, 0]],
        leaving: [[who({ v: V.noor, view: 'side', pose: 'walk' }), -4, 0], [F.prop('bag'), 8, 0]],
        inventing: [[who({ v: V.tomas, expr: 'happy' }), 0, -6], [F.prop('desk'), 0, 0]],
    };
    const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true })!, S = 64;
    cv.width = cv.height = S;
    (parts[id] ?? []).forEach(([c, x, y]) => g.drawImage(c, Math.round(S / 2 + x - (c.ax ?? c.width / 2)), Math.round(S - 8 + y - (c.ay ?? c.height))));
    // Crop the empty edges, so that every picture fills its box.
    const d = g.getImageData(0, 0, S, S).data;
    let x0 = S, y0 = S, x1 = 0, y1 = 0;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (d[(y * S + x) * 4 + 3] > 90) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    const o = document.createElement('canvas'), w = x1 - x0 + 1, h = y1 - y0 + 1, q = o.getContext('2d')!;
    o.width = w * 3;
    o.height = h * 3;
    q.imageSmoothingEnabled = false;
    q.drawImage(cv, x0, y0, w, h, 0, 0, w * 3, h * 3);
    return o.toDataURL();
}
