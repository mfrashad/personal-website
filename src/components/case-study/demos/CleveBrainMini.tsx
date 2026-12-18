import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

// A tiny copy of Cleve's "brain": the AI files notes into folders and links them,
// and clicking a note lights up what it links to.
// Titles, folders, summaries and links come from my April 2026 second-brain demo videos
// (Cleve building notes out of my blog and profile). No network calls.

type Folder = 'life' | 'phil' | 'places' | 'ref';
interface N {
    id: string;
    title: string;
    folder: Folder;
    x: number;
    y: number;
    text?: string;
    tags?: string[];
    hub?: boolean;
}

const COLORS: Record<Folder, string> = { life: '#4fd1c5', phil: '#a594f9', places: '#5fd39a', ref: '#8a8780' };
const FOLDER_NAME: Record<Folder, string> = { life: 'Life', phil: 'Philosophies', places: 'Places', ref: 'Mentioned' };

const NODES: N[] = [
    { id: 'life', title: 'Life', folder: 'life', x: 150, y: 120, hub: true },
    { id: 'phil', title: 'Philosophies', folder: 'phil', x: 480, y: 125, hub: true },
    { id: 'places', title: 'Places', folder: 'places', x: 430, y: 370, hub: true },

    { id: 'bucket', title: 'Bucket List Phase', folder: 'life', x: 265, y: 300, text: '“Bucket List Phase: Practicing Bias for Action in Adventures” is a blog post published by Rashad on 2024-01-15. The essay defining the Bucket List Phase: the deliberate accumulation of experiences.' },
    { id: 'chaotic', title: 'Chaotic Passionate vs Disciplined', folder: 'life', x: 70, y: 55, text: 'A blog post published by Rashad on 2024-01-17. An essay examining the tension between passionate, chaotic bursts of activity and sustained disciplined practice.' },
    { id: 'heavy', title: 'Heavy Lifts and Slow Burns', folder: 'life', x: 235, y: 45, text: 'A blog post published by Rashad on 2024-01-17. A framework distinguishing short-term efforts from long-term compounding work.' },
    { id: 'context', title: 'Notice the Context-Dependence of Your Habit', folder: 'life', x: 60, y: 190, text: 'A blog post published by Rashad on 2024-01-20. An essay on how habits are triggered by context rather than willpower, and the importance of environmental design.' },
    { id: 'social', title: 'On Social Needs and Loneliness', folder: 'life', x: 215, y: 200, text: 'A blog post published by Rashad on 2024-01-19. An essay on social isolation, the difference between loneliness and solitude, and the relationship between introversion and social need.' },

    { id: 'brr', title: 'Be Relentlessly Resourceful', folder: 'phil', x: 470, y: 30, text: 'One of Rashad’s favorite intellectual concepts. Paul Graham’s advice for startup founders.', tags: ['entrepreneurship', 'persistence', 'problem-solving'] },
    { id: 'ea', title: 'Effective Altruism', folder: 'phil', x: 585, y: 70, text: 'One of Rashad’s favorite intellectual concepts. Use evidence and reason to do the most good possible.', tags: ['philosophy', 'impact', 'rationality'] },
    { id: 'gam', title: 'Gamification', folder: 'phil', x: 375, y: 55, text: 'Apply game design elements to non-game contexts. A framework Rashad applies to productivity and learning, using points, streaks, levels and rewards.', tags: ['productivity', 'motivation', 'design'] },
    { id: 'qs', title: 'Quantified Self', folder: 'phil', x: 355, y: 150, text: 'Track and measure personal data, then use the metrics to gain insight and drive improvement.' },
    { id: 'stoic', title: 'Stoicism', folder: 'phil', x: 600, y: 175, text: 'Focus on what you can control, accept what you cannot.' },
    { id: 'sal', title: 'Surface Area of Luck', folder: 'phil', x: 470, y: 230, text: 'Increase your chances by doing and sharing more. Luck scales with how much you do, ship and share publicly.' },

    { id: 'cebu', title: 'Philippines (Cebu)', folder: 'places', x: 545, y: 330, text: 'The site of Rashad’s most significant diving experiences: the Moalboal sardine run and the Oslob whale shark dives. He described the sardine run as an “endless tornado of silver.”' },
    { id: 'thai', title: 'Thailand', folder: 'places', x: 315, y: 420, text: 'The location of Rashad’s tandem skydive, and a diving visit to Pattaya.' },

    { id: 'medium', title: 'Technical Blog (Medium)', folder: 'ref', x: 95, y: 290 },
    { id: 'lip', title: 'Learning in Public', folder: 'ref', x: 310, y: 120 },
    { id: 'dgb', title: 'Doing Good Better', folder: 'ref', x: 640, y: 120 },
    { id: 'diving', title: 'Diving', folder: 'ref', x: 640, y: 400 },
    { id: 'career', title: 'Career 2021–2024', folder: 'ref', x: 615, y: 260 },
    { id: 'japan', title: 'Japan', folder: 'ref', x: 545, y: 445 },
];

// Links seen in the demo (in-text links and graph edges), on top of folder membership.
const LINKS: [string, string][] = [
    ['heavy', 'lip'], ['heavy', 'medium'],
    ['chaotic', 'medium'], ['context', 'medium'], ['social', 'medium'], ['bucket', 'medium'],
    ['ea', 'stoic'], ['ea', 'dgb'],
    ['sal', 'lip'], ['sal', 'brr'],
    ['cebu', 'diving'], ['cebu', 'bucket'], ['cebu', 'career'], ['cebu', 'japan'],
    ['thai', 'bucket'], ['thai', 'diving'],
];

// The order Cleve filed them in the video: Life first, then Philosophies, then Places.
const ORDER = ['bucket', 'chaotic', 'heavy', 'context', 'social', 'brr', 'ea', 'gam', 'qs', 'stoic', 'sal', 'cebu', 'thai'];

const byId = Object.fromEntries(NODES.map((n) => [n.id, n])) as Record<string, N>;
const HUB_OF: Record<Folder, string | null> = { life: 'life', phil: 'phil', places: 'places', ref: null };

const BG = '#1b1a18';
const PANEL = '#24221f';
const INK = '#ece8e1';
const MUTED = '#9b968c';
const YELLOW = '#fbc627';

export default function CleveBrainMini() {
    const [built, setBuilt] = useState(0); // how many of ORDER exist
    const [playing, setPlaying] = useState(false);
    const [selected, setSelected] = useState<string | null>(null);
    const [visible, setVisible] = useState(false);
    const [wide, setWide] = useState(true);
    const started = useRef(false);
    const root = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = root.current;
        if (!el) return;
        const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.25 });
        io.observe(el);
        const ro = new ResizeObserver(() => setWide(el.clientWidth >= 720));
        ro.observe(el);
        return () => {
            io.disconnect();
            ro.disconnect();
        };
    }, []);

    // Start the build the first time the demo scrolls into view.
    useEffect(() => {
        if (visible && !started.current) {
            started.current = true;
            setPlaying(true);
        }
    }, [visible]);

    // One note every 750 ms, paused while off-screen.
    useEffect(() => {
        if (!playing || !visible) return;
        if (built >= ORDER.length) {
            setPlaying(false);
            return;
        }
        const t = setTimeout(() => setBuilt((b) => b + 1), built === 0 ? 400 : 750);
        return () => clearTimeout(t);
    }, [playing, visible, built]);

    const existing = useMemo(() => {
        const made = new Set(ORDER.slice(0, built));
        const s = new Set<string>(['life', 'phil', 'places']);
        made.forEach((id) => s.add(id));
        LINKS.forEach(([a, b]) => {
            if (made.has(a)) s.add(b);
            if (made.has(b)) s.add(a);
        });
        return s;
    }, [built]);

    const edges = useMemo(() => {
        const out: [string, string][] = [];
        NODES.forEach((n) => {
            const hub = HUB_OF[n.folder];
            if (!n.hub && hub && existing.has(n.id)) out.push([n.id, hub]);
        });
        LINKS.forEach(([a, b]) => {
            if (existing.has(a) && existing.has(b)) out.push([a, b]);
        });
        return out;
    }, [existing]);

    const neighbours = useMemo(() => {
        if (!selected) return new Set<string>();
        const s = new Set<string>();
        edges.forEach(([a, b]) => {
            if (a === selected) s.add(b);
            if (b === selected) s.add(a);
        });
        return s;
    }, [selected, edges]);

    const current = built < ORDER.length && playing ? ORDER[built] : null;
    const sel = selected ? byId[selected] : null;

    const restart = () => {
        setSelected(null);
        setBuilt(0);
        setPlaying(true);
    };
    const finish = () => {
        setBuilt(ORDER.length);
        setPlaying(false);
    };

    const mentionedBy = (id: string) => edges.filter(([a, b]) => a === id || b === id).map(([a, b]) => (a === id ? b : a));

    const chip = (id: string): CSSProperties => ({
        font: 'inherit',
        border: `1px solid ${COLORS[byId[id].folder]}66`,
        background: '#2d2a26',
        color: INK,
        borderRadius: 999,
        padding: '4px 10px',
        fontSize: 12.5,
        cursor: 'pointer',
        lineHeight: 1.3,
    });

    const btn: CSSProperties = {
        font: 'inherit',
        background: '#2f2c28',
        color: INK,
        border: '1px solid #3d3933',
        borderRadius: 8,
        padding: '7px 12px',
        fontSize: 13,
        cursor: 'pointer',
    };

    const log = ORDER.slice(0, Math.min(built + (current ? 1 : 0), ORDER.length));

    return (
        <div ref={root} style={{ background: BG, color: INK, borderRadius: 10, padding: wide ? 16 : 10, fontSize: 14, lineHeight: 1.45 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <span style={{ fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 18, height: 14, borderRadius: 7, background: YELLOW, display: 'inline-block', position: 'relative' }} aria-hidden>
                        <i style={{ position: 'absolute', left: 4, top: 4, width: 4, height: 4, borderRadius: 4, background: BG }} />
                        <i style={{ position: 'absolute', right: 4, top: 4, width: 4, height: 4, borderRadius: 4, background: BG }} />
                    </span>
                    Rashad’s Space
                </span>
                <span style={{ color: MUTED, fontSize: 12.5 }}>{built}/{ORDER.length} notes filed</span>
                <span style={{ flex: 1 }} />
                <button type="button" style={btn} onClick={restart}>↺ Build again</button>
                {built < ORDER.length && (
                    <button type="button" style={btn} onClick={finish}>Skip to the end</button>
                )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: wide ? 'minmax(0, 1.55fr) minmax(0, 1fr)' : '1fr', gap: 12 }}>
                <div style={{ background: PANEL, borderRadius: 8, position: 'relative', overflow: 'hidden' }}>
                    <svg viewBox="0 0 700 470" style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label="Graph of notes linked by folder and by mention">
                        {edges.map(([a, b]) => {
                            const A = byId[a];
                            const B = byId[b];
                            const lit = selected && (a === selected || b === selected);
                            return (
                                <line
                                    key={a + b}
                                    x1={A.x} y1={A.y} x2={B.x} y2={B.y}
                                    stroke={lit ? '#f3efe7' : '#5a554d'}
                                    strokeWidth={lit ? 2 : 1}
                                    opacity={selected && !lit ? 0.25 : 0.8}
                                />
                            );
                        })}
                        {NODES.filter((n) => existing.has(n.id)).map((n) => {
                            const isSel = n.id === selected;
                            const near = neighbours.has(n.id);
                            const dim = selected && !isSel && !near;
                            const r = n.hub ? 26 : n.folder === 'ref' ? 9 : 13;
                            const isNew = n.id === ORDER[built - 1] && playing;
                            const showLabel = n.hub || isSel || near || (wide && !selected) || (!wide && !selected && n.folder !== 'ref');
                            const anchor = n.x > 560 ? 'end' : n.x < 120 ? 'start' : 'middle';
                            const label = n.title.length > 26 && !isSel ? n.title.slice(0, 24) + '…' : n.title;
                            return (
                                <g
                                    key={n.id}
                                    onClick={() => setSelected(isSel ? null : n.id)}
                                    style={{ cursor: 'pointer', opacity: dim ? 0.22 : 1, transition: 'opacity .25s' }}
                                >
                                    <circle cx={n.x} cy={n.y} r={r + 14} fill="transparent" />
                                    <circle
                                        cx={n.x} cy={n.y} r={r}
                                        fill={COLORS[n.folder]}
                                        fillOpacity={n.folder === 'ref' ? 0.55 : 0.9}
                                        stroke={isSel ? '#fff' : isNew ? YELLOW : 'none'}
                                        strokeWidth={3}
                                    >
                                        {isNew && <animate attributeName="r" from="2" to={r} dur="0.35s" />}
                                    </circle>
                                    {showLabel && (
                                        <text
                                            x={n.x} y={n.y + r + (wide ? 15 : 19)}
                                            textAnchor={anchor}
                                            fill={isSel ? '#fff' : '#d8d3ca'}
                                            fontSize={n.hub ? (wide ? 17 : 24) : wide ? 12.5 : 19}
                                            fontWeight={n.hub || isSel ? 600 : 400}
                                            style={{ pointerEvents: 'none', paintOrder: 'stroke', stroke: PANEL, strokeWidth: 4 }}
                                        >
                                            {label}
                                        </text>
                                    )}
                                </g>
                            );
                        })}
                    </svg>
                    {!selected && built >= 3 && (
                        <div style={{ position: 'absolute', left: 10, bottom: 8, fontSize: 12, color: MUTED }}>Tap a dot to open the note</div>
                    )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
                    <div style={{ background: PANEL, borderRadius: 8, padding: 14, minHeight: wide ? 220 : 0 }}>
                        {sel ? (
                            <>
                                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                                    <span style={{ fontSize: 11.5, padding: '2px 8px', borderRadius: 6, background: COLORS[sel.folder] + '33', color: COLORS[sel.folder] }}>
                                        {sel.hub ? 'Folder' : FOLDER_NAME[sel.folder]}
                                    </span>
                                </div>
                                <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 6 }}>{sel.title}</div>
                                {sel.text && <p style={{ margin: '0 0 8px', color: '#cfcac1' }}>{sel.text}</p>}
                                {!sel.text && !sel.hub && <p style={{ margin: '0 0 8px', color: MUTED }}>Already in the brain. These new notes link to it:</p>}
                                {sel.hub && <p style={{ margin: '0 0 8px', color: MUTED }}>Cleve filed these notes here:</p>}
                                {sel.tags && (
                                    <p style={{ margin: '0 0 8px', fontSize: 13 }}>
                                        <b>Tags:</b> <span style={{ color: '#cfcac1' }}>{sel.tags.join(', ')}</span>
                                    </p>
                                )}
                                {!sel.hub && sel.text && <div style={{ fontSize: 12, color: MUTED, margin: '4px 0 6px' }}>Linked notes</div>}
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                    {mentionedBy(sel.id).map((id) => (
                                        <button type="button" key={id} style={chip(id)} onClick={() => setSelected(id)}>
                                            {byId[id].title}
                                        </button>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <div style={{ color: MUTED }}>
                                <div style={{ fontSize: 16, color: INK, fontWeight: 600, marginBottom: 6 }}>No note open</div>
                                Cleve is reading my blog and profile, writing a note for each idea, filing it in a folder and linking it to what’s already there. Tap any dot to read it.
                            </div>
                        )}
                    </div>

                    <div style={{ background: PANEL, borderRadius: 8, padding: '10px 12px', fontSize: 12.5 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6, color: MUTED }}>
                            <b style={{ color: INK }}>Cleve</b> {current ? 'Tinkering…' : built >= ORDER.length ? 'Done' : 'Waiting'}
                        </div>
                        <div style={{ maxHeight: wide ? 150 : 96, overflow: 'hidden', display: 'flex', flexDirection: 'column-reverse' }}>
                            <div>
                                {log.map((id) => (
                                    <div key={id} style={{ display: 'flex', gap: 7, alignItems: 'baseline', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        <span style={{ width: 7, height: 7, borderRadius: 7, flex: 'none', background: id === current ? YELLOW : '#4ade80', display: 'inline-block' }} />
                                        <b style={{ fontWeight: 600 }}>Create Note</b>
                                        <span style={{ color: MUTED, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                            {byId[id].title} in {FOLDER_NAME[byId[id].folder]}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
