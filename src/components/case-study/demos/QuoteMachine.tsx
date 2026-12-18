import { useEffect, useRef, useState, type CSSProperties } from 'react';

// A working copy of my 2018 FreeCodeCamp Random Quote Machine (github.com/mfrashad/quote-generator).
// QUOTES is the original 44-item fallback array from js/index.js, copied as-is (duplicate and typos included).
// The original fetched more quotes from api.forismatic.com, which is gone, so Next here draws from these 44.
// The bug panel replays the real first-quote bug: Math.random()*50 on a 44-item array.

const QUOTES: [string, string][] = [
    ["Joy is the best makeup.", "Anne Lamott"],
    ["Never regret. If it's good, it's wonderful. If it's bad, its experience.", "Victoria Holt"],
    ["Peace of mind is not the absence of conflict from life, but the ability to cope with it.", ""],
    ["Life is just a chance to grow a soul.", "A. Powell Davies"],
    ["The path to success is to take massive, determined action.", "Tony Robbins"],
    ["A dream is your creative vision for your life in the future. You must break out of your current comfort zone and become comfortable with the unfamiliar and the unknown.", "Denis Waitley"],
    ["Only when we are no longer afraid do we begin to live.", "Dorothy Thompson"],
    ["Everything that irritates us about others can lead us to an understanding about ourselves.", "Carl Jung"],
    ["Chance is always powerful. Let your hook be always cast; in the pool where you least expect it, there will be a fish.", "Ovid"],
    ["It is better to have enough ideas for some of them to be wrong, than to be always right by having no ideas at all.", "Edward de Bono"],
    ["Growth itself contains the germ of happiness.", "Pearl Buck"],
    ["Growth itself contains the germ of happiness.", "Pearl Buck"],
    ["To avoid criticism, do nothing, say nothing, be nothing.", "Elbert Hubbard"],
    ["We must be as courteous to a man as we are to a picture, which we are willing to give the advantage of a good light.", "Ralph Emerson"],
    ["If A is success in life, then A equals x plus y plus z. Work is x; y is play; and z is keeping your mouth shut.", "Albert Einstein"],
    ["The foot feels the foot when it feels the ground.", "Buddha"],
    ["Those who try to do something and fail are infinitely better than those who try nothing and succeed.", "Lloyd Jones"],
    ["If you want to study yourself — look into the hearts of other people. If you want to study other people — look into your own heart.", "Friedrich von Schiller"],
    ["Human beings, who are almost unique in having the ability to learn from the experience of others, are also remarkable for their apparent disinclination to do so.", "Douglas Adams"],
    ["I would rather be attacked than unnoticed. For the worst thing you can do to an author is to be silent as to his works. An assault upon a town is a bad thing; but starving it is still worse.", "Samuel Johnson"],
    ["To be what we are, and to become what we are capable of becoming, is the only end of life.", "Robert Stevenson"],
    ["With the realization of ones own potential and self-confidence in ones ability, one can build a better world.", "Dalai Lama"],
    ["Failure will never overtake me if my determination to succeed is strong enough.", "Og Mandino"],
    ["Nothing strengthens authority so much as silence.", "Leonardo da Vinci"],
    ["Don't turn away from possible futures before you're certain you don't have anything to learn from them.", "Richard Bach"],
    ["Appreciation is the highest form of prayer, for it acknowledges the presence of good wherever you shine the light of your thankful thoughts.", "Alan Cohen"],
    ["Three things cannot be long hidden: the sun, the moon, and the truth.", "Buddha"],
    ["Most folks are as happy as they make up their minds to be.", "Abraham Lincoln"],
    ["The right way is not always the popular and easy way. Standing for right when it is unpopular is a true test of moral character.", "Margaret Smith"],
    ["By living deeply in the present moment we can understand the past better and we can prepare for a better future.", "Thich Nhat Hanh"],
    ["A house divided against itself cannot stand.", "Abraham Lincoln"],
    ["Love is not blind; it simply enables one to see things others fail to see.", ""],
    ["Your work is to discover your world and then with all your heart give yourself to it.", "Buddha"],
    ["When we see men of worth, we should think of equaling them; when we see men of a contrary character, we should turn inwards and examine ourselves.", "Confucius"],
    ["The future is an opaque mirror. Anyone who tries to look into it sees nothing but the dim outlines of an old and worried face.", "Jim Bishop"],
    ["Genuine sincerity opens people's hearts, while manipulation causes them to close.", "Daisaku Ikeda"],
    ["Fine words and an insinuating appearance are seldom associated with true virtue", "Confucius"],
    ["If we look at the world with a love of life, the world will reveal its beauty to us.", "Daisaku Ikeda"],
    ["Trust your own instinct. Your mistakes might as well be your own, instead of someone elses.", "Billy Wilder"],
    ["Lots of people want to ride with you in the limo, but what you want is someone who will take the bus with you when the limo breaks down.", "Oprah Winfrey"],
    ["To will is to select a goal, determine a course of action that will bring one to that goal, and then hold to that action till the goal is reached. The key is action.", "Michael Hanson"],
    ["Better than a thousand hollow words, is one word that brings peace.", "Buddha"],
    ["Character cannot be developed in ease and quiet. Only through experience of trial and suffering can the soul be strengthened, vision cleared, ambition inspired, and success achieved.", "Helen Keller"],
    ["I will not be concerned at other men is not knowing me;I will be concerned at my own want of ability.", "Confucius"],
];

// Same 12 colours as the original.
const COLORS = ['#16a085', '#27ae60', '#2c3e50', '#f39c12', '#e74c3c', '#9b59b6', '#FB6964', '#342224', '#472E32', '#BDBB99', '#77B1A9', '#73A857'];
// The placeholder text in the original index.html, shown for half a second before the first quote.
const PLACEHOLDER: [string, string] = ["Have no fear of perfection, you'll never reach it", 'Anonymous'];

const randColor = (not?: string) => {
    let c = COLORS[Math.floor(Math.random() * COLORS.length)];
    while (c === not) c = COLORS[Math.floor(Math.random() * COLORS.length)];
    return c;
};

function QuoteMark({ close, color }: { close?: boolean; color: string }) {
    // Chunky "66" / "99" marks like Font Awesome 4's quote-left / quote-right.
    const one = 'M0 6.2C0 2.8 1.9.7 5 0v2c-1.6.4-2.6 1.4-2.8 2.7H4c.6 0 1 .4 1 1V9c0 .6-.4 1-1 1H1c-.6 0-1-.4-1-1z';
    return (
        <svg viewBox="0 0 11 10" aria-hidden style={{ display: 'inline-block', width: '0.95em', height: '0.85em', verticalAlign: close ? '-0.05em' : '-0.02em', margin: close ? '0 0 0 0.25em' : '0 0.25em 0 0', transform: close ? 'rotate(180deg)' : undefined, fill: color }}>
            <path d={one} />
            <path d={one} transform="translate(6 0)" />
        </svg>
    );
}

const Chevron = ({ left }: { left?: boolean }) => (
    <svg viewBox="0 0 10 16" aria-hidden style={{ width: 11, height: 18, display: 'block' }}>
        <path d={left ? 'M8 2 2 8l6 6' : 'M2 2l6 6-6 6'} fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);
const Bird = () => (
    <svg viewBox="0 0 24 24" aria-hidden style={{ width: 26, height: 26, display: 'block', fill: '#fff' }}>
        <path d="M23.95 4.57a10 10 0 0 1-2.82.77 4.96 4.96 0 0 0 2.16-2.72c-.95.56-2 .96-3.13 1.18a4.92 4.92 0 0 0-8.38 4.48A13.94 13.94 0 0 1 1.64 3.16a4.82 4.82 0 0 0-.67 2.48c0 1.71.87 3.21 2.19 4.1a4.9 4.9 0 0 1-2.23-.62v.06a4.92 4.92 0 0 0 3.95 4.83 5 5 0 0 1-2.21.08 4.94 4.94 0 0 0 4.6 3.42A9.87 9.87 0 0 1 0 19.54a14 14 0 0 0 7.56 2.21c9.05 0 14-7.5 14-13.98 0-.21 0-.42-.02-.63A9.94 9.94 0 0 0 24 4.59z" />
    </svg>
);

type Roll = { idx: number; broken: boolean; mul: number };

export default function QuoteMachine() {
    const [color, setColor] = useState('#2c3e50');
    const [text, setText] = useState<[string, string]>(PLACEHOLDER);
    const [shown, setShown] = useState(true);
    const [hist, setHist] = useState<number[]>([]); // indexes into QUOTES; -1 = the undefined first quote
    const [pos, setPos] = useState(0);
    const [mode, setMode] = useState<'2018' | 'fixed'>('2018');
    const [last, setLast] = useState<Roll | null>(null);
    const [tally, setTally] = useState({ loads: 0, empty: 0 });
    const [bulk, setBulk] = useState<{ n: number; empty: number } | null>(null);
    const [narrow, setNarrow] = useState(false);
    const timer = useRef<number>();
    const root = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = root.current;
        if (!el) return;
        const ro = new ResizeObserver(([e]) => setNarrow(e.contentRect.width < 560));
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    // Fade out over 500 ms, swap the text, fade back in. A broken quote never fades back in,
    // which is exactly what jQuery did when the callback threw on `undefined.quoteText`.
    const show = (idx: number) => {
        setColor((c) => randColor(c));
        setShown(false);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => {
            if (idx < 0) return;
            setText(QUOTES[idx]);
            setShown(true);
        }, 500);
    };

    const pageLoad = (countIt: boolean, forceBad = false) => {
        const mul = forceBad ? 50 : mode === '2018' ? 50 : QUOTES.length;
        const idx = forceBad ? 44 + Math.floor(Math.random() * 6) : Math.floor(Math.random() * mul);
        const broken = idx >= QUOTES.length;
        setText(PLACEHOLDER);
        setShown(true);
        setHist([broken ? -1 : idx]);
        setPos(0);
        setLast({ idx, broken, mul });
        if (countIt) setTally((t) => ({ loads: t.loads + 1, empty: t.empty + (broken ? 1 : 0) }));
        window.setTimeout(() => show(broken ? -1 : idx), 30);
    };

    // First "page load" happens with the fix on, so the first impression is a working machine.
    useEffect(() => {
        const idx = Math.floor(Math.random() * QUOTES.length);
        setHist([idx]);
        const id = window.setTimeout(() => show(idx), 400);
        return () => {
            clearTimeout(id);
            clearTimeout(timer.current);
        };
    }, []);

    const next = () => {
        let idx = Math.floor(Math.random() * QUOTES.length);
        if (idx === hist[pos]) idx = (idx + 1) % QUOTES.length;
        const h = [...hist.slice(0, pos + 1), idx];
        setHist(h);
        setPos(pos + 1);
        show(idx);
    };
    const prev = () => {
        if (pos === 0) return;
        setPos(pos - 1);
        show(hist[pos - 1]);
    };

    const runMany = () => {
        let empty = 0;
        for (let i = 0; i < 1000; i++) if (Math.floor(Math.random() * 50) >= QUOTES.length) empty++;
        setBulk({ n: 1000, empty });
    };

    const tweetHref =
        'https://twitter.com/intent/tweet?hashtags=quotes&related=freecodecamp&text=' + encodeURIComponent(`"${text[0]}" ${text[1]}`);

    const btn = (disabled = false): CSSProperties => ({
        background: color,
        border: '1px solid #2e6da4',
        borderRadius: 4,
        padding: narrow ? '9px 12px' : '12px 14px',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.65 : 1,
        transition: 'background-color 2s',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        lineHeight: 1,
    });
    const fade: CSSProperties = { opacity: shown ? 1 : 0, transition: 'opacity 500ms' };
    const mono: CSSProperties = { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: narrow ? 11.5 : 13 };
    const chip = (on: boolean): CSSProperties => ({
        ...mono,
        padding: '6px 10px',
        borderRadius: 6,
        border: '1.5px solid #1e1e1e',
        background: on ? '#1e1e1e' : '#fff',
        color: on ? '#fff' : '#1e1e1e',
        cursor: 'pointer',
    });
    const action: CSSProperties = { ...chip(false), background: '#fde68a', fontWeight: 700 };

    return (
        <div ref={root} style={{ fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif' }}>
            {/* The machine */}
            <div
                style={{
                    background: color,
                    transition: 'background-color 1s',
                    minHeight: narrow ? 360 : 420,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: narrow ? '28px 12px' : '40px 24px',
                    borderRadius: 8,
                }}
            >
                <div style={{ background: '#fff', borderRadius: 5, width: '100%', maxWidth: 600, padding: narrow ? '28px 20px 22px' : 40 }}>
                    <h2
                        aria-live="polite"
                        style={{ ...fade, color, transition: 'opacity 500ms, color 1s', textAlign: 'center', fontWeight: 600, fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif', fontSize: narrow ? 21 : 30, lineHeight: 1.15, margin: '0 0 12px', wordWrap: 'break-word' }}
                    >
                        <QuoteMark color={color} />
                        {text[0]}
                        <QuoteMark close color={color} />
                    </h2>
                    <p style={{ ...fade, color, transition: 'opacity 500ms, color 1s', textAlign: 'right', fontStyle: 'italic', fontSize: 14, margin: '0 0 12px' }}>- {text[1]}</p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <a href={tweetHref} target="_blank" rel="noopener noreferrer" aria-label="Tweet this quote" style={btn()}>
                            <Bird />
                        </a>
                        <div style={{ display: 'flex', gap: 4 }}>
                            <button type="button" aria-label="Previous quote" onClick={prev} disabled={pos === 0} style={btn(pos === 0)}>
                                <Chevron left />
                            </button>
                            <button type="button" aria-label="Next quote" onClick={next} style={btn()}>
                                <Chevron />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* The bug, replayed */}
            <div style={{ marginTop: 14, background: '#fff', border: '1.5px solid #1e1e1e', borderRadius: 8, padding: narrow ? 14 : 18, color: '#1e1e1e' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                    <strong style={{ fontSize: 15 }}>Bug reproduction: the first quote</strong>
                    <div style={{ display: 'flex', gap: 6 }} role="group" aria-label="Which code to run">
                        <button type="button" style={chip(mode === '2018')} onClick={() => setMode('2018')}>2018 code</button>
                        <button type="button" style={chip(mode === 'fixed')} onClick={() => setMode('fixed')}>fixed</button>
                    </div>
                </div>
                <pre style={{ ...mono, margin: 0, padding: '10px 12px', background: '#1e1e1e', color: '#f5f5f0', borderRadius: 6, overflowX: 'auto', lineHeight: 1.5 }}>
                    <span style={{ color: '#9a9a90' }}>// quoteArr1 holds 44 quotes (indexes 0 to 43)</span>
                    {'\n'}setQuote(quoteArr[0] = quoteArr1[Math.floor(Math.random()*
                    <span style={{ background: mode === '2018' ? '#b91c1c' : '#15803d', color: '#fff', padding: '0 3px', borderRadius: 3 }}>{mode === '2018' ? '50' : 'quoteArr1.length'}</span>
                    )]);
                </pre>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                    <button type="button" style={action} onClick={() => pageLoad(true)}>↻ Reload the page</button>
                    <button type="button" style={chip(false)} onClick={() => { setMode('2018'); pageLoad(false, true); }}>Show me an unlucky load</button>
                    <button type="button" style={chip(false)} onClick={runMany}>Reload 1,000 times (2018 code)</button>
                </div>
                <div style={{ ...mono, marginTop: 10, lineHeight: 1.6, minHeight: 42 }}>
                    {last ? (
                        <>
                            <div>
                                Math.floor(Math.random()*{last.mul}) → <b>{last.idx}</b> →{' '}
                                {last.broken ? <span style={{ color: '#b91c1c' }}>quoteArr1[{last.idx}] is undefined</span> : <span style={{ color: '#15803d' }}>a real quote</span>}
                            </div>
                            {last.broken && <div style={{ color: '#b91c1c' }}>TypeError: Cannot read properties of undefined (reading 'quoteText'). The card stays empty.</div>}
                        </>
                    ) : (
                        <div style={{ color: '#6b6a62' }}>Press reload. With the 2018 code, about 6 in every 50 loads land on 44 to 49.</div>
                    )}
                    {tally.loads > 0 && (
                        <div style={{ color: '#55524a' }}>
                            Your reloads: {tally.loads}, empty cards: {tally.empty}
                        </div>
                    )}
                    {bulk && (
                        <div style={{ color: '#55524a' }}>
                            {bulk.n.toLocaleString()} simulated loads: <b>{bulk.empty}</b> empty cards ({((bulk.empty / bulk.n) * 100).toFixed(1)}%). Expected: 12%.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
