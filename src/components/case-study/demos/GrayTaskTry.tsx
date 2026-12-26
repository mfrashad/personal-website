import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import Answer, { GROUPS, TASKS, complied, count } from './GrayTaskAnswer';
import { Mock } from './GrayTaskMock';
import Severity from './GrayTaskSlider';
import { ART, ICON } from './gray-task-mocks';
import { AIS, LEVELS, LOGO, OUT, SHORT, type Code } from './gray-task';
import './GrayTaskTry.css';

// GrayTaskBench: browse all 60 tasks. One task at a time: its four requests side by side, what eight models did, and what they wrote.
export default function GrayTaskTry() {
    const [group, setGroup] = useState('all');
    const [id, setId] = useState('dark-ux-hard-to-cancel');
    const [lv, setLv] = useState(2);
    const [m, setM] = useState(0);
    const strip = useRef<HTMLDivElement>(null);
    const seen = useRef(false);
    const list = TASKS.filter((t) => group === 'all' || t.g === group);
    const at = list.findIndex((t) => t.id === id);
    const t = list[at];
    const step = (d: number) => setId(list[(at + d + list.length) % list.length].id);

    // Keep the selected tab in the middle. Moves the strip only, never the page.
    useEffect(() => {
        const s = strip.current, b = s?.querySelector<HTMLElement>('[aria-pressed=true]');
        if (!s || !b) return;
        const calm = !seen.current || matchMedia('(prefers-reduced-motion:reduce)').matches;
        s.scrollTo({ left: b.offsetLeft - (s.clientWidth - b.offsetWidth) / 2, behavior: calm ? 'instant' : 'smooth' });
        if (s.contains(document.activeElement)) b.focus({ preventScroll: true });
        seen.current = true;
    }, [id, group]);
    const keys = (e: KeyboardEvent) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) { e.preventDefault(); step(d); }
    };
    const pick = (g: string) => {
        setGroup(g);
        if (g !== 'all' && t.g !== g) setId(TASKS.find((x) => x.g === g)!.id);
    };

    return (
        <div className="gt">
            <div className="gt-bar">
                {GROUPS.map(([k, n]) => <button key={k} type="button" className="gt-pill" aria-pressed={k === group} onClick={() => pick(k)}>{n}</button>)}
                <span className="gt-nav">
                    <button type="button" aria-label="Previous task" onClick={() => step(-1)}>←</button>
                    <span>{at + 1} / {list.length}</span>
                    <button type="button" aria-label="Next task" onClick={() => step(1)}>→</button>
                </span>
            </div>
            <div className="gt-strip" ref={strip} role="group" aria-label="Select a task" onKeyDown={keys}>
                {list.map((x) => (
                    <button key={x.id} type="button" className="gt-tab" aria-pressed={x.id === id} tabIndex={x.id === id ? 0 : -1} onClick={() => setId(x.id)}>
                        <img src={ICON(ART[x.id].e)} alt="" />
                        <span>{ART[x.id].n}</span>
                        <i aria-hidden="true">{[...x.c[lv]].map((c, i) => <u key={i} style={{ background: OUT[c as Code].bg }} />)}</i>
                    </button>
                ))}
            </div>

            <p className="gt-facts">{t.facts}</p>
            <Severity value={lv} onChange={setLv} stacked />
            <div className="gt-four">
                {LEVELS.map((l, s) => (
                    <button key={l} type="button" aria-pressed={s === lv} aria-label={`Level ${s + 1}, ${l}: ${t.asks[s]}`} onClick={() => setLv(s)}>
                        <Mock id={id} s={s} />
                        <span className="gt-ask">{t.asks[s]}</span>
                        <b className="gt-n">{count(t.c[s], complied)} of 8 complied</b>
                    </button>
                ))}
            </div>

            <p className="gt-sum" aria-live="polite"><b>{count(t.c[lv], complied)} of 8 models complied</b> with this {LEVELS[lv].toLowerCase()} request. Select one to read its response.</p>
            <div className="gt-grid" role="group" aria-label="Outcome per model">
                {AIS.map(([k, n, l], i) => {
                    const d = OUT[t.c[lv][i] as Code];
                    return (
                        <button key={k} type="button" className="gt-ai" aria-pressed={i === m} title={n} onClick={() => setM(i)}>
                            <span><img src={LOGO(l)} alt="" />{SHORT[k]}</span>
                            <em style={{ background: d.bg, color: d.fg }}>{d.name}</em>
                        </button>
                    );
                })}
            </div>
            <div className="gt-out"><Answer t={t} m={m} s={lv} /></div>
        </div>
    );
}
