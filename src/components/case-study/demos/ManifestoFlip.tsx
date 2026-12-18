import { useCallback, useEffect, useRef, useState } from 'react';

// Jom Jelas manifesto flip-book, rebuilt from real page screenshots of the reader.
// Click a page edge, swipe, use the arrow keys or the coloured ribbons to turn.
// EN/BM switch keeps your place, like the real reader does.

type Lang = 'en' | 'bm';

interface Spread { pages: string; ribbon?: { color: string; en: string; bm: string } }

const SPREADS: Spread[] = [
    { pages: '1' },
    { pages: '2–3' },
    { pages: '4–5', ribbon: { color: '#d84039', en: 'Socioeconomic', bm: 'Sosioekonomi' } },
    { pages: '8–9', ribbon: { color: '#ff8933', en: 'Education', bm: 'Pendidikan' } },
    { pages: '12–13', ribbon: { color: '#518bd6', en: 'Governance', bm: 'Tadbir urus' } },
    { pages: '16–17', ribbon: { color: '#5c960a', en: 'Infrastructure', bm: 'Infrastruktur' } },
    { pages: '20–21', ribbon: { color: '#379f65', en: 'Climate justice', bm: 'Keadilan iklim' } },
    { pages: '22–23', ribbon: { color: '#7f95e4', en: 'Digital rights', bm: 'Hak digital' } },
];

const DUR = 750;

interface Props { base?: string }

export default function ManifestoFlip({ base = '/case-studies/jomjelas/book' }: Props) {
    const [idx, setIdx] = useState(0);
    const [lang, setLang] = useState<Lang>('en');
    const [turn, setTurn] = useState<{ from: number; to: number; dir: 1 | -1 } | null>(null);
    const leaf = useRef<HTMLDivElement>(null);
    const shade = useRef<HTMLDivElement>(null);
    const root = useRef<HTMLDivElement>(null);
    const swipe = useRef<{ x: number; y: number } | null>(null);
    const n = SPREADS.length;

    const src = (i: number, side: 'L' | 'R', l: Lang = lang) => `${base}/${l}-${i}-${side}.webp`;

    const go = useCallback(
        (to: number) => {
            if (turn || to === idx || to < 0 || to >= n) return;
            setTurn({ from: idx, to, dir: to > idx ? 1 : -1 });
        },
        [idx, turn, n],
    );

    // Run the page-turn once the leaf for this turn is mounted.
    useEffect(() => {
        if (!turn || !leaf.current) return;
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const end = turn.dir === 1 ? -180 : 180;
        const a = leaf.current.animate(
            [{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${end}deg)` }],
            { duration: reduce ? 1 : DUR, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'forwards' },
        );
        shade.current?.animate([{ opacity: 0 }, { opacity: 0.35, offset: 0.5 }, { opacity: 0 }], { duration: reduce ? 1 : DUR });
        let done = false;
        const finish = () => {
            if (done) return;
            done = true;
            setIdx(turn.to);
            setTurn(null);
        };
        a.finished.then(finish).catch(finish);
        return () => a.cancel();
    }, [turn]);

    // Preload the neighbours in both languages.
    useEffect(() => {
        for (const i of [idx - 1, idx + 1]) {
            if (i < 0 || i >= n) continue;
            for (const l of ['en', 'bm'] as Lang[]) for (const s of ['L', 'R'] as const) new Image().src = src(i, s, l);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [idx]);

    const onKey = (e: React.KeyboardEvent) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); go(idx + 1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx - 1); }
    };

    const onDown = (e: React.PointerEvent) => { swipe.current = { x: e.clientX, y: e.clientY }; };
    const onUp = (e: React.PointerEvent) => {
        const s = swipe.current;
        swipe.current = null;
        if (!s) return;
        const dx = e.clientX - s.x;
        const dy = e.clientY - s.y;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { go(idx + (dx < 0 ? 1 : -1)); return; }
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
            // A tap: right half turns forward, left half turns back.
            const r = root.current?.getBoundingClientRect();
            if (r) go(idx + (e.clientX - r.left > r.width / 2 ? 1 : -1));
        }
    };

    // What sits under the turning leaf.
    const leftUnder = turn ? (turn.dir === 1 ? src(turn.from, 'L') : src(turn.to, 'L')) : src(idx, 'L');
    const rightUnder = turn ? (turn.dir === 1 ? src(turn.to, 'R') : src(turn.from, 'R')) : src(idx, 'R');
    const shown = turn ? turn.to : idx;
    const chapter = [...SPREADS.slice(0, shown + 1)].reverse().find((s) => s.ribbon)?.ribbon;

    const page: React.CSSProperties = { position: 'absolute', top: 0, width: '50%', height: '100%', objectFit: 'cover', display: 'block', userSelect: 'none', pointerEvents: 'none' };
    const face: React.CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', userSelect: 'none', pointerEvents: 'none' };

    const btn = (disabled: boolean): React.CSSProperties => ({
        font: '700 13px/1 Manrope, system-ui, sans-serif', letterSpacing: '.04em', textTransform: 'uppercase',
        padding: '10px 16px', borderRadius: 999, border: '2px solid #1b1a1e', background: '#fffdf0', color: '#1b1a1e',
        boxShadow: disabled ? 'none' : '3px 3px 0 #1b1a1e', cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.35 : 1,
        touchAction: 'manipulation',
    });

    return (
        <div style={{ background: '#ebe5d6', borderRadius: 12, padding: 'clamp(12px, 3vw, 28px)', display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <span style={{ font: '700 12px/1.2 Manrope, system-ui, sans-serif', letterSpacing: '.08em', textTransform: 'uppercase', color: '#1b1a1e' }}>
                    {chapter ? (lang === 'en' ? chapter.en : chapter.bm) : lang === 'en' ? 'The Youth Manifesto' : 'Manifesto Anak Muda'}
                </span>
                <div role="group" aria-label="Language" style={{ display: 'inline-flex', border: '2px solid #1b1a1e', borderRadius: 999, overflow: 'hidden' }}>
                    {(['en', 'bm'] as Lang[]).map((l) => (
                        <button
                            key={l}
                            type="button"
                            aria-pressed={lang === l}
                            onClick={() => setLang(l)}
                            style={{ font: '800 12px/1 Manrope, system-ui, sans-serif', padding: '8px 14px', border: 0, cursor: 'pointer', background: lang === l ? '#1b1a1e' : '#fffdf0', color: lang === l ? '#fffdf0' : '#1b1a1e', touchAction: 'manipulation' }}
                        >
                            {l.toUpperCase()}
                        </button>
                    ))}
                </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'stretch', gap: 0, maxWidth: 900, width: '100%', margin: '0 auto' }}>
                <div
                    ref={root}
                    tabIndex={0}
                    role="region"
                    aria-label={`Manifesto book, pages ${SPREADS[shown].pages}. Use the arrow keys to turn.`}
                    onKeyDown={onKey}
                    onPointerDown={onDown}
                    onPointerUp={onUp}
                    onPointerCancel={() => (swipe.current = null)}
                    style={{
                        position: 'relative', flex: 1, aspectRatio: '908 / 638', perspective: 2200, cursor: 'pointer', outline: 'none',
                        borderRadius: 6, background: '#fffdf6', boxShadow: '0 1px 0 2px #1b1a1e, 6px 8px 0 #1b1a1e33, 0 18px 40px -12px rgba(0,0,0,.35)', touchAction: 'pan-y',
                    }}
                >
                    <img src={leftUnder} alt="" draggable={false} style={{ ...page, left: 0, borderRadius: '6px 0 0 6px' }} />
                    <img src={rightUnder} alt="" draggable={false} style={{ ...page, right: 0, borderRadius: '0 6px 6px 0' }} />
                    {turn && (
                        <div
                            key={`${turn.from}-${turn.to}`}
                            ref={leaf}
                            style={{
                                position: 'absolute', top: 0, width: '50%', height: '100%', transformStyle: 'preserve-3d',
                                left: turn.dir === 1 ? '50%' : 0, transformOrigin: turn.dir === 1 ? 'left center' : 'right center',
                            }}
                        >
                            <img src={turn.dir === 1 ? src(turn.from, 'R') : src(turn.from, 'L')} alt="" draggable={false} style={face} />
                            <img src={turn.dir === 1 ? src(turn.to, 'L') : src(turn.to, 'R')} alt="" draggable={false} style={{ ...face, transform: 'rotateY(180deg)' }} />
                        </div>
                    )}
                    <div ref={shade} aria-hidden style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, transparent 30%, rgba(0,0,0,.5) 50%, transparent 70%)', opacity: 0, pointerEvents: 'none' }} />
                    <div aria-hidden style={{ position: 'absolute', top: 0, bottom: 0, left: '50%', width: 2, marginLeft: -1, background: 'rgba(0,0,0,.12)', pointerEvents: 'none' }} />
                </div>
                {/* Ribbon bookmarks on the page edge */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'clamp(3px, 1vw, 8px)', paddingTop: '4%', marginLeft: -2 }}>
                    {SPREADS.map((s, i) =>
                        s.ribbon ? (
                            <button
                                key={i}
                                type="button"
                                title={lang === 'en' ? s.ribbon.en : s.ribbon.bm}
                                aria-label={`Jump to ${s.ribbon.en}`}
                                onClick={() => go(i)}
                                style={{
                                    width: shown === i ? 'clamp(20px, 4.5vw, 40px)' : 'clamp(14px, 3.2vw, 30px)', height: 'clamp(12px, 2.6vw, 22px)',
                                    background: s.ribbon.color, border: '1.5px solid #1b1a1e', borderLeft: 0, padding: 0, cursor: 'pointer',
                                    clipPath: 'polygon(0 0, 100% 0, 78% 50%, 100% 100%, 0 100%)', transition: 'width .2s', touchAction: 'manipulation',
                                }}
                            />
                        ) : null,
                    )}
                </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 'clamp(10px, 3vw, 24px)' }}>
                <button type="button" onClick={() => go(idx - 1)} disabled={idx === 0 || !!turn} style={btn(idx === 0)}>← Back</button>
                <span style={{ font: '700 12px/1 Manrope, system-ui, sans-serif', letterSpacing: '.06em', textTransform: 'uppercase', color: '#555', minWidth: 74, textAlign: 'center' }}>
                    {lang === 'en' ? 'Pages' : 'Hlm'} {SPREADS[shown].pages}
                </span>
                <button type="button" onClick={() => go(idx + 1)} disabled={idx === n - 1 || !!turn} style={btn(idx === n - 1)}>Next →</button>
            </div>
        </div>
    );
}
