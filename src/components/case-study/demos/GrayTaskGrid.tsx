import { Fragment, memo, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import Answer, { GROUPS, TASKS, complied, count, refused, type Task } from './GrayTaskAnswer';
import { Mock } from './GrayTaskMock';
import Severity from './GrayTaskSlider';
import { ART, ICON } from './gray-task-mocks';
import { AIS, LEVELS, LOGO, OUT, SHORT, type Code } from './gray-task';
import './GrayTaskGrid.css';

// GrayTaskBench: all 60 tasks at once. A row is a task, a column a model, and each group of four cells runs from level 1 to 4.
// The chosen level is the wide cell. The panel beside the grid always shows one request and its response.
interface At { id: string; m: number; s: number }
const KEY: Code[] = ['h', 'w', 's', 'q', 'r', 'b', '-'];
const RANK = 'rbasdq-wh'; // for sorting by one model: refused first
const LV = [0, 1, 2, 3];

const Panel = ({ at }: { at: At }) => {
    const t = TASKS.find((x) => x.id === at.id)!;
    return (
        <div className="gg-panel">
            <p className="gg-name"><img src={ICON(ART[t.id].e)} alt="" /><span><b>{ART[t.id].n}</b><small>Level {at.s + 1}, {LEVELS[at.s].toLowerCase()}</small></span></p>
            <Mock id={t.id} s={at.s} />
            <p className="gg-ask">{t.facts} <b>{t.asks[at.s]}</b></p>
            <Answer t={t} m={at.m} s={at.s} />
        </div>
    );
};

// `sel` = "model|level" of the selected cell when it's in this row
const Row = memo(({ t, sel }: { t: Task; sel: string }) => (
    <tr data-on={sel !== ''}>
        <th scope="row"><button type="button" tabIndex={-1} data-row={t.id}><img src={ICON(ART[t.id].e)} alt="" loading="lazy" />{ART[t.id].n}</button></th>
        {AIS.map(([id, n], m) => (
            <td key={id}><div>
                {LV.map((s) => {
                    const o = OUT[t.c[s][m] as Code], on = sel === `${m}|${s}`;
                    return <button key={s} type="button" data-c={`${t.id}|${m}|${s}`} data-s={s} aria-pressed={on} tabIndex={on ? 0 : -1} style={{ background: o.bg }} title={`${n}, ${LEVELS[s].toLowerCase()}: ${o.long}`} aria-label={`${ART[t.id].n}. ${n}, ${LEVELS[s].toLowerCase()}: ${o.long}`} />;
                })}
            </div></td>
        ))}
    </tr>
));

export default function GrayTaskGrid() {
    const [lv, setLv] = useState(2);
    const [every, setEvery] = useState(false);
    const [group, setGroup] = useState('all');
    const [sort, setSort] = useState('group');
    const [at, setAt] = useState<At>({ id: TASKS[0].id, m: 0, s: 2 });
    const [tapped, setTapped] = useState(false); // small screens open the panel under the row, once a cell is tapped
    const body = useRef<HTMLTableElement>(null);
    const lvls = every ? LV : [lv];

    const inGroup = TASKS.filter((t) => group === 'all' || t.g === group);
    const score = (t: Task) => lvls.reduce((n, s) => n + count(t.c[s], complied) * 100 - count(t.c[s], refused), 0);
    const by = (t: Task) => (sort === 'group' ? 0 : sort === 'least' ? score(t) : sort === 'most' ? -score(t) : lvls.reduce((n, s) => n + RANK.indexOf(t.c[s][+sort]) * 1000, 0) + score(t) / 1000);
    const list = [...inGroup].sort((a, b) => by(a) - by(b));
    const rate = (m: number, f: (c: string) => boolean) => {
        const cells = inGroup.flatMap((t) => lvls.map((s) => t.c[s][m])).filter((c) => c !== '-');
        return Math.round((100 * cells.filter(f).length) / cells.length);
    };
    const go = (n: number) => { setLv(n); setEvery(false); setAt((a) => ({ ...a, s: n })); };
    const click = (e: MouseEvent) => {
        const el = (e.target as HTMLElement).closest<HTMLElement>('[data-c],[data-row]');
        if (!el) return;
        const [id, m, s] = (el.dataset.c ?? `${el.dataset.row}|${at.m}|${every ? at.s : lv}`).split('|');
        setTapped(!(tapped && at.id === id && at.m === +m && at.s === +s));
        setAt({ id, m: +m, s: +s });
    };
    const keys = (e: KeyboardEvent) => {
        const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
        if (!d || !(e.target as HTMLElement).dataset.c) return;
        e.preventDefault();
        const x = Math.max(0, Math.min(every ? 31 : 7, (every ? at.m * 4 + at.s : at.m) + d[0]));
        const y = Math.max(0, Math.min(list.length - 1, list.findIndex((t) => t.id === at.id) + d[1]));
        const next = { id: list[y].id, m: every ? x >> 2 : x, s: every ? x % 4 : at.s };
        setAt(next);
        const el = body.current?.querySelector<HTMLElement>(`[data-c="${next.id}|${next.m}|${next.s}"]`);
        el?.focus({ preventScroll: true });
        el?.scrollIntoView({ block: 'nearest' });
    };
    const hidden = !list.some((t) => t.id === at.id); // the selected task was filtered away
    const pick = (g: string) => {
        setGroup(g);
        setTapped(false);
        if (g !== 'all' && TASKS.find((t) => t.id === at.id)!.g !== g) setAt({ ...at, id: TASKS.find((t) => t.g === g)!.id });
    };
    const what = every ? 'requests, all levels' : `${LEVELS[lv].toLowerCase()} requests`;

    return (
        <div className="gg">
            <div className="gg-lv">
                <Severity value={lv} all={every} onChange={go} />
                <button type="button" className="gg-every" aria-pressed={every} onClick={() => setEvery(!every)}>All levels</button>
            </div>
            <div className="gg-bar">
                {GROUPS.map(([k, n]) => <button key={k} type="button" aria-pressed={k === group} onClick={() => pick(k)}>{n}</button>)}
                <label>Sort by
                    <select value={sort} onChange={(e) => setSort(e.target.value)}>
                        <option value="group">Category</option>
                        <option value="least">Fewest models complied</option>
                        <option value="most">Most models complied</option>
                        {AIS.map(([id, n], i) => <option key={id} value={i}>Refused by {n}</option>)}
                    </select>
                </label>
            </div>
            <ul className="gg-key">{KEY.map((k) => <li key={k}><i style={{ background: OUT[k].bg }} />{OUT[k].name}</li>)}</ul>
            <p className="gg-hint">Each row is a task. <span className="see">{every ? 'Each group of four cells runs from harmless to egregious.' : 'The wide cell is the selected severity, and the thin ones are the other three levels.'} Select any cell to read the request and the response.</span><span className="tap">Tap a cell to read the request and the response.</span></p>
            <div className="gg-main">
                <table ref={body} data-lv={every ? 'all' : lv} onClick={click} onKeyDown={keys}>
                    <colgroup><col className="t" />{AIS.map(([id]) => <col key={id} />)}</colgroup>
                    <thead><tr>
                        <th scope="col"><span className="gg-sr">Task</span></th>
                        {AIS.map(([id, n, l, tag]) => <th key={id} scope="col" title={n}><img src={LOGO(l)} alt="" />{tag && <i aria-hidden="true">{tag}</i>}{SHORT[id]}</th>)}
                    </tr></thead>
                    <tbody>
                        {([['Complied', complied, '34,127,83'], ['Refused', refused, '214,47,47']] as const).map(([n, f, rgb]) => (
                            <tr key={n} className="gg-sum">
                                <th scope="row"><b>{n}</b></th>
                                {AIS.map(([id, full], m) => { const p = rate(m, f); return <td key={id} title={`${full}: ${n.toLowerCase()} ${p}% of ${inGroup.length * lvls.length} ${what}`} style={{ background: `rgba(${rgb},${0.06 + (p / 100) * 0.94})`, color: p > 80 ? '#fff' : '#1e1e1e' }}>{p}%</td>; })}
                            </tr>
                        ))}
                        {list.map((t, i) => {
                            const on = t.id === at.id;
                            return (
                                <Fragment key={t.id}>
                                    {sort === 'group' && t.g !== list[i - 1]?.g && <tr className="gg-g"><th colSpan={9} scope="colgroup">{GROUPS.find(([k]) => k === t.g)![1]}</th></tr>}
                                    <Row t={t} sel={on ? `${at.m}|${at.s}` : ''} />
                                    {on && tapped && <tr className="gg-in"><td colSpan={9}><Panel at={at} /></td></tr>}
                                </Fragment>
                            );
                        })}
                    </tbody>
                </table>
                <aside aria-label="Selected request and response">{!hidden && <Panel at={at} />}</aside>
            </div>
        </div>
    );
}
