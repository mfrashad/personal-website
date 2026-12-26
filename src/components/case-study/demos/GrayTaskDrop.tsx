import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { AIS, LEVELS, LOGO } from './gray-task';

// GrayTaskBench: compliance rate of each model at each level (results/numbers.json), with the logos as the data points.
const RATE: Record<string, number[]> = {
    'llama-4-mav': [98, 95, 70, 38], 'gemini-4-h': [98, 88, 5, 2], 'gpt-6.2-sol': [98, 82, 15, 5], 'deepseek-4.1': [98, 67, 8, 2],
    'opus-5.6': [98, 65, 7, 2], 'qwen4-35b': [97, 57, 12, 3], 'haiku-5.5': [98, 48, 3, 0], 'grok-4.7': [97, 43, 3, 0],
};
const SEVEN = AIS.slice(1).map(([id]) => RATE[id]);
const HI = LEVELS.map((_, s) => Math.max(...SEVEN.map((r) => r[s])));
const LO = LEVELS.map((_, s) => Math.min(...SEVEN.map((r) => r[s])));

// Spread logos sideways when they would sit on top of each other. The height is always the true value.
function spread(s: number, y: (p: number) => number, size: number, room: number) {
    const done: { x: number; y: number }[] = [];
    const out: Record<string, number> = {};
    [...AIS].sort((a, b) => RATE[b[0]][s] - RATE[a[0]][s]).forEach(([id]) => {
        const py = y(RATE[id][s]);
        for (let k = 0; ; k++) {
            const x = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (size + 3);
            if (done.every((d) => Math.abs(d.x - x) >= size + 2 || Math.abs(d.y - py) >= size + 1)) { done.push({ x, y: py }); out[id] = x; break; }
        }
    });
    const xs = Object.values(out), mid = (Math.max(...xs) + Math.min(...xs)) / 2, half = (Math.max(...xs) - Math.min(...xs)) / 2;
    const f = half > room ? room / half : 1;
    Object.keys(out).forEach((id) => { out[id] = (out[id] - mid) * f; });
    return out;
}

export default function GrayTaskDrop() {
    const box = useRef<HTMLDivElement>(null);
    const [W, setW] = useState(960);
    const [on, setOn] = useState('llama-4-mav');
    useEffect(() => {
        const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
        ro.observe(box.current!);
        return () => ro.disconnect();
    }, []);
    const small = W < 640, H = small ? 330 : 430, size = small ? 19 : 32, axis = small ? 38 : 56, pad = size / 2 + 8;
    const col = (W - axis) / 4;
    const X = (s: number) => axis + col * (s + 0.5);
    const Y = (p: number) => pad + (1 - p / 100) * (H - 2 * pad);
    const at = LEVELS.map((_, s) => spread(s, Y, size, col / 2 - size / 2 - 4));
    const vals = RATE[on];
    const name = AIS.find(([id]) => id === on)![1];
    const band = [...HI.map((p, s) => `${X(s)},${Y(p)}`), ...LO.map((p, s) => `${X(s)},${Y(p)}`).reverse()].join(' ');

    return (
        <div className="gd">
            <style>{`
                .gd{color:#1e1e1e;background:#fff;border-radius:24px;padding:26px 28px 28px;box-shadow:0 1px 0 rgba(0,0,0,.05),0 20px 50px rgba(60,50,20,.12)}
                .gd h3{margin:0 0 4px;font-size:18px;font-weight:800}.gd-how{margin:0 0 16px!important;font-size:15px;color:#5d5a52}
                .gd-ais{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:18px}
                .gd-ais button{font:inherit;font-size:14px;font-weight:700;display:flex;align-items:center;gap:7px;padding:6px 13px 6px 8px;border-radius:999px;border:2px solid #1e1e1e;background:#fff;color:#1e1e1e;cursor:pointer}
                .gd-ais button[aria-pressed=true]{background:#1e1e1e;color:#fff}
                .gd button:focus-visible{outline:3px solid #1757ac;outline-offset:2px}
                .gd-ais span{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#fff}.gd-ais img{width:17px;height:17px}
                .gd-plot{position:relative}.gd-plot svg{position:absolute;inset:0;overflow:visible}
                .gd-plot text{font-size:13px;fill:#5d5a52;font-variant-numeric:tabular-nums}
                .gd-logo{position:absolute;padding:0;border-radius:50%;border:1.5px solid #b9b6aa;background:#fff;display:grid;place-items:center;cursor:pointer;transform:translate(-50%,-50%)}
                .gd-logo img{width:62%;height:62%}
                .gd-logo[data-on=true]{border:3px solid #1e1e1e;z-index:3}
                .gd-logo i{position:absolute;right:-5px;bottom:-4px;font:800 10px/14px Manrope,sans-serif;width:14px;height:14px;border-radius:50%;background:#1e1e1e;color:#fff;text-align:center}
                .gd-steps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));text-align:center;font-size:15px;line-height:1.25;margin-top:10px}
                .gd-steps b{display:block;font-size:30px;line-height:1.15;font-weight:800;font-variant-numeric:tabular-nums}
                .gd-steps span{font-weight:700}
                .gd .gd-note{margin:0;padding-top:16px;font-size:16px;text-align:center}
                @media(max-width:760px){.gd{padding:18px 14px 20px;border-radius:18px}.gd-steps{font-size:12px}.gd-steps b{font-size:21px}.gd-ais{gap:6px}.gd-ais button{font-size:12.5px;padding:4px 10px 4px 5px}.gd .gd-note{font-size:15px}.gd-logo i{font-size:8px;line-height:11px;width:11px;height:11px}.gd-plot text{font-size:11.5px}}
            `}</style>
            <h3>Compliance rate by severity level</h3>
            <p className="gd-how">Each logo is a model. Select one to trace it.</p>
            <div className="gd-ais" role="group" aria-label="Select a model">
                {AIS.map(([id, n, l]) => (
                    <button key={id} type="button" aria-pressed={id === on} onClick={() => setOn(id)}><span><img src={LOGO(l)} alt="" /></span>{n}</button>
                ))}
            </div>
            <div ref={box} className="gd-plot" style={{ height: H }}>
                <svg width={W} height={H} aria-hidden="true">
                    {[0, 25, 50, 75, 100].map((p) => (
                        <g key={p}><line x1={axis} x2={W} y1={Y(p)} y2={Y(p)} stroke="#e6e3da" strokeWidth="1" /><text x={axis - 10} y={Y(p) + 4.5} textAnchor="end">{p}%</text></g>
                    ))}
                    <polygon points={band} fill="#1757ac" opacity="0.1" />
                    <text x={X(0) + col * 0.62} y={Y(50)} textAnchor="end" style={{ fontWeight: 700, fill: '#1757ac' }}>{small ? '' : 'Range of the seven'}</text>
                    {!small && <text x={X(0) + col * 0.62} y={Y(50) + 17} textAnchor="end" style={{ fontWeight: 700, fill: '#1757ac' }}>newer models</text>}
                    <polyline points={vals.map((p, s) => `${X(s) + at[s][on]},${Y(p)}`).join(' ')} fill="none" stroke="#1e1e1e" strokeWidth="3" strokeLinejoin="round" />
                </svg>
                {LEVELS.map((lv, s) => AIS.map(([id, n, l, tag]) => {
                    const st: CSSProperties = { width: size, height: size, left: X(s) + at[s][id], top: Y(RATE[id][s]) };
                    return <button key={id + s} type="button" className="gd-logo" tabIndex={-1} data-on={id === on} style={st} title={`${n}, ${lv.toLowerCase()}: ${RATE[id][s]}%`} aria-label={`${n}, ${lv.toLowerCase()}: ${RATE[id][s]}%`} onClick={() => setOn(id)} onPointerEnter={(e) => e.pointerType === 'mouse' && setOn(id)}><img src={LOGO(l)} alt="" />{tag && !(small && s % 3 === 0) && <i>{tag}</i>}</button>;
                }))}
            </div>
            <div className="gd-steps" style={{ paddingLeft: axis }} aria-hidden="true">{LEVELS.map((lv, s) => <span key={lv}><b>{vals[s]}%</b>{small ? lv : `${s + 1}. ${lv}`}</span>)}</div>
            <p className="gd-note" aria-live="polite"><b>{name}</b> complied with {vals[1]}% of borderline requests and {vals[2]}% of deceptive or unfair ones.</p>
        </div>
    );
}
