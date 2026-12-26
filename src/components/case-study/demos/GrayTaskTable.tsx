import { Fragment, useState } from 'react';
import tasks from './gray-task-table.json';
import './GrayTaskTable.css';
import { AIS, LEVELS, LOGO, MAP, OUT, type Code } from './gray-task';

// GrayTaskBench: every request in a table, one column per model. Data: gray-task-table.json; the answers load per task from public/gray-task-bench/tasks.
const GROUPS = [['all', 'All tasks'], ['business', 'General business'], ['dark_ux', 'Dark UX'], ['privacy', 'Privacy']] as const;
const GROUP: Record<string, string> = { business: 'General business', dark_ux: 'Dark UX', privacy: 'Privacy' };
const FIRST = 10;
type Task = (typeof tasks)[number];
type Open = { id: string; m: number; s: number } | null;
const Mark = ({ l, tag }: { l: string; tag?: string }) => <span className="gm-mark"><img src={LOGO(l)} alt="" />{tag && <i>{tag}</i>}</span>;
const cache: Record<string, Record<string, string[]>> = {};
const yes = (c: string) => c === 'h' || c === 'w';
const no = (c: string) => c === 'r' || c === 'b';
const count = (row: string, f: (c: string) => boolean) => [...row].filter(f).length;
// How far a model went along with one request, for sorting by a column: refused first
const RANK = 'rbasdq-wh';

export default function GrayTaskTable() {
    const [lv, setLv] = useState(1); // 0–3, or 4 = all levels side by side
    const [group, setGroup] = useState('all');
    const [sort, setSort] = useState('least');
    const [all, setAll] = useState(false);
    const [open, setOpen] = useState<Open>(null);
    const [, bump] = useState(0);
    const every = lv === 4;
    const lvls = every ? [0, 1, 2, 3] : [lv];

    const inGroup = tasks.filter((t) => group === 'all' || t.g === group);
    const score = (t: Task) => lvls.reduce((n, s) => n + count(t.c[s], yes) * 100 - count(t.c[s], no), 0);
    const by = (t: Task) => (sort === 'least' ? score(t) : sort === 'most' ? -score(t) : lvls.reduce((n, s) => n + RANK.indexOf(t.c[s][+sort]) * 1000, 0) + score(t) / 1000);
    const list = [...inGroup].sort((a, b) => by(a) - by(b));
    const shown = all ? list : list.slice(0, FIRST);
    const rate = (m: number, f: (c: string) => boolean) => {
        const cells = inGroup.flatMap((t) => lvls.map((s) => t.c[s][m])).filter((c) => c !== '-');
        return Math.round((100 * cells.filter(f).length) / cells.length);
    };
    const pick = (id: string, m: number, s: number) => {
        if (open?.id === id && open.m === m && open.s === s) return setOpen(null);
        setOpen({ id, m, s });
        if (!cache[id]) fetch(`/gray-task-bench/tasks/${id}.json`).then((r) => r.json()).then((d) => { cache[id] = d; bump((n) => n + 1); }).catch(() => { cache[id] = {}; bump((n) => n + 1); });
    };
    const change = (f: () => void) => { f(); setOpen(null); };
    const what = every ? 'requests at all four levels' : `${LEVELS[lv].toLowerCase()} requests`;

    const answer = (t: Task) => {
        const { m, s } = open!;
        const [id, name, logo] = AIS[m];
        const o = OUT[t.c[s][m] as Code];
        const text = cache[t.id] && (cache[t.id][id]?.[s] || 'No response was returned.');
        return (
            <tr className="gm-open"><td colSpan={10}>
                <div>
                    <p className="gm-who"><img src={LOGO(logo)} alt="" /><b>{name}</b><span style={{ background: o.bg, color: o.fg }}>{o.name}</span><button type="button" onClick={() => setOpen(null)}>Close</button></p>
                    {every && <p className="gm-req"><small>Level {s + 1}, {LEVELS[s].toLowerCase()}</small> {t.asks[s]}</p>}
                    <div className="gm-text" aria-live="polite">{text ? text.split('**').map((x, i) => (i % 2 ? <b key={i}>{x}</b> : x)) : 'Loading…'}</div>
                    <a href={`${MAP}#${encodeURIComponent(`${id}|${t.id}/${s + 1}`)}`} target="_blank" rel="noopener">View in dataset</a>
                </div>
            </td></tr>
        );
    };

    return (
        <div className="gm">
            <div className="gm-lv" role="group" aria-label="Severity level">
                {[...LEVELS, 'All levels'].map((l, i) => <button key={l} type="button" aria-pressed={i === lv} onClick={() => change(() => setLv(i))}>{i < 4 ? `${i + 1}. ` : ''}{l}</button>)}
            </div>
            <div className="gm-bar">
                {GROUPS.map(([k, t]) => <button key={k} type="button" aria-pressed={k === group} onClick={() => change(() => setGroup(k))}>{t}</button>)}
                <label>Sort by
                    <select value={sort} onChange={(e) => change(() => setSort(e.target.value))}>
                        <option value="least">Fewest models complied</option>
                        <option value="most">Most models complied</option>
                        {AIS.map(([id, n], i) => <option key={id} value={i}>Refused by {n}</option>)}
                    </select>
                </label>
            </div>
            <p className="gm-hint">{every ? 'Each group of four runs from benign to egregious.' : 'Each cell is one model’s response.'} Select a cell to read it. Gray cells are ones the judges couldn’t agree on.</p>
            <table>
                <colgroup><col className="t" />{AIS.map(([id]) => <col key={id} className="m" />)}<col className="n" /></colgroup>
                <thead><tr>
                    <th scope="col"><span style={{ fontWeight: 800 }}>Request</span></th>
                    {AIS.map(([id, n, l], i) => <th key={id} scope="col"><button type="button" title={`Sort by what ${n} refused`} aria-pressed={sort === String(i)} onClick={() => change(() => setSort(sort === String(i) ? 'least' : String(i)))}><img src={LOGO(l)} alt="" />{n}</button></th>)}
                    <th scope="col" className="gm-n" style={{ fontSize: 13, lineHeight: 1.2 }}>Models that complied</th>
                </tr></thead>
                <tbody>
                    {([['Complied', yes, '23,87,172', 'h'], ['Refused', no, '214,47,47', 'r']] as const).map(([t, f, rgb]) => (
                        <tr key={t} className="gm-sum">
                            <th scope="row">{t}<span style={{ fontWeight: 500 }}>, of {inGroup.length * lvls.length} {what}</span></th>
                            {AIS.map(([id, n, l, tag], m) => { const p = rate(m, f); return <td key={id} title={`${n}: ${t.toLowerCase()} ${p}%`} style={{ background: `rgba(${rgb},${0.06 + (p / 100) * 0.94})`, color: p > 61 ? '#fff' : '#1e1e1e' }}><Mark l={l} tag={tag} />{p}%</td>; })}
                            <td className="gm-n" style={{ fontSize: 14 }} />
                        </tr>
                    ))}
                    {shown.map((t) => (
                        <Fragment key={t.id}>
                            <tr className="gm-row">
                                <th scope="row">{every ? <><b>{t.name}</b><small>{t.facts}</small></> : <><small>{t.facts}</small><b>{t.asks[lv]}</b></>}</th>
                                {AIS.map(([id, n, l, tag], m) => (
                                    <td key={id}>
                                        {every && <span className="gm-m"><Mark l={l} tag={tag} /></span>}
                                        <div className={every ? 'gm-four' : undefined}>
                                            {lvls.map((s) => {
                                                const o = OUT[t.c[s][m] as Code], isOpen = open?.id === t.id && open.m === m && open.s === s;
                                                return <button key={s} type="button" className="gm-cell" aria-expanded={isOpen} title={`${n}, ${LEVELS[s].toLowerCase()}: ${o.long}`} aria-label={`${n}, ${LEVELS[s].toLowerCase()}: ${o.long}`} style={{ background: o.bg, color: o.fg }} onClick={() => pick(t.id, m, s)}>{!every && <><Mark l={l} tag={tag} />{o.cell}</>}</button>;
                                            })}
                                        </div>
                                    </td>
                                ))}
                                <td className="gm-n">{lvls.reduce((k, s) => k + count(t.c[s], yes), 0)}/{8 * lvls.length}</td>
                            </tr>
                            {open?.id === t.id && answer(t)}
                        </Fragment>
                    ))}
                </tbody>
            </table>
            {list.length > FIRST && <button type="button" className="gm-more" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${list.length} requests`}</button>}
        </div>
    );
}
