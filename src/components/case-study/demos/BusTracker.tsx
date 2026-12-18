import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

// Bustime, as a toy: two buses drive a campus-style loop. Like the real driver app, each bus
// "publishes" its position every 3 s (PubNub in the original); the rider side only moves the
// marker when a message arrives, sliding it over 500 ms. Pick a stop and the card counts down
// an ETA for the nearest bus. The real app asked Google Directions for drive time from the
// bus's latest position; here it is remaining route length / an average speed. Time runs 15x.

type Pt = { x: number; y: number };

const W = 760;
const H = 470;
const SPEEDUP = 15; // sim seconds per real second
const LOOP_KM = 6; // pretend length of the loop
const AVG_KMH = 24; // the "drive time" estimate
const PUBLISH_MS = 3000; // driver app sent its GPS every 3 s
const TWEEN_MS = 500; // rider app slid the marker over 500 ms

const PURPLE = '#6a3be0';
const PINK = '#e0469b';
const GREEN = '#2fbf71';

const CTRL: Pt[] = [
    { x: 110, y: 95 }, { x: 320, y: 70 }, { x: 520, y: 105 }, { x: 675, y: 90 }, { x: 705, y: 235 },
    { x: 650, y: 385 }, { x: 470, y: 410 }, { x: 335, y: 340 }, { x: 205, y: 405 }, { x: 80, y: 340 }, { x: 65, y: 205 },
];

function buildLoop(): { pts: Pt[]; cum: number[]; len: number } {
    const pts: Pt[] = [];
    const n = CTRL.length;
    const per = 60;
    for (let i = 0; i < n; i++) {
        const p0 = CTRL[(i - 1 + n) % n], p1 = CTRL[i], p2 = CTRL[(i + 1) % n], p3 = CTRL[(i + 2) % n];
        for (let k = 0; k < per; k++) {
            const t = k / per, t2 = t * t, t3 = t2 * t;
            const f = (a: number, b: number, c: number, d: number) =>
                0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
            pts.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) });
        }
    }
    const cum = [0];
    for (let i = 1; i <= pts.length; i++) {
        const a = pts[i - 1], b = pts[i % pts.length];
        cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
    }
    return { pts, cum, len: cum[cum.length - 1] };
}

const STOPS = [
    { name: 'Bus Stop 1', s: 0.03 },
    { name: 'Bus Stop 2', s: 0.2 },
    { name: 'Bus Stop 3', s: 0.36 },
    { name: 'Bus Stop 4', s: 0.52 },
    { name: 'Bus Stop 5', s: 0.68 },
    { name: 'Bus Stop 6', s: 0.85 },
];

const frac = (v: number) => ((v % 1) + 1) % 1;

type Bus = { id: string; color: string; s: number; pub: number; from: number; to: number; tweenAt: number; lastPub: number; phase: number };
type Msg = { id: string; text: string; t: number };

export default function BusTracker() {
    const loop = useMemo(buildLoop, []);
    const at = (s: number): Pt => {
        const d = frac(s) * loop.len;
        let lo = 0, hi = loop.cum.length - 1;
        while (lo < hi - 1) { const m = (lo + hi) >> 1; if (loop.cum[m] <= d) lo = m; else hi = m; }
        const a = loop.pts[lo % loop.pts.length], b = loop.pts[(lo + 1) % loop.pts.length];
        const t = (d - loop.cum[lo]) / ((loop.cum[lo + 1] - loop.cum[lo]) || 1);
        return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    };
    const segment = (s0: number, s1: number): string => {
        const span = frac(s1 - s0);
        const n = Math.max(2, Math.ceil(span * 240));
        const out: string[] = [];
        for (let i = 0; i <= n; i++) { const p = at(s0 + (span * i) / n); out.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`); }
        return out.join(' ');
    };
    const loopPath = useMemo(() => loop.pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '), [loop]);

    const buses = useRef<Bus[]>([
        { id: 'bus-01', color: PURPLE, s: 0.1, pub: 0.1, from: 0.1, to: 0.1, tweenAt: 0, lastPub: -PUBLISH_MS, phase: 0 },
        { id: 'bus-02', color: PINK, s: 0.6, pub: 0.6, from: 0.6, to: 0.6, tweenAt: 0, lastPub: -PUBLISH_MS * 0.5, phase: 1.7 },
    ]);
    const [stop, setStop] = useState<number | null>(3);
    const stopRef = useRef<number | null>(null);
    stopRef.current = stop;
    const eta = useRef<{ bus: string; secs: number } | null>(null);
    const [msgs, setMsgs] = useState<Msg[]>([]);
    const [, setTick] = useState(0);
    const wrap = useRef<HTMLDivElement>(null);

    const clockRef = useRef(0); // ms of running time (paused while off-screen)
    const computeEta = () => {
        const si = stopRef.current;
        if (si == null) { eta.current = null; return; }
        let best: { bus: string; secs: number } | null = null;
        for (const b of buses.current) {
            const remain = frac(STOPS[si].s - b.pub);
            const secs = (remain * LOOP_KM) / AVG_KMH * 3600;
            if (!best || secs < best.secs) best = { bus: b.id, secs };
        }
        eta.current = best;
    };

    useEffect(() => {
        let raf = 0;
        let visible = false;
        let last = performance.now();
        const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = performance.now(); });
        if (wrap.current) io.observe(wrap.current);
        const step = (now: number) => {
            raf = requestAnimationFrame(step);
            const dt = Math.min(64, now - last);
            last = now;
            if (!visible || document.hidden) return;
            clockRef.current += dt;
            const clock = clockRef.current;
            for (const b of buses.current) {
                // True position: average one loop per (LOOP_KM / AVG_KMH) h, with "traffic" waves.
                const base = (AVG_KMH / LOOP_KM / 3600) * SPEEDUP; // loops per real second
                const wobble = 1 + 0.45 * Math.sin(frac(b.s) * Math.PI * 4 + b.phase);
                b.s = frac(b.s + base * wobble * (dt / 1000));
                if (clock - b.lastPub >= PUBLISH_MS) {
                    b.lastPub = clock;
                    const shown = b.from + frac(b.to - b.from) * Math.min(1, (clock - b.tweenAt) / TWEEN_MS);
                    b.from = frac(shown);
                    b.to = b.s;
                    b.pub = b.s;
                    b.tweenAt = clock;
                    const p = at(b.s);
                    const lat = (4.3895 - (p.y / H) * 0.012).toFixed(5);
                    const lng = (100.9705 + (p.x / W) * 0.018).toFixed(5);
                    setMsgs((m) => [{ id: b.id, text: `{"lat":${lat},"long":${lng}}`, t: clock }, ...m].slice(0, 4));
                    computeEta();
                }
            }
            if (eta.current) eta.current.secs = Math.max(0, eta.current.secs - (dt / 1000) * SPEEDUP);
            setTick((t) => (t + 1) % 1e6);
        };
        raf = requestAnimationFrame(step);
        return () => { cancelAnimationFrame(raf); io.disconnect(); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Re-pick the bus when the stop changes.
    useEffect(() => { computeEta(); }, [stop]);

    const shownS = (b: Bus) => b.from + frac(b.to - b.from) * Math.min(1, (clockRef.current - b.tweenAt) / TWEEN_MS);

    const e = eta.current;
    const chosen = e ? buses.current.find((b) => b.id === e.bus) : null;
    const mins = e ? Math.floor(e.secs / 60) : 0;
    const secs = e ? Math.floor(e.secs % 60) : 0;
    const arriving = e != null && e.secs < 25;

    const chip = (active: boolean): CSSProperties => ({
        border: `1.5px solid ${active ? PURPLE : '#d6d0e8'}`,
        background: active ? PURPLE : '#fff',
        color: active ? '#fff' : '#3a3550',
        borderRadius: 999,
        padding: '6px 12px',
        font: 'inherit',
        fontSize: 13,
        fontWeight: 700,
        cursor: 'pointer',
    });

    const busPositions = buses.current.map((b) => ({ b, s: shownS(b) }));
    const chosenShown = chosen ? busPositions.find((x) => x.b.id === chosen.id)!.s : 0;

    return (
        <div ref={wrap} style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontFamily: 'Manrope, system-ui, sans-serif', color: '#2b2840' }}>
            <div style={{ flex: '1 1 420px', minWidth: 0 }}>
                <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', borderRadius: 14, background: '#eef0f3', touchAction: 'manipulation' }} role="img" aria-label="Campus loop map with two buses">
                    {/* a pretend campus: blocks, a lake, some paths */}
                    {[[215, 150, 95, 62], [340, 145, 125, 52], [505, 165, 92, 82], [375, 225, 74, 60], [230, 240, 82, 48], [620, 140, 40, 60], [580, 425, 110, 34], [20, 420, 120, 40], [395, 18, 140, 32]].map(([x, y, w, h], i) => (
                        <rect key={i} x={x} y={y} width={w} height={h} rx={6} fill="#dfe2e8" />
                    ))}
                    <ellipse cx={560} cy={300} rx={52} ry={30} fill="#cfe3f2" />
                    <path d="M 110 95 L 215 180 M 465 170 L 520 105 M 335 340 L 340 285" stroke="#fff" strokeWidth={7} fill="none" strokeLinecap="round" />
                    {/* the road */}
                    <polygon points={loopPath} fill="none" stroke="#fff" strokeWidth={18} strokeLinejoin="round" />
                    <polygon points={loopPath} fill="none" stroke="#c9ccd6" strokeWidth={1.5} strokeDasharray="6 8" />
                    {/* route from the chosen bus to the stop, green like the app */}
                    {chosen && stop != null && (
                        <polyline points={segment(chosenShown, STOPS[stop].s)} fill="none" stroke={GREEN} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
                    )}
                    {STOPS.map((st, i) => {
                        const p = at(st.s);
                        const active = stop === i;
                        // Labels sit outside the loop, but never past the map edge.
                        const right = p.x > W / 2 && p.x < W - 90;
                        const lx = right ? p.x + 16 : p.x - 16;
                        const anchor = right ? 'start' : 'end';
                        return (
                            <g key={st.name} onClick={() => setStop(i)} style={{ cursor: 'pointer' }}>
                                <circle cx={p.x} cy={p.y} r={24} fill="transparent" />
                                <path d={`M ${p.x} ${p.y + 2} c -9 -11 -12 -15 -12 -21 a 12 12 0 0 1 24 0 c 0 6 -3 10 -12 21 z`} fill={active ? PINK : PURPLE} stroke="#fff" strokeWidth={2} />
                                <circle cx={p.x} cy={p.y - 19} r={4.5} fill="#fff" />
                                <text x={lx} y={p.y - 10} fontSize={15} fontWeight={700} textAnchor={anchor} fill={active ? PINK : '#4a4560'} style={{ paintOrder: 'stroke', stroke: '#eef0f3', strokeWidth: 4 }}>
                                    {st.name.replace('Bus ', '')}
                                </text>
                            </g>
                        );
                    })}
                    {busPositions.map(({ b, s }) => {
                        const p = at(s);
                        const dim = chosen && chosen.id !== b.id;
                        return (
                            <g key={b.id} transform={`translate(${p.x} ${p.y})`} opacity={dim ? 0.55 : 1}>
                                <rect x={-17} y={-13} width={34} height={26} rx={7} fill={b.color} stroke="#fff" strokeWidth={2.5} />
                                <rect x={-12} y={-8} width={24} height={8} rx={2} fill="#fff" opacity={0.9} />
                                <text y={10} fontSize={9} fontWeight={800} textAnchor="middle" fill="#fff">{b.id.slice(-2)}</text>
                            </g>
                        );
                    })}
                </svg>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                    {STOPS.map((st, i) => (
                        <button key={st.name} type="button" style={chip(stop === i)} onClick={() => setStop(i)}>{st.name.replace('Bus ', '')}</button>
                    ))}
                </div>
            </div>

            <div style={{ flex: '1 1 240px', maxWidth: 360, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ borderRadius: 16, overflow: 'hidden', boxShadow: '0 6px 20px rgba(60,40,120,.15)', background: '#fff' }}>
                    <div style={{ background: `linear-gradient(135deg, #e05bd8, ${PURPLE} 55%, #3f6fe8)`, color: '#fff', padding: '14px 16px' }}>
                        <div style={{ fontWeight: 800, fontSize: 22, letterSpacing: -0.5 }}>bustime</div>
                        <div style={{ fontSize: 13, opacity: 0.9 }}>{stop == null ? 'Tap a bus stop on the map' : `Tracking for ${STOPS[stop].name}`}</div>
                    </div>
                    {[
                        ['🕒', 'Time Arrival', e == null ? '–' : arriving ? 'Arriving now' : `${mins} min ${String(secs).padStart(2, '0')} s`],
                        ['📍', 'Next Stop', stop == null ? '–' : STOPS[stop].name],
                        ['🚌', 'Bus ID', e ? e.bus : '–'],
                    ].map(([icon, label, value], i) => (
                        <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderTop: i ? '1px solid #eee' : 'none', fontSize: 14 }}>
                            <span aria-hidden="true">{icon}</span>
                            <span style={{ color: '#5d5870' }}>{label}</span>
                            <span style={{ marginLeft: 'auto', fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: i === 0 && e ? (arriving ? GREEN : PURPLE) : '#2b2840' }}>{value}</span>
                        </div>
                    ))}
                </div>
                <div style={{ background: '#1f1b2e', color: '#d9d4f0', borderRadius: 12, padding: '10px 12px', fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 11.5, lineHeight: 1.55, minHeight: 112 }}>
                    <div style={{ color: '#9c94c4', marginBottom: 4 }}>driver apps → PubNub, every 3 s</div>
                    {msgs.length === 0 && <div style={{ opacity: 0.6 }}>waiting for GPS…</div>}
                    {msgs.map((m, i) => (
                        <div key={`${m.id}-${m.t}`} style={{ opacity: 1 - i * 0.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            <span style={{ color: m.id === 'bus-01' ? '#b9a2ff' : '#ff9fcf' }}>{m.id}</span> {m.text}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
