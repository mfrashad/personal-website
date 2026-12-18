import { useEffect, useRef, useState } from 'react';

// Text2Art prompt picker: pick a prompt, watch it get typed into the form, see the art the real site made for it.
// Nothing is generated here. The six images and prompts are the examples text2art.com showed on its homepage in 2021.

const BASE = '/case-studies/text2art/';
const ITEMS = [
    { prompt: 'Painting of beach sunset #artstation', src: 'art-beach-sunset.webp' },
    { prompt: 'Painting of refugee in war #artstation', src: 'art-refugee.webp' },
    { prompt: 'Underwater city', src: 'art-underwater-city.webp' },
    { prompt: 'Mountain', src: 'art-mountain.webp' },
    { prompt: 'Midnight City #artstation', src: 'art-midnight-city.webp' },
    { prompt: 'Global warming #artstation', src: 'art-global-warming.webp' },
];
const PINK = '#e8445a';

export default function PromptPicker() {
    const [sel, setSel] = useState(0);
    const [typed, setTyped] = useState(ITEMS[0].prompt.length);
    const [shown, setShown] = useState(0);
    const [auto, setAuto] = useState(true);
    const [visible, setVisible] = useState(false);
    const root = useRef<HTMLDivElement>(null);

    // Only animate while on screen.
    useEffect(() => {
        const el = root.current;
        if (!el) return;
        const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.2 });
        io.observe(el);
        return () => io.disconnect();
    }, []);

    // Type the selected prompt, then reveal its image.
    useEffect(() => {
        if (!visible) return;
        const full = ITEMS[sel].prompt;
        if (typed < full.length) {
            const id = window.setTimeout(() => setTyped((n) => n + 1), 38);
            return () => clearTimeout(id);
        }
        if (shown !== sel) {
            const id = window.setTimeout(() => setShown(sel), 350);
            return () => clearTimeout(id);
        }
    }, [typed, sel, shown, visible]);

    // Cycle through prompts until the visitor picks one.
    useEffect(() => {
        if (!auto || !visible || shown !== sel) return;
        const id = window.setTimeout(() => pick((sel + 1) % ITEMS.length, false), 3200);
        return () => clearTimeout(id);
    }, [auto, visible, shown, sel]);

    const pick = (i: number, byUser = true) => {
        if (byUser) setAuto(false);
        setSel(i);
        setTyped(0);
    };

    const busy = shown !== sel;

    return (
        <div ref={root} style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'stretch', fontFamily: 'inherit' }}>
            <div style={{ flex: '1 1 260px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.06em', color: '#555' }}>TEXT PROMPT</div>
                <div
                    style={{ border: `2px solid ${busy ? PINK : '#d9d6cf'}`, borderRadius: 8, padding: '10px 12px', background: '#fff', fontSize: 15, minHeight: 44, color: '#222', transition: 'border-color .2s', wordBreak: 'break-word' }}
                    aria-live="polite"
                >
                    {ITEMS[sel].prompt.slice(0, typed)}
                    <span style={{ display: 'inline-block', width: 2, height: '1.05em', background: busy ? PINK : 'transparent', verticalAlign: 'text-bottom', marginLeft: 1 }} />
                </div>
                <div style={{ fontSize: 12, color: '#6a675e' }}>Pick one of the prompts people saw on the homepage:</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {ITEMS.map((it, i) => (
                        <button
                            key={it.prompt}
                            type="button"
                            onClick={() => pick(i)}
                            aria-pressed={i === sel}
                            style={{
                                border: `1.5px solid ${i === sel ? PINK : '#cfcac0'}`,
                                background: i === sel ? PINK : '#fff',
                                color: i === sel ? '#fff' : '#333',
                                borderRadius: 999,
                                padding: '6px 12px',
                                fontSize: 13,
                                cursor: 'pointer',
                                lineHeight: 1.2,
                                textAlign: 'left',
                            }}
                        >
                            {it.prompt}
                        </button>
                    ))}
                </div>
            </div>
            <div style={{ flex: '1.4 1 300px', minWidth: 0 }}>
                <div style={{ position: 'relative', aspectRatio: '500/280', borderRadius: 10, overflow: 'hidden', background: '#1b1b1b' }}>
                    {ITEMS.map((it, i) => (
                        <img
                            key={it.src}
                            src={BASE + it.src}
                            alt={i === shown ? `Text2Art output for "${it.prompt}"` : ''}
                            loading="lazy"
                            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: i === shown ? 1 : 0, transition: 'opacity .5s ease' }}
                        />
                    ))}
                    {busy && (
                        <div style={{ position: 'absolute', left: 10, bottom: 10, background: 'rgba(0,0,0,.6)', color: '#fff', fontSize: 12, padding: '4px 10px', borderRadius: 999 }}>
                            typing the prompt…
                        </div>
                    )}
                </div>
                <div style={{ marginTop: 8, fontSize: 13, color: '#444', minHeight: 18 }}>
                    <b>Output:</b> “{ITEMS[shown].prompt}”
                </div>
            </div>
        </div>
    );
}
