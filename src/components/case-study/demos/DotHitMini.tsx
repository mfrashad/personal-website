import { useEffect, useRef, useState } from 'react';

// Dot Hit! (2017), remade as a tiny canvas game.
// Two red dots on a ring: one sits on the white dot you just hit, the other swings around it.
// Tap (or swipe the arrow's way, in SWIPE mode) when the swinging dot overlaps the next white dot.
// It then becomes the pivot and the other dot starts swinging. Miss and it's GAME OVER.
// Dead-centre hits score "PERFECT +1". The background changes colour every 10 points.

type Mode = 'tap' | 'swipe';
type Diff = 'easy' | 'normal' | 'hard';
type State = 'menu' | 'playing' | 'over';
type Dir = 0 | 1 | 2 | 3; // up right down left

interface Dot {
    x: number;
    y: number;
    dir: Dir;
    born: number;
    gone: number; // time it was passed (fade out), 0 = live
}

const PALETTES: [string, string][] = [
    ['#25241e', '#4f4746'], // warm grey-brown (menu in the video)
    ['#0a1e25', '#163640'], // navy / teal
    ['#0b2c15', '#24492c'], // green
    ['#2b1637', '#472843'], // purple
    ['#1d2321', '#343c3d'], // slate
];
const SPEED: Record<Diff, number> = { easy: 2.3, normal: 3.0, hard: 3.8 };

// 5x7 pixel font for the LED-style labels (TAP, SWIPE, GAME OVER...)
const GLYPHS: Record<string, string[]> = {
    A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
    E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
    H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
    I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
    L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
    N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
    O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
    P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
    R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
    T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
    V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
    W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
    Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
    ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

const BEST_KEY = 'cs-dot-hit-best';
const sans = (w: number, s: number, italic = false) => `${italic ? 'italic ' : ''}${w} ${s}px "Helvetica Neue", Roboto, "Segoe UI", Arial, sans-serif`;

export default function DotHitMini() {
    const wrap = useRef<HTMLDivElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const [mode, setMode] = useState<Mode>('tap');
    const [diff, setDiff] = useState<Diff>('normal');
    const [bests, setBests] = useState<Record<string, number>>({});
    const settings = useRef({ mode, diff });
    settings.current = { mode, diff };
    const setters = useRef({ setMode, setDiff });

    useEffect(() => {
        const cv = canvas.current!;
        const box = wrap.current!;
        const ctx = cv.getContext('2d')!;
        let W = 360;
        let H = 540;
        let dpr = 1;

        let best: Record<string, number> = {};
        try {
            best = JSON.parse(localStorage.getItem(BEST_KEY) || '{}') || {};
        } catch {}
        setBests(best);
        const bestKey = () => `${settings.current.mode}-${settings.current.diff}`;

        const resize = () => {
            const cw = Math.min(box.clientWidth || 360, 400);
            W = cw;
            H = Math.round(cw * 1.5);
            dpr = Math.min(2, window.devicePixelRatio || 1);
            cv.width = Math.round(W * dpr);
            cv.height = Math.round(H * dpr);
            cv.style.width = W + 'px';
            cv.style.height = H + 'px';
        };
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(box);

        // pixel text cache
        const pixCache = new Map<string, HTMLCanvasElement>();
        const pixText = (text: string, px: number, color = '#ff1a10', glow = true) => {
            const key = `${text}|${px}|${color}|${glow}|${dpr}`;
            let c = pixCache.get(key);
            if (!c) {
                c = document.createElement('canvas');
                const pad = glow ? px * 3 : 0;
                const w = text.length * 6 * px - px + pad * 2;
                const h = 7 * px + pad * 2;
                c.width = Math.ceil(w * dpr);
                c.height = Math.ceil(h * dpr);
                const g = c.getContext('2d')!;
                g.scale(dpr, dpr);
                g.fillStyle = color;
                if (glow) {
                    g.shadowColor = color;
                    g.shadowBlur = px * 2.2;
                }
                [...text].forEach((ch, i) => {
                    const gl = GLYPHS[ch] || GLYPHS[' '];
                    for (let r = 0; r < 7; r++) for (let q = 0; q < 5; q++) if (gl[r][q] === '1') g.fillRect(pad + (i * 6 + q) * px, pad + r * px, px * 0.92, px * 0.92);
                });
                pixCache.set(key, c);
            }
            return c;
        };
        const drawPix = (text: string, x: number, y: number, px: number, color?: string, alpha = 1) => {
            const c = pixText(text, px, color);
            ctx.globalAlpha = alpha;
            ctx.drawImage(c, x - c.width / dpr / 2, y - c.height / dpr / 2, c.width / dpr, c.height / dpr);
            ctx.globalAlpha = 1;
        };

        // ---------- game state ----------
        let state: State = 'menu';
        let dots: Dot[] = [];
        let pivot = 0; // index of the dot the pivot red dot sits on
        let ang = 0; // angle of the swinging dot around the pivot
        let dirSign = 1;
        let score = 0;
        let newBest = false;
        let pal = 0;
        let palFrom = 0;
        let palT = 1;
        let camX = 0;
        let camY = 0;
        let clock = 0;
        let overT = 0;
        let swapT = 1; // pivot swap animation
        let swapFrom = { x: 0, y: 0 };
        const floaters: { x: number; y: number; t: number; text: string }[] = [];
        const sparks: { x: number; y: number; vx: number; vy: number; t: number }[] = [];
        const stars = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() < 0.2 ? 1.6 : 1, a: 0.35 + Math.random() * 0.6, v: 0.004 + Math.random() * 0.01 }));

        const D = () => W * 0.27; // ring diameter = distance between the red dots = distance between white dots
        const RW = () => W * 0.058; // white dot radius
        const RR = () => W * 0.022; // red dot radius

        const addDot = () => {
            const last = dots[dots.length - 1];
            const prev = dots[dots.length - 2];
            let heading = prev ? Math.atan2(last.y - prev.y, last.x - prev.x) : -Math.PI / 2;
            heading += (Math.random() * 2 - 1) * 1.3; // never folds straight back onto the previous dot
            dots.push({ x: last.x + Math.cos(heading) * D(), y: last.y + Math.sin(heading) * D(), dir: Math.floor(Math.random() * 4) as Dir, born: clock, gone: 0 });
        };

        const reset = () => {
            dots = [{ x: 0, y: 0, dir: 0, born: clock - 1, gone: 0 }];
            for (let i = 0; i < 4; i++) addDot();
            pivot = 0;
            const t = dots[1];
            // start the swinging dot opposite-ish the first target so there's a moment to read the screen
            ang = Math.atan2(t.y, t.x) + Math.PI * 0.9;
            dirSign = 1;
            score = 0;
            newBest = false;
            palFrom = pal;
            pal = 0;
            palT = palFrom === 0 ? 1 : 0;
            camX = (dots[0].x + dots[1].x) / 2;
            camY = (dots[0].y + dots[1].y) / 2;
            floaters.length = 0;
            sparks.length = 0;
            swapT = 1;
        };
        reset();

        const speed = () => SPEED[settings.current.diff] * (1 + Math.min(0.45, score * 0.012));
        const wrapA = (a: number) => {
            a = (a + Math.PI) % (Math.PI * 2);
            if (a < 0) a += Math.PI * 2;
            return a - Math.PI;
        };

        const gameOver = () => {
            state = 'over';
            overT = 0;
        };

        const act = (dir: Dir | null) => {
            // dir null = a tap
            if (state === 'menu') return;
            if (state === 'over') {
                if (overT > 0.35) {
                    reset();
                    state = 'playing';
                }
                return;
            }
            const mode = settings.current.mode;
            if (mode === 'swipe' && dir === null) return; // taps don't count in swipe mode
            const p = dots[pivot];
            const t = dots[pivot + 1];
            const target = Math.atan2(t.y - p.y, t.x - p.x);
            const delta = Math.abs(wrapA(ang - target));
            const tol = (RW() + RR() * 0.6) / D();
            const ok = delta < tol && (mode === 'tap' || dir === t.dir);
            if (!ok) {
                gameOver();
                return;
            }
            const perfect = delta < tol * 0.35;
            score += perfect ? 2 : 1;
            if (perfect) {
                floaters.push({ x: t.x, y: t.y - RW() * 1.6, t: 0, text: 'PERFECT +1' });
                for (let i = 0; i < 18; i++) {
                    const a = Math.random() * Math.PI * 2;
                    const s = 30 + Math.random() * 90;
                    sparks.push({ x: t.x, y: t.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0 });
                }
            }
            const b = best[bestKey()] || 0;
            if (score > b) {
                best = { ...best, [bestKey()]: score };
                newBest = true;
                try {
                    localStorage.setItem(BEST_KEY, JSON.stringify(best));
                } catch {}
                setBests(best);
            }
            const np = Math.floor(score / 10) % PALETTES.length;
            if (np !== pal) {
                palFrom = pal;
                pal = np;
                palT = 0;
            }
            // swap: the dot on the target becomes the pivot, the old pivot dot swings
            swapFrom = { x: p.x, y: p.y };
            swapT = 0;
            p.gone = clock;
            ang = Math.atan2(p.y - t.y, p.x - t.x);
            pivot++;
            while (dots.length < pivot + 5) addDot();
        };

        // ---------- input ----------
        const regions: { r: number[]; fn: () => void }[] = [];
        let down: { x: number; y: number; id: number; used: boolean } | null = null;
        const local = (e: PointerEvent) => {
            const r = cv.getBoundingClientRect();
            return { x: e.clientX - r.left, y: e.clientY - r.top };
        };
        const onDown = (e: PointerEvent) => {
            cv.focus({ preventScroll: true });
            const { x, y } = local(e);
            if (state === 'menu') {
                for (const g of regions) if (x >= g.r[0] && x <= g.r[0] + g.r[2] && y >= g.r[1] && y <= g.r[1] + g.r[3]) return g.fn();
                return;
            }
            if (state === 'over') {
                for (const g of regions) if (x >= g.r[0] && x <= g.r[0] + g.r[2] && y >= g.r[1] && y <= g.r[1] + g.r[3]) return g.fn();
                act(null);
                return;
            }
            e.preventDefault();
            down = { x, y, id: e.pointerId, used: false };
            try {
                cv.setPointerCapture(e.pointerId);
            } catch {}
            if (settings.current.mode === 'tap') {
                down.used = true;
                act(null);
            }
        };
        const onMove = (e: PointerEvent) => {
            if (!down || down.used || down.id !== e.pointerId) return;
            const { x, y } = local(e);
            const dx = x - down.x;
            const dy = y - down.y;
            if (Math.hypot(dx, dy) < 16) return;
            down.used = true;
            act(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
        };
        const onUp = () => {
            down = null;
        };
        const keyDir: Record<string, Dir> = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3 };
        const onKey = (e: KeyboardEvent) => {
            if (e.repeat) return;
            const s = settings.current;
            if (state === 'menu') {
                if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    play();
                } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                    e.preventDefault();
                    setters.current.setMode(s.mode === 'tap' ? 'swipe' : 'tap');
                } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                    e.preventDefault();
                    const order: Diff[] = ['easy', 'normal', 'hard'];
                    const i = order.indexOf(s.diff) + (e.key === 'ArrowDown' ? 1 : -1);
                    setters.current.setDiff(order[Math.max(0, Math.min(2, i))]);
                }
                return;
            }
            if (e.key === 'Escape' || e.key === 'm' || e.key === 'M') {
                state = 'menu';
                return;
            }
            if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                act(null);
            } else if (e.key in keyDir) {
                e.preventDefault();
                if (state === 'over') act(null);
                else act(keyDir[e.key]);
            }
        };
        const play = () => {
            reset();
            state = 'playing';
        };
        cv.addEventListener('pointerdown', onDown);
        cv.addEventListener('pointermove', onMove);
        cv.addEventListener('pointerup', onUp);
        cv.addEventListener('pointercancel', onUp);
        cv.addEventListener('keydown', onKey);

        let visible = true;
        const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
        io.observe(cv);

        // ---------- drawing ----------
        const lerpHex = (a: string, b: string, t: number) => {
            const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
            const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
            return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
        };
        const glowDot = (x: number, y: number, r: number, alpha: number, glow = true) => {
            ctx.globalAlpha = alpha;
            if (glow) {
                const g = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 2.6);
                g.addColorStop(0, 'rgba(255,255,255,0.35)');
                g.addColorStop(1, 'rgba(255,255,255,0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(x, y, r * 2.6, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        };
        const arrow = (x: number, y: number, r: number, dir: Dir, alpha: number) => {
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(x, y);
            ctx.rotate((dir * Math.PI) / 2);
            ctx.fillStyle = '#111';
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.5);
            ctx.lineTo(r * 0.48, r * 0.32);
            ctx.lineTo(-r * 0.48, r * 0.32);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        };
        const redDot = (x: number, y: number) => {
            ctx.fillStyle = '#ff2a1c';
            ctx.beginPath();
            ctx.arc(x, y, RR(), 0, Math.PI * 2);
            ctx.fill();
        };
        const ring = (ax: number, ay: number, bx: number, by: number) => {
            ctx.strokeStyle = 'rgba(170,25,20,0.75)';
            ctx.lineWidth = Math.max(1, W * 0.0045);
            ctx.beginPath();
            ctx.arc((ax + bx) / 2, (ay + by) / 2, Math.hypot(bx - ax, by - ay) / 2, 0, Math.PI * 2);
            ctx.stroke();
        };

        const drawMenu = () => {
            regions.length = 0;
            const s = settings.current;
            // mode cards
            const cw = W * 0.36;
            const ch = W * 0.2;
            const cy = H * 0.17;
            (['tap', 'swipe'] as Mode[]).forEach((m, i) => {
                const x = W / 2 + (i === 0 ? -cw - W * 0.02 : W * 0.02);
                const on = s.mode === m;
                ctx.fillStyle = on ? 'rgba(20,20,20,0.55)' : 'rgba(20,20,20,0.25)';
                ctx.fillRect(x, cy - ch / 2, cw, ch);
                drawPix(m.toUpperCase(), x + cw / 2, cy, W * (m === 'tap' ? 0.017 : 0.0125), '#ff1a10', on ? 1 : 0.35);
                regions.push({ r: [x, cy - ch / 2, cw, ch], fn: () => setters.current.setMode(m) });
            });
            ctx.fillStyle = 'rgba(255,255,255,0.55)';
            ctx.font = sans(300, W * 0.034);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(s.mode === 'tap' ? 'Tap when the dots overlap' : 'Swipe the arrow’s way when the dots overlap', W / 2, cy + ch / 2 + W * 0.05);

            // D (ring) T title
            const ty = H * 0.47;
            const R = W * 0.13;
            ctx.save();
            ctx.shadowColor = '#ff1a10';
            ctx.shadowBlur = W * 0.04;
            ctx.fillStyle = '#ff1a10';
            ctx.font = sans(500, W * 0.33);
            ctx.textBaseline = 'middle';
            ctx.fillText('D', W / 2 - R - W * 0.13, ty + W * 0.01);
            ctx.fillText('T', W / 2 + R + W * 0.13, ty + W * 0.01);
            ctx.restore();
            ring(W / 2, ty - R, W / 2, ty + R);
            const a = clock * 1.6;
            redDot(W / 2 + Math.cos(a) * R, ty + Math.sin(a) * R);
            redDot(W / 2 - Math.cos(a) * R, ty - Math.sin(a) * R);
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.moveTo(W / 2 - R * 0.28, ty - R * 0.36);
            ctx.lineTo(W / 2 + R * 0.4, ty);
            ctx.lineTo(W / 2 - R * 0.28, ty + R * 0.36);
            ctx.closePath();
            ctx.fill();
            regions.push({ r: [W / 2 - R * 1.2, ty - R * 1.2, R * 2.4, R * 2.4], fn: play });

            // difficulty stack
            const dy0 = H * 0.68;
            const rowH = W * 0.075;
            (['easy', 'normal', 'hard'] as Diff[]).forEach((d, i) => {
                const on = s.diff === d;
                const bw = on ? W * 0.36 : W * 0.28;
                const y = dy0 + i * (rowH + 2);
                ctx.fillStyle = on ? '#ff1a10' : '#b3150c';
                ctx.fillRect(W / 2 - bw / 2, y, bw, rowH);
                ctx.fillStyle = '#fff';
                ctx.font = sans(on ? 800 : 700, rowH * 0.72);
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(d[0].toUpperCase() + d.slice(1), W / 2, y + rowH / 2 + 1);
                regions.push({ r: [W / 2 - W * 0.2, y, W * 0.4, rowH + 2], fn: () => setters.current.setDiff(d) });
            });
            ctx.fillStyle = 'rgba(255,255,255,0.5)';
            ctx.font = sans(300, W * 0.032);
            ctx.fillText('press play (or Space)', W / 2, H * 0.93);
        };

        let last = performance.now();
        let raf = 0;
        const step = (nowMs: number) => {
            raf = requestAnimationFrame(step);
            const dt = Math.min(0.05, (nowMs - last) / 1000);
            last = nowMs;
            if (!visible) return;
            const ta = state === 'playing' ? 'none' : 'pan-y';
            if (cv.style.touchAction !== ta) cv.style.touchAction = ta;
            clock += dt;
            palT = Math.min(1, palT + dt / 1.2);
            if (state === 'playing') ang += dirSign * speed() * dt;
            if (state === 'over') overT += dt;
            swapT = Math.min(1, swapT + dt / 0.12);

            // camera follows the pivot / next target midpoint
            const p = dots[pivot];
            const t = dots[pivot + 1];
            const tx = (p.x + t.x) / 2;
            const ty = (p.y + t.y) / 2;
            camX += (tx - camX) * Math.min(1, dt * 3);
            camY += (ty - camY) * Math.min(1, dt * 3);
            const ox = W / 2 - camX;
            const oy = H * 0.5 - camY;

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const top = lerpHex(PALETTES[palFrom][0], PALETTES[pal][0], palT);
            const bot = lerpHex(PALETTES[palFrom][1], PALETTES[pal][1], palT);
            const bg = ctx.createLinearGradient(0, 0, W * 0.3, H);
            bg.addColorStop(0, top);
            bg.addColorStop(1, bot);
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = '#fff';
            for (const s of stars) {
                s.y -= s.v * dt;
                if (s.y < 0) s.y += 1;
                ctx.globalAlpha = s.a;
                const sx = (((s.x * W + ox * 0.15) % W) + W) % W;
                const sy = (((s.y * H + oy * 0.15) % H) + H) % H;
                ctx.fillRect(sx, sy, s.r, s.r);
            }
            ctx.globalAlpha = 1;

            if (state === 'menu') {
                drawMenu();
            } else {
                regions.length = 0;
                const mode = settings.current.mode;
                // dots: past ones fade, next one bright, later ones dim
                for (let i = 0; i < dots.length; i++) {
                    const d = dots[i];
                    if (i === 0) continue; // the run starts in empty space, like the original
                    let a = 1;
                    let glow = true;
                    let r = RW();
                    if (d.gone) a = Math.max(0, 1 - (clock - d.gone) / 0.5);
                    else if (i > pivot + 1) {
                        a = 0.32;
                        glow = false;
                        r *= 0.92;
                    }
                    a *= Math.min(1, (clock - d.born) / 0.35);
                    if (a <= 0.01) continue;
                    glowDot(d.x + ox, d.y + oy, r, a, glow);
                    if (mode === 'swipe' && i > 0) arrow(d.x + ox, d.y + oy, r, d.dir, a);
                }
                // red dots + ring
                const sw = swapT < 1 ? 1 - Math.pow(1 - swapT, 2) : 1;
                const px0 = p.x + ox;
                const py0 = p.y + oy;
                const ox2 = px0 + Math.cos(ang) * D();
                const oy2 = py0 + Math.sin(ang) * D();
                // during the swap the pivot dot slides in from where it was
                const fx = swapT < 1 ? swapFrom.x + ox + (ox2 - (swapFrom.x + ox)) * sw : ox2;
                const fy = swapT < 1 ? swapFrom.y + oy + (oy2 - (swapFrom.y + oy)) * sw : oy2;
                ring(px0, py0, fx, fy);
                redDot(px0, py0);
                redDot(fx, fy);

                // effects
                for (let i = sparks.length - 1; i >= 0; i--) {
                    const s = sparks[i];
                    s.t += dt;
                    s.x += s.vx * dt;
                    s.y += s.vy * dt;
                    if (s.t > 0.6) {
                        sparks.splice(i, 1);
                        continue;
                    }
                    ctx.globalAlpha = 1 - s.t / 0.6;
                    ctx.fillStyle = '#fff';
                    ctx.fillRect(s.x + ox, s.y + oy, 2, 2);
                }
                ctx.globalAlpha = 1;
                for (let i = floaters.length - 1; i >= 0; i--) {
                    const fl = floaters[i];
                    fl.t += dt;
                    if (fl.t > 1.1) {
                        floaters.splice(i, 1);
                        continue;
                    }
                    ctx.globalAlpha = Math.max(0, 1 - fl.t / 1.1) * 0.85;
                    ctx.fillStyle = '#e8e8ee';
                    ctx.font = sans(600, W * 0.042, true);
                    ctx.textAlign = 'center';
                    ctx.fillText('Perfect +1', fl.x + ox, fl.y + oy - fl.t * 26);
                    ctx.globalAlpha = 1;
                }

                // HUD
                ctx.textAlign = 'center';
                ctx.textBaseline = 'alphabetic';
                ctx.fillStyle = 'rgba(255,255,255,0.88)';
                ctx.font = sans(200, W * 0.13);
                ctx.fillText(String(score), W / 2, W * 0.15);

                if (state === 'over') {
                    const k = Math.min(1, overT / 0.25);
                    drawPix('TAP TO PLAY AGAIN', W / 2, H * 0.45, W * 0.0078, '#ff1a10', k);
                    drawPix('GAME OVER', W / 2, H * 0.86, W * 0.0152, '#ff1a10', k);
                    // small menu button
                    const bw = W * 0.2;
                    const bh = W * 0.075;
                    const bx = W - bw - W * 0.04;
                    const by = W * 0.04;
                    ctx.globalAlpha = k;
                    ctx.fillStyle = 'rgba(0,0,0,0.35)';
                    ctx.fillRect(bx, by, bw, bh);
                    drawPix('MENU', bx + bw / 2, by + bh / 2, W * 0.0065, '#ff1a10', k);
                    ctx.globalAlpha = 1;
                    regions.push({ r: [bx, by, bw, bh], fn: () => (state = 'menu') });
                }
            }

            // high score (top-left), as in the original
            const b = best[bestKey()] || 0;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'alphabetic';
            ctx.fillStyle = 'rgba(255,255,255,0.75)';
            ctx.font = sans(300, W * 0.036);
            ctx.fillText('High Score', W * 0.04, W * 0.065);
            ctx.font = sans(300, W * 0.055);
            ctx.fillText(String(b), W * 0.055, W * 0.125);
            if (newBest && state !== 'menu') {
                ctx.font = sans(300, W * 0.036);
                ctx.fillText('New', W * 0.055, W * 0.165);
            }
        };
        raf = requestAnimationFrame(step);

        return () => {
            cancelAnimationFrame(raf);
            ro.disconnect();
            io.disconnect();
            cv.removeEventListener('pointerdown', onDown);
            cv.removeEventListener('pointermove', onMove);
            cv.removeEventListener('pointerup', onUp);
            cv.removeEventListener('pointercancel', onUp);
            cv.removeEventListener('keydown', onKey);
        };
    }, []);

    const total = (m: Mode) => Math.max(0, ...(['easy', 'normal', 'hard'] as Diff[]).map((d) => bests[`${m}-${d}`] || 0));

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <div ref={wrap} style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
                <canvas
                    ref={canvas}
                    tabIndex={0}
                    aria-label="Dot Hit remake. Pick TAP or SWIPE and a difficulty, then press play. Tap, click or press Space when the swinging red dot overlaps the white dot. In SWIPE mode, swipe or press the arrow key the white dot points to."
                    style={{ display: 'block', borderRadius: 14, background: '#25241e', touchAction: 'pan-y', userSelect: 'none', WebkitUserSelect: 'none', outline: 'none', cursor: 'pointer', maxWidth: '100%' }}
                />
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px 18px', fontSize: 13, color: '#5d5a52', fontFamily: 'ui-monospace, "Fira Mono", monospace' }}>
                <span>
                    mode: <b style={{ color: '#c4231a' }}>{mode.toUpperCase()}</b> · {diff}
                </span>
                <span>
                    your best: tap <b>{total('tap')}</b>, swipe <b>{total('swipe')}</b>
                </span>
            </div>
        </div>
    );
}
