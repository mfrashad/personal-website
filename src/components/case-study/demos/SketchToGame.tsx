import { useCallback, useEffect, useRef, useState } from 'react';

// PhotoSketch in the browser: draw a level with coloured pens, then "scan" it. Like the original's
// OpenCV step, every grid cell is classified by its dominant colour, and the grid becomes a game.

const COLS = 32;
const ROWS = 18;
const CELL = 20;
const W = COLS * CELL;
const H = ROWS * CELL;

type Tile = 0 | 1 | 2 | 3 | 4 | 5; // empty, ground, enemy, goal, start, coin
export interface Pen { key: Tile; name: string; color: string }

// Same colour code as the original app: blue ground, red enemy, green goal, black start, yellow coin.
const DEFAULT_PENS: Pen[] = [
    { key: 1, name: 'Ground', color: '#1c6ed6' },
    { key: 2, name: 'Enemy', color: '#e03131' },
    { key: 3, name: 'Goal', color: '#2f9e44' },
    { key: 5, name: 'Coin', color: '#f2b705' },
    { key: 4, name: 'Start', color: '#1e1e1e' },
];

function hexToRgb(h: string) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export default function SketchToGame({ pens = DEFAULT_PENS }: { pens?: Pen[] }) {
    const paper = useRef<HTMLCanvasElement>(null);
    const game = useRef<HTMLCanvasElement>(null);
    const [pen, setPen] = useState<Pen>(pens[0]);
    const [mode, setMode] = useState<'draw' | 'scan' | 'play'>('draw');
    const [msg, setMsg] = useState('Draw a level, then press Scan & play.');
    const grid = useRef<Tile[][]>([]);
    const keys = useRef<Record<string, boolean>>({});
    const drawing = useRef(false);
    const last = useRef<[number, number] | null>(null);

    const strokeLine = (ctx: CanvasRenderingContext2D, a: [number, number], b: [number, number], color: string, w: number) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
    };

    const drawExample = useCallback(() => {
        const ctx = paper.current!.getContext('2d')!;
        ctx.fillStyle = '#fffef6';
        ctx.fillRect(0, 0, W, H);
        const byKey = (k: number) => (pens.find((p) => p.key === k) ?? pens[0]).color;
        const P = [{ color: byKey(1) }, { color: byKey(2) }, { color: byKey(3) }, { color: byKey(4) }, { color: byKey(5) }];
        const jitter = (n: number) => n + (Math.random() - 0.5) * 3;
        const line = (x1: number, y1: number, x2: number, y2: number, c: string, w = 14) => strokeLine(ctx, [jitter(x1), jitter(y1)], [jitter(x2), jitter(y2)], c, w);
        line(10, 340, 250, 340, P[0].color);
        line(330, 340, 630, 340, P[0].color);
        line(150, 260, 290, 260, P[0].color);
        line(350, 200, 470, 200, P[0].color);
        line(520, 140, 620, 140, P[0].color);
        line(265, 345, 315, 345, P[1].color, 12);
        line(395, 330, 440, 330, P[1].color, 12);
        line(585, 100, 600, 100, P[2].color, 26);
        line(590, 85, 590, 120, P[2].color, 10);
        line(40, 300, 42, 316, P[3].color, 18);
        line(215, 225, 217, 228, P[4].color, 14);
        line(405, 165, 407, 168, P[4].color, 14);
    }, [pens]);

    useEffect(() => {
        const c = paper.current!;
        c.width = W;
        c.height = H;
        drawExample();
    }, [drawExample]);

    const pos = (e: React.PointerEvent): [number, number] => {
        const r = paper.current!.getBoundingClientRect();
        return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
    };

    const scan = () => {
        const ctx = paper.current!.getContext('2d')!;
        const data = ctx.getImageData(0, 0, W, H).data;
        const refs = pens.map((p) => ({ key: p.key, rgb: hexToRgb(p.color) }));
        const g: Tile[][] = [];
        for (let r = 0; r < ROWS; r++) {
            g.push([]);
            for (let c = 0; c < COLS; c++) {
                const counts: Record<number, number> = {};
                for (let y = 0; y < CELL; y += 2)
                    for (let x = 0; x < CELL; x += 2) {
                        const i = ((r * CELL + y) * W + (c * CELL + x)) * 4;
                        const px = [data[i], data[i + 1], data[i + 2]];
                        let best = 0;
                        let bd = 120; // colour distance threshold: paper stays empty
                        for (const ref of refs) {
                            const d = Math.hypot(px[0] - ref.rgb[0], px[1] - ref.rgb[1], px[2] - ref.rgb[2]);
                            if (d < bd) { bd = d; best = ref.key; }
                        }
                        if (best) counts[best] = (counts[best] || 0) + 1;
                    }
                let tile: Tile = 0;
                let most = 6; // need some ink to count
                for (const k in counts) if (counts[k] > most) { most = counts[k]; tile = +k as Tile; }
                g[r].push(tile);
            }
        }
        grid.current = g;
    };

    // Game loop
    useEffect(() => {
        if (mode !== 'play' && mode !== 'scan') return;
        const cv = game.current!;
        cv.width = W;
        cv.height = H;
        const ctx = cv.getContext('2d')!;
        const g = grid.current;
        let start = { x: 30, y: 20 };
        outer: for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (g[r][c] === 4) { start = { x: c * CELL, y: r * CELL - 4 }; break outer; }
        const p = { x: start.x, y: start.y, vx: 0, vy: 0, w: 14, h: 18, ground: false };
        let raf = 0;
        let scanY = 0;
        let won = false;
        let coins = 0;
        const solid = (x: number, y: number) => {
            const c = Math.floor(x / CELL);
            const r = Math.floor(y / CELL);
            if (c < 0 || c >= COLS) return true;
            if (r < 0) return false;
            if (r >= ROWS) return false;
            return g[r][c] === 1;
        };
        const tileAt = (x: number, y: number) => {
            const c = Math.floor(x / CELL);
            const r = Math.floor(y / CELL);
            if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return 0;
            return g[r][c];
        };
        const respawn = () => Object.assign(p, { x: start.x, y: start.y, vx: 0, vy: 0 });
        const render = () => {
            ctx.fillStyle = '#eef6ff';
            ctx.fillRect(0, 0, W, H);
            for (let r = 0; r < ROWS; r++)
                for (let c = 0; c < COLS; c++) {
                    const t = g[r][c];
                    if (mode === 'scan' && r * CELL > scanY) continue;
                    if (t === 1) {
                        ctx.fillStyle = '#7c5a3c';
                        ctx.fillRect(c * CELL, r * CELL, CELL, CELL);
                        if (r === 0 || g[r - 1][c] !== 1) {
                            ctx.fillStyle = '#5cb85c';
                            ctx.fillRect(c * CELL, r * CELL, CELL, 5);
                        }
                    } else if (t === 2) {
                        ctx.fillStyle = '#e03131';
                        ctx.fillRect(c * CELL + 2, r * CELL + 4, CELL - 4, CELL - 4);
                        ctx.fillStyle = '#fff';
                        ctx.fillRect(c * CELL + 5, r * CELL + 8, 4, 4);
                        ctx.fillRect(c * CELL + 11, r * CELL + 8, 4, 4);
                    } else if (t === 5) {
                        ctx.fillStyle = '#f2b705';
                        ctx.beginPath();
                        ctx.arc(c * CELL + CELL / 2, r * CELL + CELL / 2, 6, 0, Math.PI * 2);
                        ctx.fill();
                    } else if (t === 3) {
                        ctx.fillStyle = '#2f9e44';
                        ctx.fillRect(c * CELL + 8, r * CELL, 3, CELL);
                        ctx.fillRect(c * CELL + 11, r * CELL + 2, 8, 7);
                    }
                }
            if (mode === 'scan') {
                ctx.fillStyle = 'rgba(28,126,214,.25)';
                ctx.fillRect(0, scanY - 6, W, 6);
                return;
            }
            ctx.fillStyle = '#1e1e1e';
            ctx.fillRect(p.x, p.y, p.w, p.h);
            ctx.fillStyle = '#fff';
            ctx.fillRect(p.x + (p.vx >= 0 ? 8 : 2), p.y + 4, 4, 4);
        };
        const step = () => {
            raf = requestAnimationFrame(step);
            if (mode === 'scan') {
                scanY += 9;
                render();
                if (scanY > H + 10) setMode('play');
                return;
            }
            if (!won) {
                const k = keys.current;
                const ax = (k.ArrowRight || k.d ? 1 : 0) - (k.ArrowLeft || k.a ? 1 : 0);
                p.vx = ax * 2.6;
                if ((k.ArrowUp || k.w || k[' ']) && p.ground) { p.vy = -7.6; p.ground = false; }
                p.vy = Math.min(p.vy + 0.38, 9);
                // horizontal
                p.x += p.vx;
                if (solid(p.x, p.y + 2) || solid(p.x, p.y + p.h - 2) || solid(p.x + p.w, p.y + 2) || solid(p.x + p.w, p.y + p.h - 2)) {
                    p.x -= p.vx;
                }
                // vertical
                p.y += p.vy;
                p.ground = false;
                if (p.vy > 0 && (solid(p.x + 1, p.y + p.h) || solid(p.x + p.w - 1, p.y + p.h))) {
                    p.y = Math.floor((p.y + p.h) / CELL) * CELL - p.h;
                    p.vy = 0;
                    p.ground = true;
                } else if (p.vy < 0 && (solid(p.x + 1, p.y) || solid(p.x + p.w - 1, p.y))) {
                    p.y = Math.floor(p.y / CELL + 1) * CELL;
                    p.vy = 0;
                }
                const touching = [tileAt(p.x + 2, p.y + p.h - 2), tileAt(p.x + p.w - 2, p.y + p.h - 2), tileAt(p.x + p.w / 2, p.y + 2)];
                if (touching.includes(2) || p.y > H + 40) {
                    setMsg('An enemy got you. Back to the start.');
                    respawn();
                }
                for (const [cx, cy] of [[p.x + 2, p.y + 2], [p.x + p.w - 2, p.y + 2], [p.x + 2, p.y + p.h - 2], [p.x + p.w - 2, p.y + p.h - 2]]) {
                    const c = Math.floor(cx / CELL);
                    const r = Math.floor(cy / CELL);
                    if (r >= 0 && r < ROWS && c >= 0 && c < COLS && g[r][c] === 5) {
                        g[r][c] = 0;
                        coins++;
                        setMsg(`Coins: ${coins}`);
                    }
                }
                if (touching.includes(3)) {
                    won = true;
                    setMsg('🎉 You beat your own sketch! Edit it and try again.');
                    import('canvas-confetti').then(({ default: confetti }) => {
                        const r = cv.getBoundingClientRect();
                        confetti({ particleCount: 90, spread: 70, origin: { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 3) / innerHeight } });
                    });
                }
            }
            render();
        };
        raf = requestAnimationFrame(step);
        return () => cancelAnimationFrame(raf);
    }, [mode]);

    useEffect(() => {
        const down = (e: KeyboardEvent) => {
            if (mode !== 'play') return;
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', ' '].includes(e.key)) e.preventDefault();
            keys.current[e.key] = true;
        };
        const up = (e: KeyboardEvent) => (keys.current[e.key] = false);
        window.addEventListener('keydown', down);
        window.addEventListener('keyup', up);
        return () => {
            window.removeEventListener('keydown', down);
            window.removeEventListener('keyup', up);
        };
    }, [mode]);

    const hold = (k: string) => ({
        onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); keys.current[k] = true; },
        onPointerUp: () => (keys.current[k] = false),
        onPointerLeave: () => (keys.current[k] = false),
    });

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                {mode === 'draw' ? (
                    <>
                        {pens.map((p) => (
                            <button key={p.key} type="button" onClick={() => setPen(p)} style={{ ...chip, outline: pen.key === p.key ? `3px solid ${p.color}` : 'none' }}>
                                <span style={{ width: 14, height: 14, borderRadius: 4, background: p.color, display: 'inline-block' }} /> {p.name}
                            </button>
                        ))}
                        <button type="button" style={chip} onClick={() => { const c = paper.current!.getContext('2d')!; c.fillStyle = '#fffef6'; c.fillRect(0, 0, W, H); }}>Clear</button>
                        <button type="button" style={chip} onClick={drawExample}>Example</button>
                        <button type="button" style={{ ...chip, background: '#1e1e1e', color: '#fff', marginLeft: 'auto' }} onClick={() => { scan(); setMsg('Scanning colours… then use ← → and ↑ (or the buttons).'); setMode('scan'); }}>
                            Scan &amp; play ▶
                        </button>
                    </>
                ) : (
                    <>
                        <button type="button" style={chip} onClick={() => { setMode('draw'); setMsg('Edit your level, then scan again.'); }}>✏️ Back to the sketch</button>
                        <span style={{ marginLeft: 'auto', fontSize: 14, fontWeight: 700 }}>{msg}</span>
                    </>
                )}
            </div>
            <div style={{ position: 'relative' }}>
                <canvas
                    ref={paper}
                    style={{ width: '100%', aspectRatio: `${W}/${H}`, display: mode === 'draw' ? 'block' : 'none', borderRadius: 10, touchAction: 'none', cursor: 'crosshair', boxShadow: 'inset 0 0 0 1px rgba(0,0,0,.08)' }}
                    onPointerDown={(e) => { drawing.current = true; last.current = pos(e); (e.target as HTMLElement).setPointerCapture(e.pointerId); }}
                    onPointerMove={(e) => {
                        if (!drawing.current) return;
                        const p = pos(e);
                        strokeLine(paper.current!.getContext('2d')!, last.current!, p, pen.color, pen.key === 1 ? 14 : 12);
                        last.current = p;
                    }}
                    onPointerUp={() => (drawing.current = false)}
                />
                <canvas ref={game} style={{ width: '100%', aspectRatio: `${W}/${H}`, display: mode === 'draw' ? 'none' : 'block', borderRadius: 10 }} />
            </div>
            {mode === 'draw' ? (
                <p style={{ fontSize: 14, color: '#6a675e', margin: 0 }}>{msg}</p>
            ) : (
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                    <button type="button" aria-label="Left" style={pad} {...hold('ArrowLeft')}>←</button>
                    <button type="button" aria-label="Jump" style={pad} {...hold('ArrowUp')}>↑</button>
                    <button type="button" aria-label="Right" style={pad} {...hold('ArrowRight')}>→</button>
                </div>
            )}
        </div>
    );
}

const chip: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 12px', borderRadius: 999, border: '1.5px solid rgba(0,0,0,.12)', background: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' };
const pad: React.CSSProperties = { width: 56, height: 48, borderRadius: 12, border: '1.5px solid rgba(0,0,0,.15)', background: '#fff', fontSize: 22, fontWeight: 800, cursor: 'pointer', touchAction: 'none', userSelect: 'none' };
