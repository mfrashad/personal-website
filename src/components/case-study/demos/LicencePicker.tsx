import { useState, type CSSProperties } from 'react';

// Build for Public's licence advice, as a two-question picker.
// The logic and wording follow the "open" tooltip on buildforpublic.com (app/components/OpenTooltip.tsx):
// AGPL v3 by default, MIT for libraries meant for broad reuse, private code is fine when an NGO needs it.

type Step = 'kind' | 'private' | 'mit' | 'agpl' | 'closed';

const YELLOW = '#fff200';
const INK = '#111';

const card: CSSProperties = {
    border: `2px solid ${INK}`,
    boxShadow: `5px 5px 0 ${INK}`,
    background: '#fff',
    padding: '18px 18px 16px',
    borderRadius: 4,
};

const btn = (primary: boolean): CSSProperties => ({
    border: `2px solid ${INK}`,
    boxShadow: `3px 3px 0 ${INK}`,
    background: primary ? YELLOW : '#fff',
    color: INK,
    font: 'inherit',
    fontWeight: 700,
    fontSize: 15,
    lineHeight: 1.3,
    padding: '10px 14px',
    cursor: 'pointer',
    textAlign: 'left',
    borderRadius: 4,
    width: '100%',
});

const RESULTS: Record<'mit' | 'agpl' | 'closed', { badge: string; color: string; title: string; why: string; quote: string }> = {
    agpl: {
        badge: 'AGPL v3',
        color: YELLOW,
        title: 'Go with AGPL v3, our default.',
        why: 'Anyone can use and improve it, but if they run a changed version as a service, they have to share their changes too.',
        quote: 'We recommend AGPL v3 over MIT to protect community members, especially those who don’t know better, from having their work taken, closed off, and sold by companies. MIT allows that. AGPL doesn’t.',
    },
    mit: {
        badge: 'MIT',
        color: '#94e8ff',
        title: 'MIT is fine here.',
        why: 'A library only helps if lots of people can drop it into their projects, including commercial ones.',
        quote: 'MIT still makes sense for some projects. Libraries and tools meant for broad reuse are a good example. That’s completely fine.',
    },
    closed: {
        badge: 'Private',
        color: '#ffc0a1',
        title: 'Keep it private. That’s allowed.',
        why: 'The NGO’s safety and day-to-day work come before being open. We still build it for free.',
        quote: 'NGOs that need to keep code private for operational or safety reasons are also welcome to. The goal is public benefit, not ideological purity.',
    },
};

export default function LicencePicker() {
    const [step, setStep] = useState<Step>('kind');
    const [trail, setTrail] = useState<string[]>([]);

    const go = (next: Step, answer: string) => {
        setTrail((t) => [...t, answer]);
        setStep(next);
    };
    const reset = () => {
        setStep('kind');
        setTrail([]);
    };

    const result = step === 'mit' || step === 'agpl' || step === 'closed' ? RESULTS[step] : null;

    return (
        <div style={{ fontFamily: 'inherit', color: INK, maxWidth: 640, margin: '0 auto', padding: '6px 4px 10px' }}>
            {trail.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
                    {trail.map((t, i) => (
                        <span
                            key={i}
                            style={{ fontSize: 13, border: `1.5px solid ${INK}`, borderRadius: 999, padding: '3px 10px', background: '#f5f5f5' }}
                        >
                            {t}
                        </span>
                    ))}
                </div>
            )}

            {step === 'kind' && (
                <div style={card}>
                    <div style={{ fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', opacity: 0.6, marginBottom: 6 }}>Question 1 of 2</div>
                    <div style={{ fontWeight: 800, fontSize: 20, marginBottom: 14 }}>What are you building?</div>
                    <div style={{ display: 'grid', gap: 10 }}>
                        <button style={btn(true)} onClick={() => go('private', 'An app or site for an NGO')}>
                            An app, site or service for an NGO or community
                        </button>
                        <button style={btn(false)} onClick={() => go('mit', 'A reusable library')}>
                            A library or tool other developers will reuse
                        </button>
                    </div>
                </div>
            )}

            {step === 'private' && (
                <div style={card}>
                    <div style={{ fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', opacity: 0.6, marginBottom: 6 }}>Question 2 of 2</div>
                    <div style={{ fontWeight: 800, fontSize: 20, marginBottom: 14 }}>
                        Does the NGO need the code kept private, for safety or operational reasons?
                    </div>
                    <div style={{ display: 'grid', gap: 10 }}>
                        <button style={btn(true)} onClick={() => go('agpl', 'No, it can be public')}>
                            No, it can be public
                        </button>
                        <button style={btn(false)} onClick={() => go('closed', 'Yes, it has to stay private')}>
                            Yes, it has to stay private
                        </button>
                    </div>
                </div>
            )}

            {result && (
                <div style={card}>
                    <span
                        style={{
                            display: 'inline-block',
                            background: result.color,
                            border: `2px solid ${INK}`,
                            fontWeight: 800,
                            fontSize: 14,
                            padding: '2px 10px',
                            marginBottom: 10,
                        }}
                    >
                        {result.badge}
                    </span>
                    <div style={{ fontWeight: 800, fontSize: 21, marginBottom: 8 }}>{result.title}</div>
                    <p style={{ margin: '0 0 12px', fontSize: 15, lineHeight: 1.5 }}>{result.why}</p>
                    <blockquote
                        style={{ margin: 0, padding: '10px 12px', borderLeft: `4px solid ${INK}`, background: '#fafafa', fontSize: 14, lineHeight: 1.5 }}
                    >
                        &ldquo;{result.quote}&rdquo;
                        <div style={{ fontSize: 12, opacity: 0.6, marginTop: 6 }}>From the tooltip on buildforpublic.com</div>
                    </blockquote>
                    <button style={{ ...btn(false), width: 'auto', marginTop: 14 }} onClick={reset}>
                        &larr; Start over
                    </button>
                </div>
            )}
        </div>
    );
}
