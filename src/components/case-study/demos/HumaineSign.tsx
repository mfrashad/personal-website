import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';

// A small copy of the signing flow on humaine-movement.com/manifesto.
// The real pad records every stroke (order + points) besides the finished image,
// so the thank-you screen can replay your signature stroke by stroke. Sign with only
// a name and it writes itself in handwriting instead. Nothing here is sent anywhere.

type Pt = [number, number];
type Card = { id: number; name: string; strokes: Pt[][]; w: number; h: number };

const C = { paper: '#f4f1ea', ink: '#2f353b', amber: '#e6a532', moss: '#2d5a27', terra: '#a35c44', rose: '#d4908b', line: 'rgba(47,53,59,.18)' };
const REAL_COUNT = 44; // signatures on the live site, 20 Dec 2026

const toPath = (s: Pt[]) => (s.length === 1 ? `M${s[0][0]} ${s[0][1]}l0.1 0` : 'M' + s.map((p) => p.join(' ')).join('L'));
const len = (s: Pt[]) => s.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]) : 0), 0) + 1;

function Replay({ card, small }: { card: Card; small?: boolean }) {
    // Each stroke draws in after the previous one, at a speed set by its length.
    let t = 0;
    const strokes = card.strokes.map((s) => {
        const L = len(s);
        const d = Math.min(0.9, Math.max(0.12, L / 520));
        const out = { s, L, delay: t, dur: d };
        t += d + 0.05;
        return out;
    });
    if (!card.strokes.length) {
        return (
            <div style={{ fontFamily: "'Kite One', cursive", fontSize: small ? 22 : 40, color: C.ink, whiteSpace: 'nowrap', overflow: 'hidden', animation: 'hmWipe 1.4s ease-out both' }}>
                {card.name || 'Anonymous'}
            </div>
        );
    }
    return (
        <svg viewBox={`0 0 ${card.w} ${card.h}`} style={{ width: '100%', height: small ? 54 : 130 }} aria-label={`Signature of ${card.name || 'Anonymous'}`}>
            {strokes.map((x, i) => (
                <path key={i} d={toPath(x.s)} fill="none" stroke={C.ink} strokeWidth={small ? 3.2 : 2.6} strokeLinecap="round" strokeLinejoin="round"
                    style={{ strokeDasharray: x.L, strokeDashoffset: x.L, animation: `hmDraw ${x.dur}s ${x.delay}s linear forwards` }} />
            ))}
        </svg>
    );
}

export default function HumaineSign() {
    const pad = useRef<SVGSVGElement>(null);
    const [strokes, setStrokes] = useState<Pt[][]>([]);
    const cur = useRef<Pt[] | null>(null);
    const [name, setName] = useState('');
    const [anon, setAnon] = useState(false);
    const [done, setDone] = useState<Card | null>(null);
    const [wall, setWall] = useState<Card[]>([]);
    const [size, setSize] = useState({ w: 480, h: 150 });
    const nextId = useRef(1);

    useEffect(() => {
        const el = pad.current;
        if (!el) return;
        const ro = new ResizeObserver(() => {
            const r = el.getBoundingClientRect();
            setSize({ w: Math.round(r.width), h: Math.round(r.height) });
        });
        ro.observe(el);
        return () => ro.disconnect();
    }, [done]);

    const at = (e: RPointerEvent): Pt => {
        const r = pad.current!.getBoundingClientRect();
        return [+(e.clientX - r.left).toFixed(1), +(e.clientY - r.top).toFixed(1)];
    };
    const down = (e: RPointerEvent) => {
        e.preventDefault();
        (e.target as Element).setPointerCapture?.(e.pointerId);
        cur.current = [at(e)];
        setStrokes((s) => [...s, cur.current!]);
    };
    const move = (e: RPointerEvent) => {
        const c = cur.current;
        if (!c) return;
        const p = at(e);
        const last = c[c.length - 1];
        if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 2) return;
        c.push(p);
        setStrokes((s) => [...s.slice(0, -1), [...c]]);
    };
    const up = () => (cur.current = null);

    const sign = () => {
        const card: Card = { id: nextId.current++, name: anon ? 'Anonymous' : name.trim(), strokes, w: size.w, h: size.h };
        setDone(card);
        setWall((w) => [card, ...w].slice(0, 6));
    };
    const again = () => {
        setDone(null);
        setStrokes([]);
        setName('');
        setAnon(false);
    };
    const canSign = name.trim().length > 0 || strokes.length > 0;

    const field: React.CSSProperties = { width: '100%', padding: '10px 12px', border: `1px solid ${C.line}`, background: '#fff', font: 'inherit', fontSize: 15, color: C.ink, boxSizing: 'border-box' };
    const btn = (on: boolean): React.CSSProperties => ({ padding: '11px 18px', border: 0, background: on ? C.amber : '#d8d2c4', color: C.ink, fontWeight: 700, fontSize: 15, cursor: on ? 'pointer' : 'not-allowed' });

    return (
        <div style={{ background: C.paper, color: C.ink, padding: 'clamp(14px, 3vw, 24px)', fontFamily: "'Manrope', system-ui, sans-serif" }}>
            <style>{`@keyframes hmDraw{to{stroke-dashoffset:0}}@keyframes hmWipe{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}@keyframes hmIn{from{opacity:0;transform:translateY(8px) rotate(-2deg)}to{opacity:1;transform:none}}`}</style>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20 }}>
                <div style={{ background: C.ink, color: C.paper, padding: 18 }}>
                    {!done ? (
                        <>
                            <div style={{ fontFamily: 'Georgia, serif', fontSize: 22, lineHeight: 1.2, marginBottom: 12 }}>
                                Embrace AI. <span style={{ color: C.amber }}>Elevate Human Potential.</span>
                            </div>
                            <label style={{ fontSize: 12, opacity: 0.8 }}>Full name</label>
                            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" style={{ ...field, marginTop: 4 }} maxLength={40} />
                            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, margin: '10px 0', opacity: 0.85 }}>
                                <input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} /> I want to be anonymous on the public wall
                            </label>
                            <div style={{ fontSize: 12, opacity: 0.8, display: 'flex', justifyContent: 'space-between' }}>
                                <span>Your signature (optional)</span>
                                {strokes.length > 0 && <button onClick={() => setStrokes([])} style={{ background: 'none', border: 0, color: C.amber, cursor: 'pointer', fontSize: 12, padding: 0 }}>Clear</button>}
                            </div>
                            <svg ref={pad} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
                                style={{ display: 'block', width: '100%', height: 150, marginTop: 4, background: '#efe7d6', touchAction: 'none', cursor: 'crosshair' }}>
                                <line x1="14" x2={size.w - 14} y1={size.h - 34} y2={size.h - 34} stroke="rgba(47,53,59,.25)" strokeDasharray="4 4" />
                                {!strokes.length && <text x="16" y={size.h - 42} fill="rgba(47,53,59,.4)" fontSize="14" fontStyle="italic">Sign here</text>}
                                {strokes.map((s, i) => <path key={i} d={toPath(s)} fill="none" stroke={C.ink} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />)}
                            </svg>
                            <p style={{ fontSize: 12, opacity: 0.7, margin: '8px 0 12px' }}>Draw it, or leave it blank and your name will be written by hand for you.</p>
                            <button onClick={sign} disabled={!canSign} style={{ ...btn(canSign), width: '100%' }}>Sign the Manifesto →</button>
                        </>
                    ) : (
                        <div style={{ textAlign: 'center', padding: '8px 0' }}>
                            <div style={{ fontSize: 12, letterSpacing: '.12em', textTransform: 'uppercase', color: C.amber }}>Thank you for signing</div>
                            <div key={done.id} style={{ background: C.paper, margin: '14px 0', padding: '14px 12px', color: C.ink }}>
                                <Replay card={done} />
                            </div>
                            <div style={{ fontFamily: 'Georgia, serif', fontSize: 20 }}>You&rsquo;re signer #{REAL_COUNT + 1}.</div>
                            <p style={{ fontSize: 13, opacity: 0.75, margin: '6px 0 14px' }}>Well, on the real site you would be. This copy doesn&rsquo;t send anything.</p>
                            <button onClick={again} style={btn(true)}>Sign again</button>
                        </div>
                    )}
                </div>

                <div>
                    <div style={{ fontSize: 11, letterSpacing: '.12em', textTransform: 'uppercase', color: C.terra, fontWeight: 700 }}>The wall</div>
                    <div style={{ fontFamily: 'Georgia, serif', fontSize: 24, margin: '2px 0 4px' }}>Signed by humans</div>
                    <p style={{ fontSize: 13, color: '#4f565c', margin: '0 0 12px' }}>New signatures show up straight away. Admins remove the ones that don&rsquo;t belong.</p>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
                        {wall.map((c, i) => (
                            <div key={c.id} style={{ background: '#fff', border: `1px solid ${C.line}`, borderTop: `3px solid ${[C.amber, C.moss, C.terra, C.rose][c.id % 4]}`, padding: '8px 10px', animation: i === 0 ? 'hmIn .4s ease-out both' : undefined, minWidth: 0 }}>
                                <div style={{ height: 56, display: 'flex', alignItems: 'center' }}><Replay card={c} small /></div>
                                <div style={{ borderTop: `1px dashed ${C.line}`, paddingTop: 4, fontSize: 12, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name || 'Anonymous'}</div>
                            </div>
                        ))}
                        {Array.from({ length: Math.max(0, 4 - wall.length) }).map((_, i) => (
                            <div key={'e' + i} style={{ border: `1px dashed ${C.line}`, height: 84, display: 'grid', placeItems: 'center', fontSize: 12, color: '#8a8f92' }}>{i === 0 && !wall.length ? 'your card lands here' : ''}</div>
                        ))}
                    </div>
                    <p style={{ fontSize: 12, color: '#70767a', marginTop: 10 }}>{REAL_COUNT} people had signed the real one by December 2026.</p>
                </div>
            </div>
        </div>
    );
}
