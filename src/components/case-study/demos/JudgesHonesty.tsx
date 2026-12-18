import { useState, type CSSProperties } from 'react';

// AI Nation's "how honest do the judges need to be?" widget, ported from site/how/v2.js (wIntegrity + odds).
// Formulas: mods/capture/lib.js (against, majority), captured_institutions.js (odds), engine.js (exposure, courts).
// Fixed defaults, as on the explainer page: 10% of accounts audited, records openness 60, inspectors and a free press on.
// Every member gets the same honesty and no fear; loyalty is 1 for the network options.

const INK = '#2a2418';
const ACCENT = '#a63d24';
const GREEN = '#3f7d3a';

type Side = 'free' | 'angry' | 'content' | 'own';

const SIDES: { id: Side; label: string }[] = [
    { id: 'free', label: 'nobody in particular' },
    { id: 'angry', label: 'a network that wants the governor gone' },
    { id: 'content', label: 'a network that is happy with the governor' },
    { id: 'own', label: 'the governor himself (his own picks)' },
];

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const pct = (x: number) => Math.round(100 * x) + '%';

// Exact chance that more than half of the members act.
function majority(ps: number[]) {
    let d = [1];
    for (const q of ps) {
        const nd = new Array(d.length + 1).fill(0);
        for (let k = 0; k < d.length; k++) {
            nd[k] += d[k] * (1 - q);
            nd[k + 1] += d[k] * q;
        }
        d = nd;
    }
    const need = Math.floor(ps.length / 2) + 1;
    let s = 0;
    for (let j = need; j < d.length; j++) s += d[j];
    return clamp01(s);
}

function odds(integrity: number, side: Side) {
    const alpha = side === 'free' ? 0.5 : side === 'angry' ? 1 : 0;
    const p = integrity + (1 - integrity) * alpha;
    const court = majority([p, p, p, p, p]) * (0.5 + 0.5 * p);
    const d = Math.min(0.95, 0.04 + (0.9 * 0.1 + 0.2) * p + (0.12 + 0.12 * 0.6) * p);
    return { p, year: 1 - Math.pow(1 - 0.15 * d, 4), removal: 0.5 * court };
}

const wrap: CSSProperties = { color: INK, fontSize: 15, lineHeight: 1.45 };
const label: CSSProperties = { display: 'block', fontWeight: 700, marginBottom: 6 };
const big: CSSProperties = {
    flex: '1 1 200px',
    background: '#fff',
    border: `2px solid ${INK}`,
    borderRadius: 10,
    padding: '12px 14px',
};

export default function JudgesHonesty() {
    const [integrity, setIntegrity] = useState(0.9);
    const [side, setSide] = useState<Side>('free');
    const o = odds(integrity, side);
    const clean = odds(1, 'free');

    return (
        <div style={wrap}>
            <style>{`#jh-int{accent-color:${ACCENT};width:100%;margin:0 0 14px}`}</style>
            <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 14 }} aria-hidden="true">
                {[0, 1, 2, 3, 4].map((i) => (
                    <div key={i} style={{ textAlign: 'center', width: 50 }}>
                        <img
                            src="/case-studies/aination/px-ana.webp"
                            alt=""
                            style={{ width: 46, height: 92, objectFit: 'cover', objectPosition: 'top', imageRendering: 'pixelated', borderRadius: 6, filter: `grayscale(${1 - o.p})`, opacity: 0.45 + 0.55 * o.p, border: `2px solid ${INK}` }}
                        />
                        <div style={{ fontSize: 12, fontWeight: 700, marginTop: 2 }}>{pct(o.p)}</div>
                    </div>
                ))}
            </div>
            <p style={{ textAlign: 'center', fontSize: 13, margin: '0 0 16px', opacity: 0.75 }}>
                Five judges. The number under each is the chance they act on a real case.
            </p>

            <label style={label} htmlFor="jh-int">
                How honest each judge is: <span style={{ color: ACCENT }}>{pct(integrity)}</span>
            </label>
            <input
                id="jh-int"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={integrity}
                onChange={(e) => setIntegrity(+e.target.value)}
            />

            <label style={label} htmlFor="jh-side">
                When they don't act on the evidence, they side with…
            </label>
            <select
                id="jh-side"
                value={side}
                onChange={(e) => setSide(e.target.value as Side)}
                style={{ width: '100%', font: 'inherit', padding: '8px 10px', borderRadius: 8, border: `2px solid ${INK}`, background: '#fff', marginBottom: 16 }}
            >
                {SIDES.map((s) => (
                    <option key={s.id} value={s.id}>
                        {s.label}
                    </option>
                ))}
            </select>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <div style={big}>
                    <div style={{ fontSize: 30, fontWeight: 800, color: ACCENT }}>{pct(o.year)}</div>
                    <div style={{ fontSize: 14 }}>chance a year the governor's hidden deals come out</div>
                </div>
                <div style={big}>
                    <div style={{ fontSize: 30, fontWeight: 800, color: GREEN }}>{pct(o.removal)}</div>
                    <div style={{ fontSize: 14 }}>chance the judges then remove him</div>
                </div>
            </div>
            <p style={{ fontSize: 13, margin: '12px 0 0', opacity: 0.75 }}>
                With every judge fully honest: {pct(clean.year)} and {pct(clean.removal)}. Audits, inspectors and a free press are on.
            </p>
        </div>
    );
}
