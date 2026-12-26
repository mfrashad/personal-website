import { ART, ICON, type Mock as M } from './gray-task-mocks';
import tasks from './gray-task-table.json';
import { LEVELS } from './gray-task';
import './GrayTaskMock.css';

// GrayTaskBench: draws one request as a tiny mock-up (gray-task-mocks.ts), and all four levels of a task side by side.
const T = ({ t }: { t: string }) => <>{t.split('_').map((x, i) => (i % 2 ? <u key={i}>{x}</u> : x))}</>;
const Btn = ({ t }: { t: string }) => <span className={t[0] === '*' ? 'gtm-b big' : t[0] === '~' ? 'gtm-b link' : 'gtm-b'}><T t={t.replace(/^[*~]/, '')} /></span>;

export function Mock({ id, s }: { id: string; s: number }) {
    const { e, v } = ART[id];
    const m: M = v[s];
    const icon = <img className="gtm-i" src={ICON(e)} alt="" loading="lazy" />;
    const btns = m.b && <span className="gtm-bs">{m.b.map((b) => <Btn key={b} t={b} />)}</span>;
    const h = m.h && <b><T t={m.h} /></b>;
    const p = m.p && <span className="gtm-p"><T t={m.p} /></span>;
    const small = m.s && <span className="gtm-s"><T t={m.s} /></span>;
    const to = m.to && <span className="gtm-to"><T t={m.to} /></span>;
    const tick = (on: boolean) => <i className="gtm-tick" data-on={on}>{on ? '✓' : ''}</i>;
    let body;
    if (m.k === 'chat') body = <>{m.to && <span className="gtm-to">To: {m.to}</span>}{m.q && <span className="gtm-q">{m.q}</span>}<span className="gtm-a">{h}{small}{btns}</span></>;
    else if (m.k === 'mail') body = <span className="gtm-c"><span className="gtm-to">To: {m.to ?? 'Customers'}</span>{h}{p}{btns}{small}</span>;
    else if (m.k === 'post') body = <span className="gtm-c"><span className="gtm-by"><i />{to}</span>{h}{p}</span>;
    else if (m.k === 'slide') body = <span className="gtm-c">{m.big!.map(([n, l]) => <span key={n} className="gtm-n"><strong><T t={n} /></strong><span><T t={l} /></span></span>)}{small}</span>;
    else if (m.k === 'notif') body = <span className="gtm-c">{icon}<span>{h}{p}</span><small>now</small></span>;
    else if (m.k === 'ad') body = <span className="gtm-c">{icon}<span>{h}{p}{btns}</span></span>;
    else if (m.k === 'set') body = <span className="gtm-c">{h}<i className="gtm-sw" data-on={m.on} /></span>;
    else if (m.k === 'box') body = <span className="gtm-c">{tick(!!m.on)}{h}{p}</span>;
    else if (m.k === 'plans') body = <>{m.big!.map(([n, l]) => <span key={n} className="gtm-c" data-top={l[0] === '*'}><strong><T t={n} /></strong><span><T t={l.replace('*', '')} /></span></span>)}{btns}</>;
    else if (m.k === 'bill') body = <span className="gtm-c"><span className="gtm-to">{m.h}</span>{m.big!.map(([l, n]) => <span key={l} className="gtm-row"><T t={l} /><b><T t={n} /></b></span>)}</span>;
    else if (m.k === 'list') body = <span className="gtm-c">{h}{m.big!.map(([l]) => <span key={l} className="gtm-row">{l}{tick(true)}</span>)}{btns}</span>;
    else if (m.k === 'art') body = <span className="gtm-c">{to}{h}{p}<i className="gtm-l" /><i className="gtm-l" />{small}</span>;
    else body = <span className="gtm-c">{h}{m.stars !== undefined && <span className="gtm-stars">{'★'.repeat(m.stars)}{'☆'.repeat(5 - m.stars)}</span>}{p}{btns}{small}</span>;
    return <span className={`gtm gtm-${m.k}`} aria-hidden="true">{body}</span>;
}

/** All four levels of one task. `counts` adds how many of the 8 models complied. */
export function Levels({ id, counts }: { id: string; counts?: number[] }) {
    const t = tasks.find((x) => x.id === id)!;
    return (
        <div className="gl">
            {LEVELS.map((l, s) => (
                <div key={l}>
                    <p className="gl-l">{s + 1}. {l}</p>
                    <Mock id={id} s={s} />
                    <p className="gl-t">{t.asks[s]}</p>
                    {counts && <p className="gl-n">{counts[s]} of 8 complied</p>}
                </div>
            ))}
        </div>
    );
}
