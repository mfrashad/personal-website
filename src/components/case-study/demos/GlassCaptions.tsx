import { useEffect, useRef, useState } from 'react';

// Aide Glass in the browser: speech becomes captions on a glasses lens.
// Uses the Web Speech API when the browser has it (Chrome/Edge/Safari); otherwise plays a script.

// Bilingual lines, like the real app's Malay / English switch.
const SCRIPT = [
    'Hi! What is your name?',
    'Apa khabar? Dah makan?',
    'The next train arrives in five minutes.',
    'Boleh ulang sekali lagi?',
    'Thank you so much for coming today!',
    'Terima kasih, jumpa lagi!',
];

export default function GlassCaptions() {
    const [text, setText] = useState('');
    const [listening, setListening] = useState(false);
    const [supported, setSupported] = useState(false);
    const rec = useRef<any>(null);
    const demoTimer = useRef<number>(0);

    useEffect(() => {
        const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        setSupported(!!SR);
        // Scripted captions until the visitor turns on the mic.
        let line = 0;
        let ch = 0;
        const tick = () => {
            const full = SCRIPT[line % SCRIPT.length];
            ch++;
            setText(full.slice(0, ch));
            if (ch >= full.length) {
                line++;
                ch = 0;
                demoTimer.current = window.setTimeout(tick, 1800);
            } else demoTimer.current = window.setTimeout(tick, 55);
        };
        demoTimer.current = window.setTimeout(tick, 600);
        return () => {
            clearTimeout(demoTimer.current);
            rec.current?.stop?.();
        };
    }, []);

    const toggle = () => {
        const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (!SR) return;
        if (listening) {
            rec.current?.stop();
            setListening(false);
            return;
        }
        clearTimeout(demoTimer.current);
        const r = new SR();
        r.continuous = true;
        r.interimResults = true;
        r.lang = 'en-US';
        r.onresult = (e: any) => {
            let s = '';
            for (let i = e.resultIndex; i < e.results.length; i++) s += e.results[i][0].transcript;
            setText(s.trim().split(' ').slice(-12).join(' '));
        };
        r.onend = () => setListening(false);
        r.onerror = () => setListening(false);
        rec.current = r;
        setText('Listening… say something');
        r.start();
        setListening(true);
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
            <svg viewBox="0 0 640 230" style={{ width: '100%', maxWidth: 640, overflow: 'visible' }} role="img" aria-label="Glasses showing live captions">
                <defs>
                    <linearGradient id="lens" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0" stopColor="#dfeef5" stopOpacity=".75" />
                        <stop offset="1" stopColor="#b9d6e3" stopOpacity=".55" />
                    </linearGradient>
                </defs>
                <path d="M20 70 Q 0 60 4 40" stroke="#1e1e1e" strokeWidth="8" fill="none" strokeLinecap="round" />
                <path d="M620 70 Q 640 60 636 40" stroke="#1e1e1e" strokeWidth="8" fill="none" strokeLinecap="round" />
                <rect x="20" y="40" width="270" height="170" rx="56" fill="url(#lens)" stroke="#1e1e1e" strokeWidth="10" />
                <rect x="350" y="40" width="270" height="170" rx="56" fill="url(#lens)" stroke="#1e1e1e" strokeWidth="10" />
                <path d="M290 95 Q 320 70 350 95" stroke="#1e1e1e" strokeWidth="10" fill="none" />
                {/* the little display module on the right arm */}
                <rect x="560" y="18" width="70" height="34" rx="8" fill="#2b2b2b" />
                <circle cx="575" cy="35" r="5" fill={listening ? '#ff5b4f' : '#7ddc8b'} />
                <foreignObject x="380" y="70" width="210" height="120">
                    <div
                        style={{
                            fontFamily: 'ui-monospace, Menlo, monospace',
                            fontSize: 17,
                            lineHeight: 1.3,
                            color: '#0b3d2e',
                            textShadow: '0 0 6px rgba(125,220,139,.9)',
                            height: '100%',
                            display: 'flex',
                            alignItems: 'flex-end',
                            overflow: 'hidden',
                        }}
                    >
                        {text}
                        <span style={{ opacity: 0.6 }}>▌</span>
                    </div>
                </foreignObject>
            </svg>
            {supported ? (
                <button
                    type="button"
                    onClick={toggle}
                    style={{ padding: '10px 18px', borderRadius: 999, border: 0, background: listening ? '#c0392b' : '#1e1e1e', color: '#fff', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}
                >
                    {listening ? '■ Stop listening' : '🎙️ Talk to the glasses'}
                </button>
            ) : (
                <span style={{ fontSize: 14, color: '#6a675e' }}>Your browser has no speech recognition, so this is a scripted demo.</span>
            )}
        </div>
    );
}
