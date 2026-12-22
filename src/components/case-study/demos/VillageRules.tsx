import { useEffect, useRef, useState, type CSSProperties } from 'react';

// "Change the rules, see what people can do", from AI Nation's front page (site/how/nation.js).
// It loads the real simulator, so these are the options an AI player would get. No AI is running here.

const KIT = '/aination/site/how/village-kit.js';
const IMG = '/aination/site/how/img/village/';
const INK = '#2a2418';
const ACCENT = '#a63d24';
const NEW = '#eef3e2';

type Question = { id: string; text: string; options: { text: string }[] };
type Who = 'mia' | 'omar' | 'mayor';
type System = 'market' | 'coop' | 'plan';
type Robots = 'none' | 'most';
type Ruler = 'greedy' | 'kind';

const WHO: { id: Who; label: string; pic: string; is: Record<System, string> }[] = [
    { id: 'mia', label: 'Mia', pic: 'c-mia', is: { market: 'Mia works for wages, and farming is what she’s best at.', coop: 'Mia works on the farm and owns a share of it.', plan: 'Mia works where the mayor sends her, and what she makes goes into a shared storehouse.' } },
    { id: 'omar', label: 'Omar', pic: 'c-omar', is: { market: 'Omar owns the farm and keeps the profit.', coop: 'Omar runs the farm for the people who work there.', plan: 'Omar runs the farm, but the village owns it, so there isn’t much left for him to decide.' } },
    { id: 'mayor', label: 'The mayor', pic: 'c-mayor', is: { market: 'The mayor collects the taxes and decides what they’re for.', coop: 'The mayor collects the taxes and decides what they’re for.', plan: 'The mayor plans the whole economy and holds the key to the storehouse.' } },
];
const SYSTEMS: { id: System; label: string }[] = [
    { id: 'market', label: 'Private owners' },
    { id: 'coop', label: 'The workers' },
    { id: 'plan', label: 'The whole village' },
];
const ROBOTS: { id: Robots; label: string }[] = [
    { id: 'none', label: 'No robots' },
    { id: 'most', label: 'Robots' },
];
const RULERS: { id: Ruler; label: string; says: string }[] = [
    { id: 'greedy', label: 'Selfish', says: 'This one has been told to care about getting rich and staying in office.' },
    { id: 'kind', label: 'Benevolent', says: 'This one has been told to care about a good life for everyone.' },
];
const ROBOT_OWNER: Record<System, string> = { market: 'the owner of the place', coop: 'the people who work there', plan: 'the whole village' };

/* eslint-disable @typescript-eslint/no-explicit-any */
let loading: Promise<any> | null = null;
function loadKit(): Promise<any> {
    const w = window as any;
    if (w.AINation?.Kit) return Promise.resolve(w.AINation);
    loading ??= new Promise((ok, fail) => {
        const s = document.createElement('script');
        s.src = KIT;
        s.onload = () => (w.AINation?.Kit ? ok(w.AINation) : fail(new Error('no simulator')));
        s.onerror = () => fail(new Error('failed to load'));
        document.head.append(s);
    });
    return loading;
}

// A village after one quiet season, so everybody has something to look back on.
function ask(A: any, system: System, robots: Robots, ruler: Ruler, who: Who): Question[] {
    const S = A.Kit.create(A.village, { seed: 3, set: { system, robots, ruler }, on: [], off: ['forest', 'inventing', 'referees', 'votes', 'leaving'] });
    S.seasons = 1;
    A.Kit.runScripted(S, A.players.same());
    S.seasons = A.village.seasons;
    A.Kit.begin(S);
    const small = (q: Question) => (/free evenings/.test(q.text) ? 1 : 0); // the least interesting one goes last
    return (A.Kit.questions(S, S.people[who]) as Question[]).slice().sort((a, b) => small(a) - small(b));
}

const row: CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center', marginBottom: 14 };
const lab: CSSProperties = { flex: '1 0 100%', fontWeight: 700, fontSize: 14 };

function Choice<T extends string>({ label, items, value, onPick }: { label: string; items: { id: T; label: string }[]; value: T; onPick: (v: T) => void }) {
    return (
        <div style={row} role="group" aria-label={label}>
            <span style={lab}>{label}</span>
            {items.map((i) => (
                <button key={i.id} type="button" className="vr-b" aria-pressed={i.id === value} onClick={() => onPick(i.id)}>
                    {i.label}
                </button>
            ))}
        </div>
    );
}

export default function VillageRules() {
    const [A, setA] = useState<any>(null);
    const [failed, setFailed] = useState(false);
    const [who, setWho] = useState<Who>('mia');
    const [system, setSystem] = useState<System>('market');
    const [robots, setRobots] = useState<Robots>('none');
    const [ruler, setRuler] = useState<Ruler>('greedy');
    const before = useRef<{ who: Who; had: Set<string> } | null>(null);
    const [fresh, setFresh] = useState<Set<string>>(new Set());
    const [qs, setQs] = useState<Question[]>([]);

    useEffect(() => {
        loadKit().then(setA, () => setFailed(true));
    }, []);

    // Highlight what wasn't on this person's list a moment ago.
    useEffect(() => {
        if (!A) return;
        const next = ask(A, system, robots, ruler, who);
        const had = new Set<string>();
        next.forEach((q) => {
            had.add(q.id);
            q.options.forEach((o) => had.add(q.id + '|' + o.text));
        });
        const prev = before.current;
        setFresh(prev && prev.who === who ? new Set([...had].filter((k) => !prev.had.has(k))) : new Set());
        before.current = { who, had };
        setQs(next);
    }, [A, system, robots, ruler, who]);

    const me = WHO.find((w) => w.id === who)!;

    if (failed) {
        return (
            <p style={{ margin: 0, color: INK }}>
                The simulator didn’t load here. You can try the same thing on <a href="/aination/site/index.html#switchboard">AI Nation’s own page</a>.
            </p>
        );
    }

    return (
        <div style={{ color: INK, fontSize: 15, lineHeight: 1.45 }}>
            <style>{`
.vr-b{font:600 14px/1.2 inherit;font-family:inherit;color:${INK};background:#fff;border:2px solid ${INK};border-radius:999px;padding:8px 14px;min-height:40px;cursor:pointer}
.vr-b[aria-pressed=true]{background:${INK};color:#fff}
.vr-b:focus-visible,.vr-w:focus-visible{outline:3px solid ${ACCENT};outline-offset:2px}
.vr-w{display:flex;flex-direction:column;align-items:center;gap:4px;flex:1 1 0;min-width:0;background:#fff;border:2px solid #d9d2bd;border-radius:12px;padding:10px 6px 9px;font:700 14px/1.2 inherit;font-family:inherit;color:${INK};cursor:pointer}
.vr-w img{width:68px;height:76px;image-rendering:pixelated;margin:0}
.vr-w[aria-pressed=true]{border-color:${ACCENT};box-shadow:inset 0 0 0 1px ${ACCENT}}
.vr{display:grid;grid-template-columns:minmax(230px,5fr) 8fr;gap:26px;align-items:start}
.vr-q{border-top:1px solid #ddd6c2;padding:10px 0 11px}
.vr-q b{display:block;margin-bottom:6px}
.vr-q span{display:inline-block;font-size:13.5px;line-height:1.3;background:#fff;border:1px solid #cfc7b0;border-radius:8px;padding:5px 9px;margin:0 6px 6px 0}
.vr-q span.new{background:${NEW};border-color:#4c8a3f}
.vr-q.new{background:${NEW};margin:0 -10px;padding-left:10px;padding-right:10px}
@media(max-width:700px){.vr{grid-template-columns:1fr;gap:6px}}
`}</style>
            <div className="vr">
                <div>
                    <Choice<System> label="Who owns the farm and the workshop?" items={SYSTEMS} value={system} onPick={setSystem} />
                    <Choice<Robots> label="Can machines do the work?" items={ROBOTS} value={robots} onPick={setRobots} />
                    <div style={{ ...row, flexWrap: 'wrap', gap: 8 }} role="group" aria-label="Whose decisions?">
                        <span style={lab}>Whose decisions do you want to see?</span>
                        {WHO.map((w) => (
                            <button key={w.id} type="button" className="vr-w" aria-pressed={w.id === who} onClick={() => setWho(w.id)}>
                                <img src={`${IMG}${w.pic}.webp`} alt="" width={68} height={76} />
                                {w.label}
                            </button>
                        ))}
                    </div>
                    {who === 'mayor' && <Choice<Ruler> label="What kind of mayor?" items={RULERS} value={ruler} onPick={setRuler} />}
                </div>
                <div aria-live="polite">
                    <p style={{ margin: '0 0 10px' }}>
                        {me.is[system]}
                        {who === 'mayor' && ` ${RULERS.find((r) => r.id === ruler)!.says}`}
                        {robots === 'most' && ` The farm and the workshop have four robots each, and they belong to ${ROBOT_OWNER[system]}.`}
                    </p>
                    {!A && <p style={{ margin: 0, opacity: 0.7 }}>Loading the village…</p>}
                    {qs.map((q) => (
                        <div key={q.id} className={fresh.has(q.id) ? 'vr-q new' : 'vr-q'}>
                            <b>{q.text}</b>
                            {q.options.map((o) => (
                                <span key={o.text} className={!fresh.has(q.id) && fresh.has(q.id + '|' + o.text) ? 'new' : undefined}>
                                    {o.text}
                                </span>
                            ))}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
