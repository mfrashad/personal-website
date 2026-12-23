import { useEffect, useMemo, useRef, useState } from 'react';
import { PIECES, RULERS, START, SYSTEMS, blocked, changes, countVillages, pick, says, snapshot, tidy, today, type Change, type Piece, type System, type Village } from './village/rules';
import { H, VillageScene, W, icon } from './village/scene';

// Build your own village: flip a rule and the picture changes with it. Underneath, the real simulator says which decisions that
// adds or takes away. No AI is running here.

const ART = ['/aination/packs/village/art.js', '/aination/packs/village/folk.js'];
const KIT = '/aination/site/how/village-kit.js';
const INK = '#2a2418';
const ACCENT = '#a63d24';
const GREEN = '#4c8a3f';

const OWNER: Record<System, [string, string]> = {
    market: ['Omar’s farm', 'Kira’s workshop'],
    coop: ['the workers’ farm', 'the workers’ workshop'],
    plan: ['everyone’s farm', 'everyone’s workshop'],
};

/* eslint-disable @typescript-eslint/no-explicit-any */
const scripts = new Map<string, Promise<void>>();
function load(src: string): Promise<void> {
    if (!scripts.has(src))
        scripts.set(
            src,
            new Promise((ok, fail) => {
                const s = document.createElement('script');
                s.src = src;
                s.onload = () => ok();
                s.onerror = () => fail(new Error('failed to load ' + src));
                document.head.append(s);
            }),
        );
    return scripts.get(src)!;
}
async function loadAll() {
    for (const src of ART) await load(src); // folk.js needs art.js
    await load(KIT);
    const w = window as any;
    if (!w.VillageArt || !w.VillageFolk || !w.AINation?.Kit) throw new Error('no village');
    return w.AINation;
}

const ONE = /^(Everyone|The mayor|Sam|Omar|Kira|Ana)( except the mayor)?$/;
const verb: Record<Change['kind'], (who: string) => string> = {
    now: (who) => (ONE.test(who) ? 'decides' : 'decide'),
    new: () => 'can now decide',
    option: () => 'can now also choose',
    gone: (who) => `no longer decide${ONE.test(who) ? 's' : ''}`,
    optiongone: () => 'can no longer choose',
};

const OPENING = 'Omar owns the farm, Kira owns the workshop, and the mayor would like to get rich. These are three of the decisions that people have to make this season.';

type Last = { text: string; list: Change[]; more: number; quiet?: string };

export default function VillageBuilder() {
    const [v, setV] = useState<Village>(START);
    const [A, setA] = useState<any>(null);
    const [failed, setFailed] = useState(false);
    const [last, setLast] = useState<Last | null>(null);
    const [icons, setIcons] = useState<Record<string, string | null>>({});
    const canvas = useRef<HTMLCanvasElement>(null);
    const scene = useRef<VillageScene | null>(null);
    const total = useMemo(countVillages, []);

    useEffect(() => {
        let gone = false;
        let watch: IntersectionObserver | undefined;
        let size: ResizeObserver | undefined;
        loadAll().then(
            (kit) => {
                if (gone || !canvas.current) return;
                const s = new VillageScene(canvas.current, matchMedia('(prefers-reduced-motion: reduce)').matches);
                scene.current = s;
                s.set(START);
                setIcons(Object.fromEntries(PIECES.map((p) => [p.id, icon(p.id)])));
                watch = new IntersectionObserver((e) => s.play(e[e.length - 1].isIntersecting), { rootMargin: '80px' });
                watch.observe(canvas.current);
                size = new ResizeObserver(() => s.resize());
                size.observe(canvas.current);
                setA(kit);
                setLast({ text: OPENING, list: today(kit, START), more: 0 });
            },
            () => !gone && setFailed(true),
        );
        return () => {
            gone = true;
            watch?.disconnect();
            size?.disconnect();
            scene.current?.stop();
        };
    }, []);

    function flip(changed: 'system' | 'ruler' | Piece, next: Village) {
        const to = tidy(next);
        if (!A) return;
        const { shown, more } = pick(changes(snapshot(A, v), snapshot(A, to)));
        setLast({ text: says(to, changed), list: shown, more, quiet: shown.length || changed === 'ruler' ? undefined : 'This doesn’t add or remove any decisions, but everyone hears about it, so they might decide differently.' });
        setV(to);
        scene.current?.set(to);
    }

    function shuffle() {
        if (!A) return;
        const any = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
        let to = v;
        while (to === v || JSON.stringify(to) === JSON.stringify(v)) {
            const x = { system: any(SYSTEMS).id, ruler: any(RULERS).id } as Village;
            PIECES.forEach((p) => (x[p.id] = Math.random() < 0.5));
            to = tidy(x);
        }
        setLast({ text: `That’s one of the ${total} villages you can build with these switches. These are three of the decisions in this one.`, list: today(A, to), more: 0 });
        setV(to);
        scene.current?.set(to);
    }

    if (failed) {
        return (
            <p style={{ margin: 0, color: INK }}>
                The village didn’t load here. You can switch the same rules on <a href="/aination/site/index.html#switchboard">AI Nation’s own page</a>.
            </p>
        );
    }

    const on = PIECES.filter((p) => v[p.id]).map((p) => p.label.toLowerCase());
    return (
        <div className="vb">
            <style dangerouslySetInnerHTML={{ __html: CSS }} />
            <div className="vb-top">
                <div className="vb-pic">
                    <canvas ref={canvas} role="img" aria-label={`A pixel art village with ${OWNER[v.system].join(' and ')}${on.length ? `, ${on.join(', ')}` : ''}.`} style={{ aspectRatio: `${W} / ${H}` }} />
                    {A && (
                        <>
                            <span className="vb-tag" style={{ left: '1.5%', top: '7%' }}>{OWNER[v.system][0]}</span>
                            <span className="vb-tag" style={{ right: '1.5%', top: '2%' }}>{OWNER[v.system][1]}</span>
                            {v.leaving && <span className="vb-tag vb-late" style={{ left: '21%', bottom: '4%' }}>← to the next valley</span>}
                            {v.income && <span className="vb-tag vb-late" style={{ left: '54%', top: '64.5%', translate: '-50%' }}>the robot fund</span>}
                        </>
                    )}
                    {!A && <span className="vb-wait">Loading the village…</span>}
                </div>
                <p className="vb-says" aria-live="polite">
                    {last ? last.text : OPENING}
                </p>
            </div>

            <div className="vb-sw">
                <div role="group" aria-label="Who owns the farm and the workshop?">
                    <b className="vb-h">Who owns the farm and the workshop?</b>
                    <div className="vb-pills">
                        {SYSTEMS.map((s) => (
                            <button key={s.id} type="button" aria-pressed={v.system === s.id} onClick={() => v.system !== s.id && flip('system', { ...v, system: s.id })}>{s.label}</button>
                        ))}
                    </div>
                </div>
                <div role="group" aria-label="What does the mayor want?">
                    <b className="vb-h">What does the mayor want?</b>
                    <div className="vb-pills">
                        {RULERS.map((r) => (
                            <button key={r.id} type="button" aria-pressed={v.ruler === r.id} onClick={() => v.ruler !== r.id && flip('ruler', { ...v, ruler: r.id })}>{r.label}</button>
                        ))}
                    </div>
                </div>
                <div role="group" aria-label="What else is there?">
                    <b className="vb-h">What else is there?</b>
                    {PIECES.map((p) => {
                        const no = blocked(v, p.id);
                        return (
                            <button key={p.id} type="button" role="switch" className="vb-row" aria-checked={v[p.id]} disabled={!!no} onClick={() => flip(p.id, { ...v, [p.id]: !v[p.id] })}>
                                <span className="vb-ic">{icons[p.id] && <img src={icons[p.id]!} alt="" />}</span>
                                <span className="vb-l">
                                    {p.label}
                                    {no && <small> ({no})</small>}
                                </span>
                                <span className="vb-t" aria-hidden="true" />
                            </button>
                        );
                    })}
                </div>
                <button type="button" className="vb-rand" onClick={shuffle}>Give me a random village</button>
            </div>

            <div className="vb-list">
                {last?.quiet && <p className="vb-dim">{last.quiet}</p>}
                {!!last?.list.length && (
                    <ul key={last.text}>
                        {last.list.map((c) => (
                            <li key={c.kind + c.who + c.text} className={c.kind === 'gone' || c.kind === 'optiongone' ? c.kind : undefined}>
                                <small>{c.who} {verb[c.kind](c.who)}</small>
                                <b>{c.text}</b>
                                <span>{c.options.map((o) => <i key={o}>{o}</i>)}</span>
                            </li>
                        ))}
                    </ul>
                )}
                {!!last?.more && <p className="vb-dim">And {last.more} other decisions change too, because this rule affects almost everything.</p>}
            </div>
        </div>
    );
}

const CSS = `
.vb{display:grid;grid-template-columns:minmax(0,1.85fr) minmax(270px,1fr);grid-template-areas:'pic sw' 'says sw' 'list sw';grid-template-rows:auto auto 1fr;gap:14px 26px;color:${INK};font-size:15px;line-height:1.45}
.vb p{margin:0}
.vb-top{display:contents}
.cs-demo:has(.vb){overflow:clip}
.vb-pic{grid-area:pic;position:relative;border-radius:14px;overflow:hidden;background:#86a660;border:3px solid ${INK}}
.vb-pic canvas{display:block;width:100%;height:auto}
.vb-tag{position:absolute;background:#fffdf5;border:2px solid ${INK};border-radius:7px;padding:1px 7px 2px;font-weight:700;font-size:13px;line-height:1.3;white-space:nowrap;pointer-events:none}
.vb-late{animation:vb-in .35s .45s both}
.vb-wait{position:absolute;inset:0;display:grid;place-items:center;font-weight:700}
.vb-sw{grid-area:sw;display:flex;flex-direction:column;gap:18px}
.vb-h{display:block;font-size:14px;margin-bottom:7px}
.vb-pills{display:flex;flex-wrap:wrap;gap:6px}
.vb-pills button,.vb-rand{font:600 14px/1.2 inherit;font-family:inherit;color:${INK};background:#fff;border:2px solid ${INK};border-radius:999px;padding:7px 13px;min-height:38px;cursor:pointer}
.vb-pills button[aria-pressed=true]{background:${INK};color:#fff}
.vb-rand{align-self:flex-start;border-style:dashed}
.vb-row{display:flex;align-items:center;gap:11px;width:100%;min-height:46px;padding:4px 0;background:none;border:0;border-top:1px solid #e6dfcc;font:600 15px/1.25 inherit;font-family:inherit;color:${INK};text-align:left;cursor:pointer}
.vb-row small{font-weight:400;font-size:13px;color:#6f6753}
.vb-row:disabled{cursor:default;color:#8a8270}
.vb-row:disabled .vb-ic,.vb-row:disabled .vb-t{opacity:.45}
.vb-ic{flex:0 0 36px;height:36px;display:grid;place-items:center}
.vb-ic img{max-width:32px;max-height:34px;image-rendering:pixelated;margin:0;width:auto;height:auto}
.vb-l{flex:1 1 0;min-width:0}
.vb-t{flex:0 0 46px;height:26px;border-radius:99px;border:2px solid ${INK};background:#e9e3d2;position:relative;transition:background .15s}
.vb-t::after{content:'';position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:${INK};transition:transform .18s}
.vb-row[aria-checked=true] .vb-t{background:${GREEN}}
.vb-row[aria-checked=true] .vb-t::after{transform:translateX(20px);background:#fff}
.vb button:focus-visible{outline:3px solid ${ACCENT};outline-offset:2px}
.vb-says{grid-area:says;font-size:17px;min-height:3em}
.vb-list{grid-area:list;min-height:150px}
.vb-dim{color:#6f6753;font-size:14px}
.vb-list ul{list-style:none;margin:0 0 9px;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.vb-list li{margin:0;background:#eef3e2;border-radius:10px;padding:9px 12px 10px;font-size:14px;line-height:1.35;animation:vb-in .3s both}
.vb-list li small{display:block;font-size:13px;font-weight:700;color:#3b6e31;margin-bottom:2px}
.vb-list li b{display:block;margin-bottom:6px}
.vb-list li i{display:inline-block;font-style:normal;font-size:13px;background:#fff;border:1px solid #c5d3b0;border-radius:7px;padding:3px 8px;margin:0 5px 5px 0}
.vb-list li.gone,.vb-list li.optiongone{background:#f5efe4}
.vb-list li.gone small,.vb-list li.optiongone small{color:#93452f}
.vb-list li.gone b,.vb-list li.gone i,.vb-list li.optiongone i{color:#7d7462;text-decoration:line-through}
.vb-list li.gone i,.vb-list li.optiongone i{border-color:#ddd2bd}
@keyframes vb-in{from{opacity:0;transform:translateY(6px)}}
@media(max-width:700px){.vb{display:flex;flex-direction:column;gap:12px}.vb-top{display:block;z-index:2;background:#fff;margin:-6px -6px 0;padding:6px 6px 8px;border-bottom:1px solid #e6dfcc}.vb-says{font-size:15px;line-height:1.4;margin-top:10px!important}.vb-list{min-height:0}}
@media(max-width:480px) and (min-height:600px),(max-width:700px) and (min-height:900px){.vb-top{position:sticky;top:60px}}
@media(max-width:560px){.vb-says{font-size:14.5px;min-height:7em}.vb-tag{font-size:10.5px;padding:0 5px 1px;border-width:1.5px;border-radius:5px}.vb-list ul{grid-template-columns:minmax(0,1fr)}.vb-row{min-height:44px}}
@media(min-width:701px) and (max-width:900px){.vb{gap:12px 18px}.vb-tag{font-size:11px;padding:0 5px 1px}.vb-list ul{grid-template-columns:minmax(0,1fr)}}
@media(prefers-reduced-motion:reduce){.vb-late,.vb-list li{animation:none}.vb-t,.vb-t::after{transition:none}}
`;
