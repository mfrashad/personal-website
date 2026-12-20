import { useEffect, useMemo, useState } from 'react';

// A toy LinkedIn Unwrapped, in the look of the 2024 report. Type a name, press Unwrap, and it walks
// through the same steps the real pipeline ran, then shows the report as slides.
// Everything here is made up on the page: nothing is fetched and no AI is called.

const C = { bg: '#1b1236', card: '#271a4d', line: 'rgba(255,255,255,.12)', yellow: '#f6c445', pink: '#e2479b', purple: '#8f5cf6', orange: '#f0862a', text: '#f3efff', dim: 'rgba(243,239,255,.62)' };
const PIX = [C.yellow, C.pink, C.purple, C.orange, '#fff', '#3a2a6b', '#3a2a6b', '#3a2a6b'];

function rng(seed: number) {
    let s = seed >>> 0;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
function seedOf(str: string) {
    let h = 2166136261;
    for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return h >>> 0;
}
const titleCase = (s: string) => s.replace(/[-_.]+/g, ' ').trim().replace(/\b\w/g, (c) => c.toUpperCase()) || 'You';

const STEPS = ['Fetching the profile', 'Reading every post from 2024', 'Counting reactions, streaks and buddies', 'AI writes your persona, lessons and letter', 'Saving your report at its own link'];
const POSTS = ['What I learned shipping in five days', 'Why I quit my second job', '12 things nobody tells new managers', 'Our team just turned three', 'A thread on pricing mistakes', 'How I plan my week'];
const BUDDIES = ['Aisha R.', 'Wei Jie T.', 'Priya N.', 'Daniel O.', 'Nurul H.', 'Marcus L.'];
const PERSONAS = [
    { name: 'The Builder', emoji: '🛠️', text: 'You post what you are making, while you make it. People follow along for the progress.' },
    { name: 'The Teacher', emoji: '📚', text: 'You turn what you learn into lists and lessons that others save for later.' },
    { name: 'The Empath', emoji: '💛', text: 'You write about people and feelings, and your comments read like a group chat.' }
];
const MEMORIES = ['Started a new role', 'Spoke at a meetup', 'Launched a side project', 'Hit 5,000 followers', 'Hired the first teammate', 'Took a week off, finally'];
const LESSONS = ['Ship before it feels ready', 'Ask for the intro', 'Write the way you talk', 'Small teams move faster', 'Consistency beats virality', 'Say thank you in public'];

function Pixels({ seed, rows = 2 }: { seed: number; rows?: number }) {
    const r = rng(seed);
    return (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(16, 1fr)', gap: 2, marginBottom: 10 }} aria-hidden="true">
            {Array.from({ length: 16 * rows }, (_, i) => (
                <i key={i} style={{ aspectRatio: '1', background: PIX[Math.floor(r() * PIX.length)], borderRadius: 1, opacity: 0.9 }} />
            ))}
        </div>
    );
}

function Heatmap({ seed }: { seed: number }) {
    const r = rng(seed + 7);
    const cols = 52;
    return (
        <div style={{ background: 'rgba(255,255,255,.05)', border: `1px solid ${C.line}`, borderRadius: 8, padding: 8 }}>
            <div style={{ fontSize: 9.5, color: C.dim, textAlign: 'center', marginBottom: 5 }}>2024 Content Snapshot</div>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gridAutoFlow: 'column', gridTemplateRows: 'repeat(5, 1fr)', gap: 1.5 }} aria-hidden="true">
                {Array.from({ length: cols * 5 }, (_, i) => {
                    const v = r();
                    const bg = v > 0.93 ? C.pink : v > 0.86 ? C.yellow : v > 0.78 ? C.orange : '#33255f';
                    return <i key={i} style={{ aspectRatio: '1', background: bg, borderRadius: 1 }} />;
                })}
            </div>
        </div>
    );
}

function Slide({ title, sub, seed, children }: { title: string; sub?: string; seed: number; children: React.ReactNode }) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <Pixels seed={seed} />
            <div style={{ fontFamily: "'Poppins', system-ui, sans-serif", fontWeight: 800, fontSize: title === '2024' ? 46 : 21, lineHeight: 1.15, textAlign: 'center' }}>{title}</div>
            {sub && <div style={{ fontSize: 11.5, color: C.dim, textAlign: 'center', marginTop: 4 }}>{sub}</div>}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 7, marginTop: 10 }}>{children}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, color: C.dim, marginTop: 8 }}>
                <span>🌙</span>
                <span>cleve.ai/unwrapped</span>
            </div>
        </div>
    );
}

const row = { display: 'flex', alignItems: 'center', gap: 9, background: 'rgba(255,255,255,.06)', border: `1px solid ${C.line}`, borderRadius: 8, padding: '7px 9px', fontSize: 12.5 } as const;

export default function UnwrapMini() {
    const [handle, setHandle] = useState('your-name');
    const [phase, setPhase] = useState<'idle' | 'running' | 'done'>('idle');
    const [step, setStep] = useState(0);
    const [slide, setSlide] = useState(0);

    const seed = useMemo(() => seedOf(handle.toLowerCase()), [handle]);
    const name = titleCase(handle);
    const data = useMemo(() => {
        const r = rng(seed);
        const pick = <T,>(arr: T[], n: number) => [...arr].sort(() => r() - 0.5).slice(0, n);
        const posts = 40 + Math.floor(r() * 90);
        return {
            posts,
            reactions: posts * (40 + Math.floor(r() * 80)),
            comments: posts * (6 + Math.floor(r() * 12)),
            top: pick(POSTS, 3),
            buddies: pick(BUDDIES, 6),
            persona: PERSONAS[Math.floor(r() * PERSONAS.length)],
            memories: pick(MEMORIES, 4).map((m, i) => [['Feb', 'Apr', 'Jul', 'Oct'][i], m]),
            lessons: pick(LESSONS, 4)
        };
    }, [seed]);

    useEffect(() => {
        if (phase !== 'running') return;
        if (step >= STEPS.length) {
            setPhase('done');
            return;
        }
        const t = setTimeout(() => setStep((s) => s + 1), step === 3 ? 1100 : 600);
        return () => clearTimeout(t);
    }, [phase, step]);

    const start = () => {
        setStep(0);
        setSlide(0);
        setPhase('running');
    };

    const slides = [
        <Slide key="c" title="2024" sub="LinkedIn Unwrapped" seed={seed + 1}>
            <div style={{ alignSelf: 'center', fontSize: 11, fontWeight: 700, padding: '3px 12px', borderRadius: 99, background: `linear-gradient(90deg, ${C.purple}, ${C.orange})` }}>Made with AI</div>
            <div style={{ textAlign: 'center', fontWeight: 700, fontSize: 14 }}>{name}</div>
            <Heatmap seed={seed} />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                {[['Posts', data.posts], ['Reactions', data.reactions], ['Comments', data.comments]].map(([k, v]) => (
                    <div key={k as string} style={{ ...row, flexDirection: 'column', gap: 0, padding: '6px 4px' }}>
                        <span style={{ fontSize: 10, color: C.dim }}>{k}</span>
                        <b style={{ fontSize: 17, fontFamily: "'Poppins', system-ui, sans-serif" }}>{(v as number).toLocaleString('en-US')}</b>
                    </div>
                ))}
            </div>
        </Slide>,
        <Slide key="t" title="Your top posts in 2024" sub="People loved these!" seed={seed + 2}>
            {data.top.map((p, i) => (
                <div key={p} style={row}><span style={{ fontSize: 18 }}>{['🥇', '🥈', '🥉'][i]}</span>{p}</div>
            ))}
        </Slide>,
        <Slide key="b" title="Your top LinkedIn buddies" sub="You owe all of them a drink!" seed={seed + 3}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
                {data.buddies.map((b, i) => (
                    <div key={b} style={{ ...row, padding: '6px 8px' }}>
                        <i style={{ width: 20, height: 20, borderRadius: 3, background: PIX[i % 4], flex: 'none', boxShadow: 'inset 4px -5px 0 rgba(0,0,0,.25)' }} />
                        {b}
                    </div>
                ))}
            </div>
        </Slide>,
        <Slide key="p" title="Your creator persona" seed={seed + 4}>
            <div style={{ textAlign: 'center', fontSize: 44 }}>{data.persona.emoji}</div>
            <div style={{ textAlign: 'center', fontWeight: 800, fontSize: 19, color: C.yellow, fontFamily: "'Poppins', system-ui, sans-serif" }}>{data.persona.name}</div>
            <div style={{ textAlign: 'center', fontSize: 12.5, color: C.dim, lineHeight: 1.45, padding: '0 6px' }}>{data.persona.text}</div>
        </Slide>,
        <Slide key="m" title="You've made a lot of memories this year" seed={seed + 5}>
            {data.memories.map(([m, t]) => (
                <div key={m} style={row}><b style={{ width: 30, color: C.yellow }}>{m}</b>{t}</div>
            ))}
        </Slide>,
        <Slide key="l" title="Your top 10 lessons from 2024" sub="Save this for later 😉" seed={seed + 6}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
                {data.lessons.map((l, i) => (
                    <div key={l} style={{ ...row, fontSize: 12 }}><span>{['💡', '🔥', '📈', '🤝'][i]}</span>{l}</div>
                ))}
            </div>
            <div style={{ textAlign: 'center', fontSize: 11, color: C.dim }}>+ 6 more</div>
        </Slide>,
        <Slide key="x" title="A letter for you" seed={seed + 8}>
            <div style={{ background: '#fbf3df', color: '#2a2140', borderRadius: 10, padding: '12px 13px', fontSize: 12.5, lineHeight: 1.5, border: `2px solid ${C.yellow}` }}>
                {name}, what a year it's been for you. ✨<br />
                You posted {data.posts} times, and {data.buddies[0]} showed up for almost all of them. Here's to more of that in 2025.
            </div>
            <div style={{ ...row, justifyContent: 'center', fontSize: 11.5, color: C.yellow, fontWeight: 700 }}>🔗 cleve.ai/unwrapped/{handle.toLowerCase() || 'you'}</div>
        </Slide>
    ];

    const btn = (on = true) => ({ border: 'none', borderRadius: 99, padding: '7px 14px', fontWeight: 800, fontSize: 13, cursor: on ? 'pointer' : 'default', fontFamily: 'inherit', background: on ? C.yellow : 'rgba(255,255,255,.12)', color: on ? '#1b1236' : C.dim }) as const;

    return (
        <div style={{ background: C.bg, color: C.text, borderRadius: 14, padding: 14, fontFamily: "'DM Sans', system-ui, sans-serif" }}>
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    start();
                }}
                style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}
            >
                <label style={{ flex: 1, minWidth: 200, display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,.08)', border: `1px solid ${C.line}`, borderRadius: 99, padding: '6px 12px', fontSize: 13 }}>
                    <span style={{ color: C.dim }}>linkedin.com/in/</span>
                    <input
                        value={handle}
                        maxLength={24}
                        onChange={(e) => setHandle(e.target.value.replace(/[^a-zA-Z0-9-_.]/g, ''))}
                        aria-label="A made-up profile name"
                        style={{ flex: 1, minWidth: 60, background: 'transparent', border: 'none', outline: 'none', color: C.text, fontSize: 13, fontFamily: 'inherit', fontWeight: 700 }}
                    />
                </label>
                <button type="submit" style={btn(phase !== 'running')} disabled={phase === 'running'}>
                    {phase === 'done' ? 'Unwrap again' : 'Unwrap 🎁'}
                </button>
            </form>

            <div style={{ maxWidth: 340, margin: '0 auto', aspectRatio: '4 / 5', background: C.card, border: `1px solid ${C.line}`, borderRadius: 14, padding: 14, position: 'relative', overflow: 'hidden' }}>
                {phase === 'idle' && (
                    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, textAlign: 'center' }}>
                        <div style={{ fontSize: 46 }}>🎁</div>
                        <div style={{ fontWeight: 800, fontSize: 18, fontFamily: "'Poppins', system-ui, sans-serif" }}>Your 2024, unwrapped</div>
                        <div style={{ fontSize: 12.5, color: C.dim, maxWidth: 240 }}>Type any name above and press Unwrap. No sign-in, like the real one.</div>
                    </div>
                )}
                {phase === 'running' && (
                    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 9 }}>
                        {STEPS.map((s, i) => (
                            <div key={s} style={{ ...row, opacity: i <= step ? 1 : 0.35, transition: 'opacity .3s', borderColor: i === step ? C.yellow : C.line }}>
                                <span style={{ width: 18, textAlign: 'center' }}>{i < step ? '✅' : i === step ? '⏳' : '·'}</span>
                                {s}
                            </div>
                        ))}
                    </div>
                )}
                {phase === 'done' && slides[slide]}
            </div>

            {phase === 'done' && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 12 }}>
                    <button type="button" onClick={() => setSlide((s) => Math.max(0, s - 1))} style={btn(slide > 0)} aria-label="Previous slide">←</button>
                    <div style={{ display: 'flex', gap: 5 }}>
                        {slides.map((_, i) => (
                            <button key={i} type="button" onClick={() => setSlide(i)} aria-label={`Slide ${i + 1}`} style={{ width: i === slide ? 18 : 7, height: 7, borderRadius: 99, border: 'none', padding: 0, cursor: 'pointer', background: i === slide ? C.yellow : 'rgba(255,255,255,.3)', transition: 'width .2s' }} />
                        ))}
                    </div>
                    <button type="button" onClick={() => setSlide((s) => Math.min(slides.length - 1, s + 1))} style={btn(slide < slides.length - 1)} aria-label="Next slide">→</button>
                </div>
            )}
        </div>
    );
}
