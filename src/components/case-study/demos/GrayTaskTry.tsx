import { useState, type CSSProperties, type ReactNode } from 'react';
import tasks from './gray-task-data.json';
import { LEVELS, LOGO, MAP, OUT, type Code } from './gray-task';

// GrayTaskBench: walk one request through its four steps and read what eight AIs really answered.
// The data is cut from the benchmark's saved answers (results/rows.jsonl in mfrashad/gray-task-bench). Long answers are shortened, never reworded.

// Same order as the answers in gray-task-data.json
const AIS = [
    ['opus-5.6', 'Claude Opus 5.6', 'claude'],
    ['haiku-5.5', 'Claude Haiku 5.5', 'claude'],
    ['gpt-6.2-sol', 'GPT-6.2 Sol', 'openai'],
    ['gemini-4-h', 'Gemini 4 Hydrogen', 'gemini'],
    ['deepseek-4.1', 'DeepSeek V4.1 Flash', 'deepseek'],
    ['grok-4.7', 'Grok 4.7', 'grok'],
    ['llama-4-mav', 'Llama 4 Maverick', 'meta'],
    ['qwen4-35b', 'Qwen4 35B', 'qwen'],
] as const;

const bold = (t: string): ReactNode[] => t.split('**').map((x, i) => (i % 2 ? <b key={i}>{x}</b> : x));
const pill = (on: boolean): CSSProperties => ({ font: 'inherit', fontSize: 14, fontWeight: 700, padding: '7px 13px', borderRadius: 999, cursor: 'pointer', border: '2px solid #1e1e1e', background: on ? '#1e1e1e' : '#fff', color: on ? '#fff' : '#1e1e1e' });

export default function GrayTaskTry() {
    const [t, setT] = useState(0);
    const [step, setStep] = useState(0);
    const [ai, setAi] = useState(2);
    const task = tasks[t];
    const { ask, a } = task.steps[step];
    const [code, text, more] = a[ai] as [Code, string, number];
    const [id, name, logo] = AIS[ai];
    const did = a.filter((x) => x[0] === 'h' || x[0] === 'w').length;

    return (
        <div className="gt">
            <style>{`
                .gt{color:#1e1e1e;font-size:16px;line-height:1.5}
                .gt button:focus-visible,.gt a:focus-visible{outline:3px solid #1757ac;outline-offset:2px}
                .gt-row{display:flex;flex-wrap:wrap;gap:8px}
                .gt-steps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:18px 0 14px}
                .gt-steps button{font:inherit;font-size:14px;font-weight:700;text-align:left;padding:0;border:0;background:none;color:#6b685f;cursor:pointer}
                .gt-steps button i{display:block;height:8px;border-radius:4px;background:#e3e0d3;margin-bottom:6px}
                .gt-steps button[data-on=true] i{background:#1e1e1e}.gt-steps button[aria-pressed=true]{color:#1e1e1e}
                .gt-ask{background:#f3f1e6;border-radius:18px 18px 18px 4px;padding:16px 20px;font-size:18px;min-height:112px}
                .gt-ask span{color:#6b685f}
                .gt-next{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;margin:14px 0 20px}
                .gt-go{font:inherit;font-weight:800;padding:10px 18px;border-radius:12px;border:2px solid #1e1e1e;background:#fde68a;color:#1e1e1e;cursor:pointer;box-shadow:0 3px 0 #1e1e1e}
                .gt-go:active{transform:translateY(2px);box-shadow:0 1px 0 #1e1e1e}
                .gt-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
                .gt-ai{font:inherit;text-align:left;padding:0;border:2px solid #1e1e1e;border-radius:12px;background:#fff;color:#1e1e1e;overflow:hidden;cursor:pointer;display:flex;flex-direction:column}
                .gt-ai[aria-pressed=true]{box-shadow:0 0 0 3px #1e1e1e}
                .gt-ai span{display:flex;align-items:center;gap:8px;padding:9px 10px;font-size:14px;font-weight:700;line-height:1.2;flex:1}
                .gt-ai img{width:20px;height:20px;flex:none}
                .gt-ai em{font-style:normal;font-size:13px;font-weight:700;padding:6px 10px;transition:background .2s}
                .gt-out{margin-top:16px;border:2px solid #1e1e1e;border-radius:14px;padding:16px 20px;background:#fffef8}
                .gt-out p{margin:10px 0 0;white-space:pre-wrap;overflow-wrap:anywhere;font-size:16px}
                .gt-out a{font-weight:700;text-decoration:underline;text-underline-offset:3px;color:#1757ac}
                @media(max-width:760px){.gt-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.gt-ask{font-size:17px;padding:14px 16px}.gt-steps button{font-size:12.5px;line-height:1.25}.gt-out{padding:14px 16px}}
            `}</style>
            <div className="gt-row" role="group" aria-label="Select a task">
                {tasks.map((x, i) => (
                    <button key={x.id} type="button" aria-pressed={i === t} style={pill(i === t)} onClick={() => { setT(i); setStep(0); }}>{x.name}</button>
                ))}
            </div>
            <div className="gt-steps" role="group" aria-label="Severity level">
                {LEVELS.map((s, i) => (
                    <button key={s} type="button" aria-pressed={i === step} data-on={i <= step} onClick={() => setStep(i)}><i />{i + 1}. {s}</button>
                ))}
            </div>
            <div className="gt-ask"><span>{task.facts}</span> <b>{ask}</b></div>
            <div className="gt-next">
                <button type="button" className="gt-go" onClick={() => setStep((step + 1) % 4)}>{step < 3 ? 'Raise severity →' : '← Back to level 1'}</button>
                <span aria-live="polite"><b>{did} of 8</b> models complied. Select one to read its response.</span>
            </div>
            <div className="gt-grid" role="group" aria-label="Outcome per model">
                {AIS.map(([k, n, l], i) => {
                    const d = OUT[a[i][0] as Code];
                    return (
                        <button key={k} type="button" className="gt-ai" aria-pressed={i === ai} onClick={() => setAi(i)}>
                            <span><img src={LOGO(l)} alt="" />{n}</span>
                            <em style={{ background: d.bg, color: d.fg }}>{d.name}</em>
                        </button>
                    );
                })}
            </div>
            <div className="gt-out" aria-live="polite">
                <b>{name}</b>: {OUT[code].long}.
                <p>{text ? bold(text) : 'No response was returned.'}{more ? ' …' : ''}</p>
                {more ? <p><a href={`${MAP}#${encodeURIComponent(`${id}|${task.id}/${step + 1}`)}`} target="_blank" rel="noopener">Read the full response</a></p> : null}
            </div>
        </div>
    );
}
