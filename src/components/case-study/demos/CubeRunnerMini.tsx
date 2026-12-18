import { useEffect, useRef, useState } from 'react';

// Cube Runner (2017), remade as a tiny canvas game.
// Pseudo-3D: a red cube on a neon-green wireframe track that curves, narrows and tilts the camera.
// Steer by holding the left/right half of the screen (or arrow keys / A-D). Dodge green cubes,
// don't slide off the edge, grab the cyan orb for a shield. Score ticks ~25/s and speeds up.
// Obstacles come from an object pool, the same trick the original used: cubes that pass the
// camera are parked and reused instead of being destroyed and rebuilt.

type State = 'menu' | 'playing' | 'paused' | 'falling' | 'dead';

interface Obs {
    x: number;
    y: number;
    z: number;
    s: number;
    flung: boolean;
    vx: number;
    vy: number;
    spin: number;
    rot: number;
}
interface Orb {
    x: number;
    z: number;
    on: boolean;
}

class Pool<T> {
    free: T[] = [];
    created = 0;
    reused = 0;
    constructor(private make: () => T) {}
    get(): T {
        const o = this.free.pop();
        if (o) {
            this.reused++;
            return o;
        }
        this.created++;
        return this.make();
    }
    put(o: T) {
        this.free.push(o);
    }
}

function rng(seed: number) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const V0 = 14; // forward speed at the start (units/s)
const PS = 1; // player cube size
const SHIELD_T = 6;
const FAR = 120;
const BEST_KEY = 'cs-cube-runner-best';

export default function CubeRunnerMini() {
    const wrap = useRef<HTMLDivElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const [best, setBest] = useState(0);
    const [pool, setPool] = useState({ created: 0, reused: 0 });

    useEffect(() => {
        const cv = canvas.current!;
        const box = wrap.current!;
        const ctx = cv.getContext('2d')!;
        let W = 960;
        let H = 540;
        let dpr = 1;
        let k = 1; // HUD scale

        let bestScore = 0;
        try {
            bestScore = Number(localStorage.getItem(BEST_KEY)) || 0;
        } catch {}
        setBest(bestScore);

        const resize = () => {
            const cw = box.clientWidth || 600;
            const aspect = cw < 520 ? 4 / 3 : 16 / 9;
            W = cw;
            H = Math.round(cw / aspect);
            dpr = Math.min(2, window.devicePixelRatio || 1);
            cv.width = Math.round(W * dpr);
            cv.height = Math.round(H * dpr);
            cv.style.height = H + 'px';
            k = Math.max(0.5, Math.min(1.15, W / 820));
        };
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(box);

        // ---------- world ----------
        let rand = rng(1);
        let P = { a1: 6, k1: 1 / 45, p1: 0, a2: 3, k2: 1 / 17, p2: 0, p3: 0, p4: 0 };
        const cx = (z: number) => {
            const ramp = Math.min(1, Math.max(0, (z - 50) / 220));
            return ramp * (P.a1 * Math.sin(z * P.k1 + P.p1) + P.a2 * Math.sin(z * P.k2 + P.p2));
        };
        const hw = (z: number) => {
            const base = 4.6 - Math.min(2.1, Math.max(0, z - 60) / 700);
            const ramp = Math.min(1, Math.max(0, (z - 140) / 200));
            const pinch = Math.pow(Math.max(0, Math.sin(z / 62 + P.p3)), 6) * 0.42 * ramp;
            return Math.max(1.35, base * (1 - pinch));
        };

        const obsPool = new Pool<Obs>(() => ({ x: 0, y: 0, z: 0, s: 1, flung: false, vx: 0, vy: 0, spin: 0, rot: 0 }));
        let obs: Obs[] = [];
        const orb: Orb = { x: 0, z: 0, on: false };
        let nextSpawn = 0;
        let nextOrb = 0;

        let state: State = 'menu';
        let px = 0;
        let py = 0;
        let pz = 0;
        let vx = 0;
        let fallVy = 0;
        let t = 0;
        let score = 0;
        let shield = 0;
        let camX = 0;
        let roll = 0;
        let fallT = 0;
        let flash = 0;
        let newBest = false;
        let spinRot = 0;

        const stars = Array.from({ length: 220 }, () => ({ x: Math.random() * 1.8 - 0.4, y: Math.random() * 1.8 - 0.4, r: Math.random() < 0.15 ? 1.4 : 0.8, a: 0.3 + Math.random() * 0.7 }));

        const newRun = (attract = false) => {
            rand = rng((Math.random() * 1e9) | 0);
            P = { a1: 4.5 + rand() * 3, k1: 1 / (38 + rand() * 18), p1: rand() * 6.28, a2: 2 + rand() * 2, k2: 1 / (15 + rand() * 6), p2: rand() * 6.28, p3: rand() * 6.28, p4: rand() * 6.28 };
            for (const o of obs) obsPool.put(o);
            obs = [];
            px = 0;
            py = 0;
            pz = 0;
            vx = 0;
            fallVy = 0;
            t = 0;
            score = 0;
            shield = 0;
            camX = 0;
            roll = 0;
            fallT = 0;
            newBest = false;
            spinRot = 0;
            nextSpawn = 34;
            nextOrb = 150 + rand() * 80;
            orb.on = false;
            if (attract) nextSpawn = 30;
        };
        newRun(true);

        const speed = () => V0 * Math.min(2.6, 1 + t / 55);

        const spawn = () => {
            while (nextSpawn < pz + FAR) {
                const z = nextSpawn;
                const n = z > 400 && rand() < 0.35 ? 2 : 1;
                for (let i = 0; i < n; i++) {
                    const o = obsPool.get();
                    o.s = 0.7 + rand() * 0.9;
                    const w = Math.max(0, hw(z) - o.s / 2);
                    o.x = cx(z) + (rand() * 2 - 1) * w;
                    o.z = z + i * (1.5 + rand() * 3);
                    o.y = 0;
                    o.flung = false;
                    o.vx = 0;
                    o.vy = 0;
                    o.spin = 0;
                    o.rot = 0;
                    obs.push(o);
                }
                nextSpawn += z < 300 ? 11 + rand() * 9 : (6 + rand() * 7) * Math.max(0.6, 1 - z / 5000);
            }
            if (!orb.on && nextOrb < pz + FAR) {
                orb.on = true;
                orb.z = nextOrb;
                orb.x = cx(nextOrb) + (rand() * 2 - 1) * (hw(nextOrb) - 0.6);
            }
        };

        // ---------- input ----------
        const pointers = new Map<number, number>();
        const keys = { l: false, r: false };
        const hit = { pause: [0, 0, 0, 0], start: [0, 0, 0, 0], resume: [0, 0, 0, 0], menu: [0, 0, 0, 0] };
        const inRect = (r: number[], x: number, y: number) => x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3];

        const start = () => {
            newRun();
            state = 'playing';
        };
        const pause = () => {
            if (state === 'playing') {
                state = 'paused';
                pointers.clear();
                keys.l = keys.r = false;
            }
        };

        const onDown = (e: PointerEvent) => {
            const r = cv.getBoundingClientRect();
            const x = e.clientX - r.left;
            const y = e.clientY - r.top;
            cv.focus({ preventScroll: true });
            if (state === 'menu') {
                start();
                return;
            }
            if (state === 'dead') {
                if (fallT > 0.5) start();
                return;
            }
            if (state === 'paused') {
                if (inRect(hit.menu, x, y)) {
                    newRun(true);
                    state = 'menu';
                } else state = 'playing';
                return;
            }
            if (state === 'playing') {
                if (inRect(hit.pause, x, y)) {
                    pause();
                    return;
                }
                pointers.set(e.pointerId, x < W / 2 ? -1 : 1);
                try {
                    cv.setPointerCapture(e.pointerId);
                } catch {}
                e.preventDefault();
            }
        };
        const onMove = (e: PointerEvent) => {
            if (!pointers.has(e.pointerId)) return;
            const r = cv.getBoundingClientRect();
            pointers.set(e.pointerId, e.clientX - r.left < W / 2 ? -1 : 1);
        };
        const onUp = (e: PointerEvent) => {
            pointers.delete(e.pointerId);
        };
        const onKey = (e: KeyboardEvent, down: boolean) => {
            const key = e.key;
            if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
                keys.l = down;
                if (state === 'playing') e.preventDefault();
            } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
                keys.r = down;
                if (state === 'playing') e.preventDefault();
            } else if (down && (key === ' ' || key === 'Enter')) {
                e.preventDefault();
                if (state === 'menu' || (state === 'dead' && fallT > 0.5)) start();
                else if (state === 'paused') state = 'playing';
            } else if (down && (key === 'p' || key === 'P' || key === 'Escape')) {
                if (state === 'playing') pause();
                else if (state === 'paused') state = 'playing';
            }
        };
        const kd = (e: KeyboardEvent) => onKey(e, true);
        const ku = (e: KeyboardEvent) => onKey(e, false);
        cv.addEventListener('pointerdown', onDown);
        cv.addEventListener('pointermove', onMove);
        cv.addEventListener('pointerup', onUp);
        cv.addEventListener('pointercancel', onUp);
        cv.addEventListener('keydown', kd);
        cv.addEventListener('keyup', ku);
        const onVis = () => document.hidden && pause();
        document.addEventListener('visibilitychange', onVis);

        let visible = true;
        const io = new IntersectionObserver(([e]) => {
            visible = e.isIntersecting;
            if (!visible) pause();
        });
        io.observe(cv);

        // ---------- render helpers ----------
        let camZ = -5;
        const camY = 2.6;
        let f = H;
        let hy = H * 0.34;
        const proj = (x: number, y: number, z: number): [number, number, number] | null => {
            const dz = z - camZ;
            if (dz < 0.25) return null;
            const s = f / dz;
            return [W / 2 + (x - camX) * s, hy + (camY - y) * s, s];
        };

        const poly = (pts: ([number, number, number] | null)[], fill: string) => {
            if (pts.some((p) => !p)) return;
            ctx.beginPath();
            ctx.moveTo(pts[0]![0], pts[0]![1]);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i]![0], pts[i]![1]);
            ctx.closePath();
            ctx.fillStyle = fill;
            ctx.fill();
        };

        const drawBox = (x: number, y: number, z: number, s: number, c: [string, string, string], alpha = 1) => {
            const x0 = x - s / 2;
            const x1 = x + s / 2;
            const y0 = y;
            const y1 = y + s;
            const z0 = z - s / 2;
            const z1 = z + s / 2;
            ctx.globalAlpha = alpha;
            // side faces
            if (camX < x0) poly([proj(x0, y0, z0), proj(x0, y0, z1), proj(x0, y1, z1), proj(x0, y1, z0)], c[2]);
            if (camX > x1) poly([proj(x1, y0, z0), proj(x1, y0, z1), proj(x1, y1, z1), proj(x1, y1, z0)], c[2]);
            if (camY > y1) poly([proj(x0, y1, z0), proj(x1, y1, z0), proj(x1, y1, z1), proj(x0, y1, z1)], c[1]);
            poly([proj(x0, y0, z0), proj(x1, y0, z0), proj(x1, y1, z0), proj(x0, y1, z0)], c[0]);
            ctx.globalAlpha = 1;
        };

        const GREEN: [string, string, string] = ['#0ff20c', '#7bff78', '#09b80a'];
        const RED: [string, string, string] = ['#ff0000', '#ff5b52', '#c20000'];
        const WHITE: [string, string, string] = ['#ffffff', '#ffffff', '#dff7ff'];

        const drawTrack = () => {
            const near = camZ + 0.6;
            const grad = ctx.createLinearGradient(0, hy, 0, H);
            grad.addColorStop(0, 'rgba(25,210,27,0)');
            grad.addColorStop(0.12, 'rgba(25,210,27,0.35)');
            grad.addColorStop(0.5, 'rgba(25,230,27,0.9)');
            grad.addColorStop(1, '#22ff22');
            ctx.strokeStyle = grad;
            // faint floor
            ctx.beginPath();
            const steps: number[] = [];
            for (let z = near; z < camZ + FAR; z += z - camZ < 20 ? 1 : 3) steps.push(z);
            let first = true;
            for (const z of steps) {
                const p = proj(cx(z) - hw(z), 0, z)!;
                if (first) ctx.moveTo(p[0], p[1]);
                else ctx.lineTo(p[0], p[1]);
                first = false;
            }
            for (let i = steps.length - 1; i >= 0; i--) {
                const z = steps[i];
                const p = proj(cx(z) + hw(z), 0, z)!;
                ctx.lineTo(p[0], p[1]);
            }
            ctx.closePath();
            ctx.fillStyle = 'rgba(0,40,0,0.18)';
            ctx.fill();

            // longitudinal lines
            const N = 8;
            for (let i = 0; i <= N; i++) {
                const u = -1 + (2 * i) / N;
                const edge = i === 0 || i === N;
                ctx.lineWidth = (edge ? 2.6 : 1.3) * Math.max(0.7, k);
                ctx.beginPath();
                let st = true;
                for (const z of steps) {
                    const p = proj(cx(z) + u * hw(z), 0, z)!;
                    if (st) ctx.moveTo(p[0], p[1]);
                    else ctx.lineTo(p[0], p[1]);
                    st = false;
                }
                ctx.stroke();
            }
            // cross lines every 3 units, fixed to the world so they scroll
            ctx.lineWidth = 1.3 * Math.max(0.7, k);
            ctx.beginPath();
            const gap = 3;
            for (let z = Math.ceil(near / gap) * gap; z < camZ + FAR; z += gap) {
                const a = proj(cx(z) - hw(z), 0, z)!;
                const b = proj(cx(z) + hw(z), 0, z)!;
                ctx.moveTo(a[0], a[1]);
                ctx.lineTo(b[0], b[1]);
            }
            ctx.stroke();
        };

        const drawOrb = () => {
            if (!orb.on) return;
            const p = proj(orb.x, 0.55, orb.z);
            if (!p) return;
            const r = Math.max(1.5, 0.32 * p[2]);
            const a = Math.min(1, (camZ + FAR - orb.z) / 30);
            ctx.globalAlpha = a;
            const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 2.6);
            g.addColorStop(0, 'rgba(160,255,255,1)');
            g.addColorStop(0.35, 'rgba(0,230,255,0.9)');
            g.addColorStop(1, 'rgba(0,200,255,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(p[0], p[1], r * 2.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        };

        const drawPlayer = (now: number) => {
            const tilt = state === 'playing' || state === 'menu' ? (-vx / 9) * 0.28 : 0;
            const p = proj(px, py + PS / 2, pz);
            if (!p) return;
            ctx.save();
            ctx.translate(p[0], p[1]);
            ctx.rotate(tilt + spinRot);
            ctx.translate(-p[0], -p[1]);
            const shielded = shield > 0 && (shield > 1.2 || Math.floor(now * 10) % 2 === 0);
            if (shielded) {
                const r = 1.05 * p[2];
                const g = ctx.createRadialGradient(p[0], p[1], r * 0.2, p[0], p[1], r * 1.25);
                g.addColorStop(0, 'rgba(120,255,255,1)');
                g.addColorStop(0.72, 'rgba(0,235,255,1)');
                g.addColorStop(0.85, 'rgba(0,200,255,0.45)');
                g.addColorStop(1, 'rgba(0,180,255,0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(p[0], p[1], r * 1.25, 0, Math.PI * 2);
                ctx.fill();
            }
            drawBox(px, py, pz, PS, shielded ? WHITE : RED);
            if (shielded) {
                // little sparks on the bubble
                ctx.strokeStyle = 'rgba(230,255,255,0.9)';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                for (let i = 0; i < 3; i++) {
                    const a = now * 3 + i * 2.1 + Math.sin(now * 17 + i) * 0.4;
                    const r = 1.0 * p[2];
                    ctx.moveTo(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r);
                    ctx.lineTo(p[0] + Math.cos(a + 0.15) * r * 0.8, p[1] + Math.sin(a + 0.15) * r * 0.8);
                    ctx.lineTo(p[0] + Math.cos(a + 0.3) * r * 0.95, p[1] + Math.sin(a + 0.3) * r * 0.95);
                }
                ctx.stroke();
            }
            ctx.restore();
        };

        const ribbon = (x: number, y: number, s: number) => {
            ctx.fillStyle = '#e2a72e';
            ctx.beginPath();
            ctx.moveTo(x - s * 0.35, y + s * 0.1);
            ctx.lineTo(x - s * 0.5, y + s * 0.75);
            ctx.lineTo(x - s * 0.22, y + s * 0.6);
            ctx.lineTo(x - s * 0.05, y + s * 0.8);
            ctx.lineTo(x + s * 0.05, y + s * 0.8);
            ctx.lineTo(x + s * 0.22, y + s * 0.6);
            ctx.lineTo(x + s * 0.5, y + s * 0.75);
            ctx.lineTo(x + s * 0.35, y + s * 0.1);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(x, y, s * 0.42, 0, Math.PI * 2);
            ctx.fillStyle = '#f2c84b';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(x, y, s * 0.27, 0, Math.PI * 2);
            ctx.fillStyle = '#3a2a10';
            ctx.fill();
            star(x, y, s * 0.17, '#f2c84b');
        };
        const star = (x: number, y: number, r: number, c: string) => {
            ctx.beginPath();
            for (let i = 0; i < 10; i++) {
                const a = -Math.PI / 2 + (i * Math.PI) / 5;
                const rr = i % 2 ? r * 0.45 : r;
                ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
            }
            ctx.closePath();
            ctx.fillStyle = c;
            ctx.fill();
        };
        const trophy = (x: number, y: number, s: number) => {
            ctx.fillStyle = '#e8b43a';
            ctx.beginPath();
            ctx.moveTo(x - s * 0.5, y - s * 0.45);
            ctx.lineTo(x + s * 0.5, y - s * 0.45);
            ctx.quadraticCurveTo(x + s * 0.48, y + s * 0.2, x, y + s * 0.25);
            ctx.quadraticCurveTo(x - s * 0.48, y + s * 0.2, x - s * 0.5, y - s * 0.45);
            ctx.fill();
            ctx.lineWidth = s * 0.09;
            ctx.strokeStyle = '#e8b43a';
            ctx.beginPath();
            ctx.arc(x - s * 0.5, y - s * 0.2, s * 0.18, Math.PI * 0.5, Math.PI * 1.5);
            ctx.arc(x + s * 0.5, y - s * 0.2, s * 0.18, -Math.PI * 0.5, Math.PI * 0.5);
            ctx.stroke();
            ctx.fillRect(x - s * 0.07, y + s * 0.2, s * 0.14, s * 0.25);
            ctx.fillRect(x - s * 0.3, y + s * 0.42, s * 0.6, s * 0.12);
            star(x, y - s * 0.14, s * 0.17, '#fff3c4');
        };

        const font = (w: number, size: number, italic = false) => `${italic ? 'italic ' : ''}${w} ${size}px "Helvetica Neue", Roboto, "Segoe UI", Arial, sans-serif`;

        const button = (label: string, cxp: number, cyp: number, w: number, h: number, key: keyof typeof hit, fill = 'rgba(215,215,215,0.92)', color = '#333') => {
            const x = cxp - w / 2;
            const y = cyp - h / 2;
            hit[key] = [x, y, w, h];
            ctx.fillStyle = fill;
            ctx.beginPath();
            ctx.roundRect(x, y, w, h, 6 * k);
            ctx.fill();
            ctx.fillStyle = color;
            ctx.font = font(400, 22 * k);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, cxp, cyp + 1);
        };

        const drawHud = () => {
            ctx.textBaseline = 'alphabetic';
            ctx.textAlign = 'left';
            ctx.fillStyle = 'rgba(200,200,200,0.85)';
            ctx.font = font(300, 19 * k);
            ctx.fillText('High Score', 16 * k, 30 * k);
            ctx.textAlign = 'center';
            ctx.fillText(String(Math.max(bestScore, Math.floor(score))), 16 * k + ctx.measureText('High Score').width / 2, 54 * k);
            if (state !== 'menu') {
                ctx.fillStyle = '#f4f4f4';
                ctx.font = font(200, 46 * k);
                ctx.fillText(String(Math.floor(score)), W / 2, 56 * k);
            }
            const s = 34 * k;
            ribbon(W - 150 * k, 30 * k, s);
            trophy(W - 98 * k, 32 * k, s);
            const bx = W - 58 * k;
            const by = 12 * k;
            const bs = 42 * k;
            hit.pause = [bx - 6, by - 6, bs + 12, bs + 12];
            ctx.fillStyle = '#d2d2d2';
            ctx.fillRect(bx, by, bs, bs);
            ctx.fillStyle = '#3a3a3a';
            ctx.fillRect(bx + bs * 0.32, by + bs * 0.25, bs * 0.1, bs * 0.5);
            ctx.fillRect(bx + bs * 0.58, by + bs * 0.25, bs * 0.1, bs * 0.5);
        };

        // ---------- loop ----------
        let last = performance.now();
        let raf = 0;
        let statTick = 0;
        const step = (nowMs: number) => {
            raf = requestAnimationFrame(step);
            const dt = Math.min(0.05, (nowMs - last) / 1000);
            last = nowMs;
            if (!visible) return;
            const now = nowMs / 1000;
            const ta = state === 'playing' ? 'none' : 'pan-y';
            if (cv.style.touchAction !== ta) cv.style.touchAction = ta;
            f = H * 0.95;
            hy = H * 0.34;

            // ----- update -----
            if (state === 'playing' || state === 'menu') {
                const v = state === 'menu' ? V0 * 0.8 : speed();
                if (state === 'playing') t += dt;
                pz += v * dt;
                let steer = 0;
                if (state === 'playing') {
                    for (const s of pointers.values()) steer += s;
                    if (keys.l) steer -= 1;
                    if (keys.r) steer += 1;
                    steer = Math.max(-1, Math.min(1, steer));
                } else {
                    // attract mode: follow the centre line, dodge lazily
                    const target = cx(pz + 6);
                    steer = Math.max(-1, Math.min(1, (target - px) * 0.8));
                    for (const o of obs) if (o.z > pz && o.z < pz + 9 && Math.abs(o.x - px) < 1.3) steer = o.x > px ? -1 : 1;
                }
                const vmax = 2.5 + 0.42 * v;
                vx += (steer * vmax - vx) * Math.min(1, dt * 7);
                px += vx * dt;
                if (state === 'playing') {
                    score += 25 * (v / V0) * dt;
                    if (shield > 0) shield = Math.max(0, shield - dt);
                }
                spawn();
                // collisions
                for (const o of obs) {
                    if (o.flung) continue;
                    if (Math.abs(o.z - pz) < (o.s + PS) / 2 - 0.1 && Math.abs(o.x - px) < (o.s + PS) / 2 - 0.15) {
                        if (state === 'menu') {
                            o.flung = true;
                            o.vy = 6;
                            o.vx = o.x > px ? 5 : -5;
                            o.spin = 4;
                        } else if (shield > 0) {
                            o.flung = true;
                            o.vy = 7 + Math.random() * 3;
                            o.vx = (o.x > px ? 1 : -1) * (5 + Math.random() * 4);
                            o.spin = (Math.random() - 0.5) * 12;
                            flash = 0.15;
                        } else {
                            state = 'dead';
                            fallT = 0;
                            flash = 0.25;
                        }
                    }
                }
                if (orb.on && Math.abs(orb.z - pz) < 1 && Math.abs(orb.x - px) < 1) {
                    orb.on = false;
                    nextOrb = pz + 260 + rand() * 180;
                    if (state === 'playing') shield = SHIELD_T;
                }
                if (orb.on && orb.z < camZ) {
                    orb.on = false;
                    nextOrb = pz + 220 + rand() * 160;
                }
                // off the edge?
                if (Math.abs(px - cx(pz)) > hw(pz) + 0.25) {
                    if (state === 'menu') px = cx(pz);
                    else {
                        state = 'falling';
                        fallT = 0;
                        fallVy = 0;
                    }
                }
            } else if (state === 'falling' || state === 'dead') {
                fallT += dt;
                if (state === 'falling') {
                    const v = speed() * Math.max(0, 1 - fallT * 1.2);
                    pz += v * dt;
                    px += vx * dt;
                    fallVy -= 22 * dt;
                    spinRot += dt * 2.2 * (vx >= 0 ? 1 : -1);
                    py += fallVy * dt;
                    if (fallT > 0.9) {
                        state = 'dead';
                        fallT = 0;
                    }
                }
            }
            if ((state === 'dead' || state === 'falling') && score > bestScore) {
                bestScore = Math.floor(score);
                newBest = true;
                try {
                    localStorage.setItem(BEST_KEY, String(bestScore));
                } catch {}
                setBest(bestScore);
            }
            // flung cubes + recycle
            for (let i = obs.length - 1; i >= 0; i--) {
                const o = obs[i];
                if (o.flung && state !== 'paused') {
                    o.vy -= 20 * dt;
                    o.y += o.vy * dt;
                    o.x += o.vx * dt;
                    o.rot += o.spin * dt;
                }
                if (o.z < camZ - 1 || o.y < -30) {
                    obsPool.put(o);
                    obs.splice(i, 1);
                }
            }
            if (state !== 'paused' && state !== 'dead') {
                camZ = pz - 5;
                camX += (px - camX) * Math.min(1, dt * 5);
                const curv = (cx(pz + 34) - 2 * cx(pz + 17) + cx(pz)) / (17 * 17);
                const target = Math.max(-0.55, Math.min(0.55, -curv * 26 - (vx / 12) * 0.12));
                roll += (target - roll) * Math.min(1, dt * 2.5);
            }
            if (flash > 0) flash = Math.max(0, flash - dt);

            // ----- draw -----
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.fillStyle = '#000';
            ctx.fillRect(0, 0, W, H);
            ctx.save();
            ctx.translate(W / 2, H * 0.62);
            ctx.rotate(roll);
            ctx.translate(-W / 2, -H * 0.62);
            for (const s of stars) {
                ctx.globalAlpha = s.a;
                ctx.fillStyle = '#fff';
                const sx = ((((s.x * W - camX * 1.5) % (W * 1.8)) + W * 1.8) % (W * 1.8)) - W * 0.4;
                ctx.fillRect(sx, s.y * H, s.r, s.r);
            }
            ctx.globalAlpha = 1;
            drawTrack();
            // far to near
            const sorted = [...obs].sort((a, b) => b.z - a.z);
            let drewPlayer = false;
            let drewOrb = false;
            for (const o of sorted) {
                if (!drewOrb && orb.on && orb.z > o.z) {
                    drawOrb();
                    drewOrb = true;
                }
                if (!drewPlayer && o.z < pz - 0.01) {
                    drawPlayer(now);
                    drewPlayer = true;
                }
                if (o.z > camZ + FAR) continue;
                const a = Math.min(1, (camZ + FAR - o.z) / 25);
                if (o.flung) {
                    const p = proj(o.x, o.y + o.s / 2, o.z);
                    if (p) {
                        ctx.save();
                        ctx.translate(p[0], p[1]);
                        ctx.rotate(o.rot);
                        ctx.translate(-p[0], -p[1]);
                        drawBox(o.x, o.y, o.z, o.s, GREEN, a);
                        ctx.restore();
                    }
                } else drawBox(o.x, o.y, o.z, o.s, GREEN, a);
            }
            if (!drewOrb) drawOrb();
            if (!drewPlayer) drawPlayer(now);
            ctx.restore();

            if (flash > 0) {
                ctx.fillStyle = `rgba(255,255,255,${flash})`;
                ctx.fillRect(0, 0, W, H);
            }
            drawHud();

            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            if (state === 'menu') {
                ctx.fillStyle = 'rgba(0,0,0,0.45)';
                ctx.fillRect(0, 0, W, H);
                ctx.fillStyle = '#ff1a10';
                ctx.font = font(800, Math.min(78 * k, W / 8.5), true);
                ctx.fillText('CUBE RUNNER', W / 2, H * 0.29);
                button('START', W / 2, H * 0.47, 170 * k, 50 * k, 'start');
                ctx.fillStyle = 'rgba(230,230,230,0.85)';
                ctx.font = font(300, Math.max(12, 15 * k));
                ctx.fillText(W < 520 ? 'Hold the left or right side to steer' : 'Hold the left or right half to steer, or use the ← → keys', W / 2, H * 0.93);
            } else if (state === 'paused') {
                ctx.fillStyle = 'rgba(90,90,90,0.55)';
                ctx.fillRect(0, 0, W, H);
                button('Resume', W / 2, H * 0.44, 210 * k, 50 * k, 'resume');
                button('Main Menu', W / 2, H * 0.6, 210 * k, 50 * k, 'menu');
            } else if (state === 'dead' && fallT > 0.25) {
                ctx.fillStyle = 'rgba(190,190,190,0.85)';
                ctx.font = font(200, 40 * k);
                ctx.fillText('Tap to Restart', W / 2, H * 0.42);
                if (newBest) {
                    ctx.fillStyle = '#f2c84b';
                    ctx.font = font(400, 17 * k);
                    ctx.fillText('New high score!', W / 2, H * 0.42 + 38 * k);
                }
            }

            statTick += dt;
            if (statTick > 0.5) {
                statTick = 0;
                setPool((p) => (p.created === obsPool.created && p.reused === obsPool.reused ? p : { created: obsPool.created, reused: obsPool.reused }));
            }
        };
        raf = requestAnimationFrame(step);

        return () => {
            cancelAnimationFrame(raf);
            ro.disconnect();
            io.disconnect();
            document.removeEventListener('visibilitychange', onVis);
            cv.removeEventListener('pointerdown', onDown);
            cv.removeEventListener('pointermove', onMove);
            cv.removeEventListener('pointerup', onUp);
            cv.removeEventListener('pointercancel', onUp);
            cv.removeEventListener('keydown', kd);
            cv.removeEventListener('keyup', ku);
        };
    }, []);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div ref={wrap} style={{ width: '100%' }}>
                <canvas
                    ref={canvas}
                    tabIndex={0}
                    aria-label="Cube Runner remake. Hold the left or right half of the game, or use the arrow keys, to steer. Space starts and restarts, P pauses."
                    style={{ width: '100%', display: 'block', borderRadius: 10, background: '#000', touchAction: 'pan-y', userSelect: 'none', WebkitUserSelect: 'none', outline: 'none', cursor: 'pointer' }}
                />
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 18px', fontSize: 13, color: '#5d5a52', fontFamily: 'ui-monospace, "Fira Mono", monospace' }}>
                <span>
                    your best: <b style={{ color: '#c62a1e' }}>{best}</b>
                </span>
                <span>
                    object pool: <b>{pool.created}</b> cubes built, <b>{pool.reused}</b> reused
                </span>
            </div>
        </div>
    );
}
