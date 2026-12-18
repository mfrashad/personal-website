import { useEffect, useRef, useState } from 'react';

// Top-down view of a four-legged robot walking with the crawl gait from our 2019 Robocon code
// (step_forward() in Quadruped_Robot_Robocon.ino, adapted from the SunFounder crawling-robot sketch).
// Foot positions and step order follow the code: hips 210 mm apart, feet 130 mm out, 80 mm per body shift,
// one leg in the air at a time. "Trot" is an illustrative comparison and was not in our code.

type Key = { y: [number, number, number, number]; up: [number, number, number, number]; travel: number; label?: string };

// Leg order follows the code: 0 front-right, 1 back-right, 2 front-left, 3 back-left.
// y is each leg's own coordinate: forward for front legs, backward for back legs (mm).
const CRAWL: Key[] = [
    { y: [80, 80, 0, 0], up: [0, 0, 0, 0], travel: 0 },
    { y: [80, 80, 0, 0], up: [0, 0, 1, 0], travel: 0 },
    { y: [80, 80, 160, 0], up: [0, 0, 1, 0], travel: 0 },
    { y: [80, 80, 160, 0], up: [0, 0, 0, 0], travel: 0 },
    { y: [0, 160, 80, 80], up: [0, 0, 0, 0], travel: 80 },
    { y: [0, 160, 80, 80], up: [0, 1, 0, 0], travel: 80 },
    { y: [0, 0, 80, 80], up: [0, 1, 0, 0], travel: 80 },
    { y: [0, 0, 80, 80], up: [0, 0, 0, 0], travel: 80 },
    { y: [0, 0, 80, 80], up: [1, 0, 0, 0], travel: 80 },
    { y: [160, 0, 80, 80], up: [1, 0, 0, 0], travel: 80 },
    { y: [160, 0, 80, 80], up: [0, 0, 0, 0], travel: 80 },
    { y: [80, 80, 0, 160], up: [0, 0, 0, 0], travel: 160 },
    { y: [80, 80, 0, 160], up: [0, 0, 0, 1], travel: 160 },
    { y: [80, 80, 0, 0], up: [0, 0, 0, 1], travel: 160 },
    { y: [80, 80, 0, 0], up: [0, 0, 0, 0], travel: 160 },
];
const CRAWL_MOVES = [
    'Lift the front-left leg',
    'Swing it forward 160 mm',
    'Put it down',
    'Shift the body forward 80 mm',
    'Lift the back-right leg',
    'Swing it forward',
    'Put it down',
    'Lift the front-right leg',
    'Swing it forward 160 mm',
    'Put it down',
    'Shift the body forward 80 mm',
    'Lift the back-left leg',
    'Swing it forward',
    'Put it down',
];

const TROT: Key[] = [
    { y: [160, 160, 0, 0], up: [0, 0, 0, 0], travel: 0 },
    { y: [160, 160, 0, 0], up: [0, 1, 1, 0], travel: 0 },
    { y: [0, 0, 160, 160], up: [0, 1, 1, 0], travel: 160 },
    { y: [0, 0, 160, 160], up: [0, 0, 0, 0], travel: 160 },
    { y: [0, 0, 160, 160], up: [1, 0, 0, 1], travel: 160 },
    { y: [160, 160, 0, 0], up: [1, 0, 0, 1], travel: 320 },
    { y: [160, 160, 0, 0], up: [0, 0, 0, 0], travel: 320 },
];
const TROT_MOVES = [
    'Lift front-left + back-right together',
    'Swing them while the body moves',
    'Put them down',
    'Lift front-right + back-left together',
    'Swing them while the body moves',
    'Put them down',
];

const HALF = 105; // half of the 210 mm between hips (length_side)
const OUT = 130; // x_default: how far each foot sits out from its hip
const MS_PER_MOVE = 280; // wait_all_reach() waits 4 x 70 ms after every move in the final code
const LEG_NAMES = ['front-right', 'back-right', 'front-left', 'back-left'];
const SIDE = [1, 1, -1, -1];
const FRONT = [1, -1, 1, -1];

const PURPLE = '#6d3fb3';
const PURPLE_D = '#4a2582';
const INK = '#2b2333';
const ACCENT = '#9b1d2e';

function footAt(leg: number, y: number) {
    return { x: SIDE[leg] * (HALF + OUT), y: FRONT[leg] * (HALF + y) };
}

function hull(pts: { x: number; y: number }[]) {
    const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
    const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
    return [...pts].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
}

export default function QuadrupedGait() {
    const [mode, setMode] = useState<'crawl' | 'trot'>('crawl');
    const [speed, setSpeed] = useState(1);
    const [playing, setPlaying] = useState(true);
    const [t, setT] = useState(0); // position in moves, 0..N
    const [walked, setWalked] = useState(0);
    const wrap = useRef<HTMLDivElement>(null);
    const params = useRef({ speed, playing, mode });
    params.current = { speed, playing, mode };

    const keys = mode === 'crawl' ? CRAWL : TROT;
    const moves = mode === 'crawl' ? CRAWL_MOVES : TROT_MOVES;
    const N = keys.length - 1;

    const tRef = useRef(0);
    const walkedRef = useRef(0);

    useEffect(() => {
        tRef.current = 0;
        walkedRef.current = 0;
        setT(0);
        setWalked(0);
    }, [mode]);

    useEffect(() => {
        let raf = 0;
        let last = -1;
        let visible = true;
        const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
        if (wrap.current) io.observe(wrap.current);
        const tick = (now: number) => {
            raf = requestAnimationFrame(tick);
            // RAF timestamps can be a little older than the previous frame's, so never step backwards.
            const dt = last < 0 ? 0 : Math.max(0, Math.min(100, now - last));
            last = now;
            if (!visible || !params.current.playing) return;
            const ks = params.current.mode === 'crawl' ? CRAWL : TROT;
            const n = ks.length - 1;
            let next = tRef.current + (dt * params.current.speed) / MS_PER_MOVE;
            if (!Number.isFinite(next) || next < 0) next = 0;
            if (next >= n) {
                next = next % n;
                walkedRef.current += ks[n].travel;
                setWalked(walkedRef.current);
            }
            tRef.current = next;
            setT(next);
        };
        raf = requestAnimationFrame(tick);
        return () => {
            cancelAnimationFrame(raf);
            io.disconnect();
        };
    }, []);

    // Interpolate the current pose.
    const tc = Math.max(0, Math.min(N - 1e-6, Number.isFinite(t) ? t : 0));
    const i = Math.min(N - 1, Math.floor(tc));
    const f = Math.min(1, tc - i);
    const a = keys[i];
    const b = keys[i + 1];
    const ease = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
    const ys = a.y.map((v, k) => v + (b.y[k] - v) * ease);
    const lift = a.up.map((v, k) => v + (b.up[k] - v) * ease);
    const travel = a.travel + (b.travel - a.travel) * ease;
    const inAir = a.up.map((v, k) => v || b.up[k]);
    const down = inAir.filter((v) => !v).length;
    const totalCm = Math.round((walked + travel) / 10);

    // Top view: robot centre at (200, 205), 0.6 px per mm, forward is up.
    const S = 0.6;
    const CX = 200;
    const CY = 205;
    const sx = (x: number) => CX + x * S;
    const sy = (y: number) => CY - y * S;

    const feet = ys.map((y, k) => footAt(k, y));
    const planted = feet.filter((_, k) => !inAir[k]);
    const poly = planted.length >= 3 ? hull(planted) : planted;

    const floorLines: number[] = [];
    for (let k = -6; k <= 6; k++) floorLines.push(k * 80 - (travel % 80) + (walked % 80));

    // Gait diagram geometry.
    const GX = 92;
    const GW = 290;
    const rowOrder = mode === 'crawl' ? [2, 1, 0, 3] : [2, 1, 0, 3];
    const mx = (m: number) => GX + (m / N) * GW;

    return (
        <div ref={wrap} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'stretch' }}>
                <svg viewBox="0 0 440 410" style={{ flex: '1 1 300px', maxWidth: 460, width: '100%', background: '#f1ede2', borderRadius: 12, display: 'block' }} role="img" aria-label="Top view of the four-legged robot walking">
                    {floorLines.map((y, k) => (
                        <line key={k} x1={0} x2={440} y1={sy(y)} y2={sy(y)} stroke="#d8d1bd" strokeWidth={1.5} />
                    ))}
                    {poly.length >= 3 && (
                        <polygon points={poly.map((p) => `${sx(p.x)},${sy(p.y)}`).join(' ')} fill="rgba(46,140,87,.16)" stroke="#2e8c57" strokeWidth={2} strokeDasharray="6 5" />
                    )}
                    {poly.length === 2 && (
                        <line x1={sx(poly[0].x)} y1={sy(poly[0].y)} x2={sx(poly[1].x)} y2={sy(poly[1].y)} stroke="#c0392b" strokeWidth={3} strokeDasharray="6 5" />
                    )}
                    {/* legs */}
                    {feet.map((p, k) => {
                        const hx = SIDE[k] * HALF;
                        const hy = FRONT[k] * HALF;
                        const kx = hx + (p.x - hx) * 0.72;
                        const ky = hy + (p.y - hy) * 0.72;
                        const l = lift[k];
                        return (
                            <g key={k}>
                                {l > 0.02 && <circle cx={sx(p.x)} cy={sy(p.y)} r={7} fill="none" stroke="#9a917a" strokeWidth={1.5} strokeDasharray="3 3" />}
                                <line x1={sx(hx)} y1={sy(hy)} x2={sx(kx)} y2={sy(ky)} stroke={PURPLE} strokeWidth={13} strokeLinecap="round" />
                                <line x1={sx(kx)} y1={sy(ky)} x2={sx(p.x) - l * 6 * SIDE[k]} y2={sy(p.y) - l * 10} stroke="#e9e6f2" strokeWidth={5} strokeLinecap="round" />
                                <circle cx={sx(kx)} cy={sy(ky)} r={6} fill="#fff" stroke={PURPLE_D} strokeWidth={2} />
                                <circle
                                    cx={sx(p.x) - l * 6 * SIDE[k]}
                                    cy={sy(p.y) - l * 10}
                                    r={6 + l * 4}
                                    fill={inAir[k] ? '#fff' : INK}
                                    stroke={inAir[k] ? ACCENT : INK}
                                    strokeWidth={inAir[k] ? 3 : 1}
                                />
                            </g>
                        );
                    })}
                    {/* body */}
                    <rect x={sx(-HALF) - 6} y={sy(HALF) - 6} width={HALF * 2 * S + 12} height={HALF * 2 * S + 12} rx={10} fill={PURPLE} stroke={PURPLE_D} strokeWidth={3} />
                    {[-1, 0, 1].map((g) => (
                        <g key={g}>
                            <line x1={sx(-HALF)} x2={sx(HALF)} y1={sy(g * 35)} y2={sy(g * 35)} stroke={PURPLE_D} strokeWidth={2} />
                            <line y1={sy(-HALF)} y2={sy(HALF)} x1={sx(g * 35)} x2={sx(g * 35)} stroke={PURPLE_D} strokeWidth={2} />
                        </g>
                    ))}
                    <rect x={sx(-34)} y={sy(48)} width={68 * S} height={70 * S} rx={3} fill="#1f6fb2" stroke="#0e3d66" strokeWidth={1.5} />
                    <circle cx={CX} cy={CY} r={6} fill={down >= 3 ? '#2e8c57' : '#c0392b'} stroke="#fff" strokeWidth={2} />
                    {/* forward arrow */}
                    <g transform="translate(404 160)">
                        <line x1={0} y1={28} x2={0} y2={0} stroke={INK} strokeWidth={2.5} />
                        <path d="M -7 8 L 0 -2 L 7 8" fill="none" stroke={INK} strokeWidth={2.5} />
                        <text x={0} y={46} textAnchor="middle" fontSize={13} fill={INK} fontFamily="Manrope, sans-serif" fontWeight={700}>
                            forward
                        </text>
                    </g>
                    <text x={14} y={398} fontSize={13} fill="#6a675e" fontFamily="Manrope, sans-serif">
                        walked {totalCm} cm
                    </text>
                </svg>

                <div style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
                    <div style={{ background: '#fff', borderRadius: 12, padding: '12px 14px', border: '1.5px solid rgba(0,0,0,.08)' }}>
                        <div style={{ fontSize: 12, color: '#6a675e', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em' }}>
                            Move {i + 1} of {N}
                        </div>
                        <div style={{ fontSize: 17, fontWeight: 800, color: INK, marginTop: 2 }}>{moves[i]}</div>
                        <div style={{ fontSize: 14, marginTop: 6, color: down >= 3 ? '#2e8c57' : '#c0392b', fontWeight: 700 }}>
                            {down} feet on the ground{down >= 3 ? ', centre inside the green triangle' : down === 2 ? ': balanced on a line' : ''}
                        </div>
                    </div>
                    <svg viewBox="0 0 400 168" style={{ width: '100%', display: 'block', background: '#faf7ea', borderRadius: 12 }} role="img" aria-label="Gait diagram: when each leg is in the air">
                        <text x={12} y={20} fontSize={12} fill="#6a675e" fontFamily="Manrope, sans-serif" fontWeight={700}>
                            legs in the air, one full cycle
                        </text>
                        {mode === 'crawl' &&
                            [3, 10].map((m) => (
                                <rect key={m} x={mx(m)} y={30} width={mx(m + 1) - mx(m)} height={122} fill="rgba(109,63,179,.12)" />
                            ))}
                        {rowOrder.map((leg, r) => {
                            const y = 36 + r * 29;
                            const bars: [number, number][] = [];
                            let start = -1;
                            for (let m = 0; m < N; m++) {
                                const air = keys[m].up[leg] || keys[m + 1].up[leg];
                                if (air && start < 0) start = m;
                                if (!air && start >= 0) {
                                    bars.push([start, m]);
                                    start = -1;
                                }
                            }
                            if (start >= 0) bars.push([start, N]);
                            return (
                                <g key={leg}>
                                    <text x={12} y={y + 15} fontSize={12} fill={INK} fontFamily="Manrope, sans-serif" fontWeight={700}>
                                        {LEG_NAMES[leg]}
                                    </text>
                                    <rect x={GX} y={y + 3} width={GW} height={16} rx={4} fill="#ece6d2" />
                                    {bars.map(([s, e]) => (
                                        <rect key={s} x={mx(s)} y={y + 3} width={mx(e) - mx(s)} height={16} rx={4} fill={ACCENT} />
                                    ))}
                                </g>
                            );
                        })}
                        <line x1={mx(tc)} x2={mx(tc)} y1={30} y2={154} stroke={INK} strokeWidth={2} />
                        {mode === 'crawl' && (
                            <text x={mx(3.5)} y={164} fontSize={10.5} textAnchor="middle" fill={PURPLE_D} fontFamily="Manrope, sans-serif" fontWeight={700}>
                                body shifts
                            </text>
                        )}
                    </svg>
                </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: '1 1 220px', fontSize: 14, fontWeight: 700 }}>
                    <span>
                        Speed <span style={{ fontFamily: 'ui-monospace, monospace', color: ACCENT }}>{speed.toFixed(2)}x</span>
                    </span>
                    <input type="range" min={0.25} max={3} step={0.05} value={speed} onChange={(e) => setSpeed(+e.target.value)} aria-label="Speed" />
                    <span style={{ fontWeight: 400, fontSize: 12, color: '#6a675e' }}>1x = 280 ms per move, the fixed wait in our final code</span>
                </label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" onClick={() => setPlaying((p) => !p)} style={btn}>
                        {playing ? 'Pause' : 'Play'}
                    </button>
                    <button type="button" onClick={() => setMode('crawl')} style={{ ...btn, ...(mode === 'crawl' ? on : {}) }} aria-pressed={mode === 'crawl'}>
                        Crawl (our code)
                    </button>
                    <button type="button" onClick={() => setMode('trot')} style={{ ...btn, ...(mode === 'trot' ? on : {}) }} aria-pressed={mode === 'trot'}>
                        Trot (for comparison)
                    </button>
                </div>
            </div>
        </div>
    );
}

const btn: React.CSSProperties = {
    padding: '8px 14px',
    borderRadius: 999,
    border: '1.5px solid rgba(0,0,0,.15)',
    background: '#fff',
    fontWeight: 700,
    cursor: 'pointer',
    fontFamily: 'inherit',
    fontSize: 14,
};
const on: React.CSSProperties = { background: '#2b2333', color: '#fff', border: '1.5px solid #2b2333' };
