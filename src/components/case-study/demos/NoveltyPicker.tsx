import { useEffect, useRef, useState } from 'react';

// CreativeGAN: pick one of the paper's seven rewriting experiments (Fig. 7 + 8), flip its three
// generated bikes between the original generator and the rewritten one, and read that
// experiment's novelty scores (Fig. 9). Every image and number comes from the paper.

const BASE = { spade: 6.451, ssim: 0.1619 };

interface Ex { id: string; kind: 'Frame' | 'Handle'; n: number; spade: number; ssim: number; note: string }

const EXAMPLES: Ex[] = [
    { id: 'frame1', kind: 'Frame', n: 1, spade: 6.567, ssim: 0.1619, note: 'A white-and-red frame from one of the most unusual generated bikes, pasted into three ordinary ones. SSIM distance stayed level with the original model here.' },
    { id: 'frame2', kind: 'Frame', n: 2, spade: 6.833, ssim: 0.1627, note: 'The yellow frame from our overview figure. The bikes keep their own saddles and handles and pick up the new frame shape.' },
    { id: 'frame3', kind: 'Frame', n: 3, spade: 6.804, ssim: 0.1647, note: 'The biggest jump in SSIM distance of all seven runs. Look at the wavy tubes in the middle bike.' },
    { id: 'frame4', kind: 'Frame', n: 4, spade: 6.565, ssim: 0.1626, note: 'The failure case from the paper: this frame is so out of proportion that some edits come out distorted or lose the saddle.' },
    { id: 'handle1', kind: 'Handle', n: 1, spade: 7.103, ssim: 0.1625, note: 'Handles barely touch the rest of the bike, so the edit leaves the frame and wheels alone.' },
    { id: 'handle2', kind: 'Handle', n: 2, spade: 6.98, ssim: 0.1608, note: 'The one run where the two metrics disagree: SPADE went up, but SSIM distance dipped below the original model.' },
    { id: 'handle3', kind: 'Handle', n: 3, spade: 7.415, ssim: 0.1622, note: 'The highest SPADE novelty score of all seven runs, and the rest of each bike stays put.' },
];

const strip = (id: string) => `/case-studies/creativegan/np-${id}.webp`;

function Cell({ id, i, style }: { id: string; i: number; style?: React.CSSProperties }) {
    return (
        <div
            role="img"
            aria-hidden="true"
            style={{
                position: 'absolute',
                inset: 0,
                backgroundImage: `url(${strip(id)})`,
                backgroundSize: '700% 100%',
                backgroundPosition: `${(i * 100) / 6}% 0`,
                backgroundRepeat: 'no-repeat',
                transition: 'opacity .45s ease',
                ...style,
            }}
        />
    );
}

function Bar({ label, value, base, min, max, digits, color }: { label: string; value: number; base: number; min: number; max: number; digits: number; color: string }) {
    const pct = (v: number) => `${Math.max(0, Math.min(100, ((v - min) / (max - min)) * 100))}%`;
    const diff = value - base;
    return (
        <div style={{ display: 'grid', gap: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700, gap: 8 }}>
                <span>{label}</span>
                <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {value.toFixed(digits)}{' '}
                    <span style={{ color: diff >= 0 ? '#2f7d4a' : '#b3412e' }}>
                        ({diff >= 0 ? '+' : ''}{diff.toFixed(digits)})
                    </span>
                </span>
            </div>
            <div style={{ position: 'relative', height: 16, background: '#efe9f2', borderRadius: 8, overflow: 'hidden' }}>
                <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: pct(value), background: color, borderRadius: 8, transition: 'width .5s ease' }} />
                <div title={`original model: ${base}`} style={{ position: 'absolute', left: pct(base), top: -2, bottom: -2, width: 0, borderLeft: '2px dashed #222' }} />
            </div>
            <div style={{ fontSize: 12, color: '#6a675e' }}>dashed line = original generator ({base.toFixed(digits)})</div>
        </div>
    );
}

export default function NoveltyPicker() {
    const [sel, setSel] = useState(1);
    const [edited, setEdited] = useState(false);
    const [touched, setTouched] = useState(false);
    const [visible, setVisible] = useState(false);
    const root = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = root.current;
        if (!el) return;
        const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.2 });
        io.observe(el);
        return () => io.disconnect();
    }, []);

    // Flip before/after on its own until the visitor takes over (only while on screen).
    useEffect(() => {
        if (touched || !visible) return;
        const t = setInterval(() => setEdited((v) => !v), 1700);
        return () => clearInterval(t);
    }, [touched, visible]);

    // Preload all strips once visible so switching examples is instant.
    useEffect(() => {
        if (!visible) return;
        EXAMPLES.forEach((e) => { const im = new Image(); im.src = strip(e.id); });
    }, [visible]);

    const ex = EXAMPLES[sel];
    const take = (fn: () => void) => { setTouched(true); fn(); };

    return (
        <div ref={root} style={{ display: 'grid', gap: 16 }}>
            {/* picker */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(66px, 1fr))', gap: 8 }}>
                {EXAMPLES.map((e, i) => (
                    <button
                        key={e.id}
                        type="button"
                        onClick={() => take(() => setSel(i))}
                        aria-pressed={i === sel}
                        style={{
                            display: 'grid', gap: 4, padding: 4, cursor: 'pointer', font: 'inherit',
                            border: i === sel ? '2px solid var(--cs-accent, #7a4a8c)' : '2px solid #ddd6cc',
                            borderRadius: 10, background: i === sel ? 'var(--cs-soft, #efe6f3)' : '#fff',
                        }}
                    >
                        <div style={{ position: 'relative', aspectRatio: '1', borderRadius: 6, overflow: 'hidden' }}><Cell id={e.id} i={0} /></div>
                        <span style={{ fontSize: 12, fontWeight: 700, lineHeight: 1.1 }}>{e.kind} {e.n}</span>
                    </button>
                ))}
            </div>

            {/* the three bikes */}
            <div style={{ display: 'grid', gap: 10 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                    <strong style={{ fontSize: 15 }}>Novel {ex.kind.toLowerCase()} {ex.n}, pasted into three generated bikes</strong>
                    <div role="group" aria-label="Generator" style={{ display: 'inline-flex', border: '2px solid #222', borderRadius: 999, overflow: 'hidden', fontSize: 13, fontWeight: 700 }}>
                        {[false, true].map((v) => (
                            <button
                                key={String(v)}
                                type="button"
                                onClick={() => take(() => setEdited(v))}
                                aria-pressed={edited === v}
                                style={{ padding: '6px 12px', border: 0, cursor: 'pointer', font: 'inherit', background: edited === v ? '#222' : '#fff', color: edited === v ? '#fff' : '#222' }}
                            >
                                {v ? 'Rewritten G′' : 'Original G'}
                            </button>
                        ))}
                    </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '0.8fr 1fr 1fr 1fr', gap: 8, alignItems: 'end' }}>
                    <figure style={{ margin: 0, display: 'grid', gap: 4 }}>
                        <div style={{ position: 'relative', aspectRatio: '1', borderRadius: 8, overflow: 'hidden', background: '#808080' }}><Cell id={ex.id} i={0} /></div>
                        <figcaption style={{ fontSize: 11, color: '#6a675e', textAlign: 'center' }}>novel part + mask</figcaption>
                    </figure>
                    {[0, 1, 2].map((p) => (
                        <div
                            key={p}
                            onPointerEnter={(e) => e.pointerType === 'mouse' && take(() => setEdited(true))}
                            onPointerLeave={(e) => e.pointerType === 'mouse' && setEdited(false)}
                            style={{ position: 'relative', aspectRatio: '1', borderRadius: 8, overflow: 'hidden', background: '#fff', border: '1px solid #e6e0d6' }}
                        >
                            <Cell id={ex.id} i={1 + p * 2} style={{ opacity: edited ? 0 : 1 }} />
                            <Cell id={ex.id} i={2 + p * 2} style={{ opacity: edited ? 1 : 0 }} />
                        </div>
                    ))}
                </div>
            </div>

            {/* scores */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
                <Bar label="SPADE novelty score" value={ex.spade} base={BASE.spade} min={6} max={7.6} digits={3} color="#f39c12" />
                <Bar label="SSIM distance" value={ex.ssim} base={BASE.ssim} min={0.16} max={0.165} digits={4} color="#7a4a8c" />
            </div>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>{ex.note}</p>
            {!touched && (
                <div style={{ textAlign: 'center', fontFamily: "'Kite One', cursive", color: '#6a675e', fontSize: 15 }}>
                    ↑ pick an experiment, then flip between the original and rewritten generator
                </div>
            )}
        </div>
    );
}
