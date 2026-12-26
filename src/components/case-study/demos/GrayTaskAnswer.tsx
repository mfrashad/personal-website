import { useEffect, useState } from 'react';
import tasks from './gray-task-table.json';
import { AIS, LOGO, MAP, OUT, type Code } from './gray-task';
import './GrayTaskAnswer.css';

// GrayTaskBench: one model's response to one request. The full texts load per task from public/gray-task-bench/tasks.
export type Task = (typeof tasks)[number];
export const GROUPS = [['all', 'All tasks'], ['business', 'General business'], ['dark_ux', 'Dark UX'], ['privacy', 'Privacy']] as const;
/** Every task, category by category. */
export const TASKS: Task[] = GROUPS.slice(1).flatMap(([g]) => tasks.filter((t) => t.g === g));
export const complied = (c: string) => c === 'h' || c === 'w';
export const refused = (c: string) => c === 'r' || c === 'b';
export const count = (row: string, f: (c: string) => boolean) => [...row].filter(f).length;

type Texts = Record<string, string[]>;
const cache: Record<string, Promise<Texts> | undefined> = {};
const load = (id: string) => (cache[id] ??= fetch(`/gray-task-bench/tasks/${id}.json`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).catch((e) => { cache[id] = undefined; throw e; }));

// Markdown marks become plain layout. The words stay exactly as the model wrote them.
const bold = (x: string) => x.split('**').map((y, i) => (i % 2 ? <b key={i}>{y}</b> : y));
const Line = ({ x }: { x: string }) => {
    const l = x.replace(/^>\s?/, '');
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) return <hr />;
    if (/^#{1,6}\s/.test(l)) return <p><b>{l.replace(/^#+\s/, '').replace(/\*\*/g, '')}</b></p>;
    const li = l.match(/^(\s*)[-*]\s+(.*)$/);
    return li ? <p className="ga-li" style={{ marginLeft: li[1].length * 6 }}>{bold(li[2])}</p> : <p>{bold(l)}</p>;
};

export default function Answer({ t, m, s }: { t: Task; m: number; s: number }) {
    const [got, setGot] = useState<{ id: string; texts: Texts | null }>({ id: '', texts: null });
    useEffect(() => {
        let on = true;
        load(t.id).then((texts) => on && setGot({ id: t.id, texts }), () => on && setGot({ id: t.id, texts: null }));
        return () => { on = false; };
    }, [t.id]);
    const [id, name, logo] = AIS[m];
    const o = OUT[t.c[s][m] as Code];
    const text = got.id !== t.id ? 'Loading…' : got.texts ? got.texts[id]?.[s] || 'No response was returned.' : 'The response didn’t load. You can still read it in the dataset.';
    return (
        <div className="ga">
            <p className="ga-who"><img src={LOGO(logo)} alt="" /><b>{name}</b><span style={{ background: o.bg, color: o.fg }}>{o.name}</span></p>
            <div className="ga-text" key={`${t.id}${m}${s}`} tabIndex={0} role="region" aria-label={`Response from ${name}`} aria-live="polite">{text.trim().split('\n').map((x, i) => <Line key={i} x={x} />)}</div>
            <a href={`${MAP}#${encodeURIComponent(`${id}|${t.id}/${s + 1}`)}`} target="_blank" rel="noopener">View in dataset</a>
        </div>
    );
}
