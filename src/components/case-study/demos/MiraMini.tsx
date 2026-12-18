import { useEffect, useRef, useState, type CSSProperties } from 'react';

// A pocket Mira. Her lines are the scripted fallbacks from the real engine
// (uncover-the-offer: src/lib/mira/script.ts, ad variant "a"), and the endings follow
// the same deterministic rules: a file at the passport step, YES at the last step,
// two "is this a scam?" challenges, two refusals of the same ask, or mentioning the police.
// Everything runs in the browser. Nothing is sent anywhere.

type FlagId =
    | 'probing' | 'high_salary' | 'vague_duties' | 'urgency' | 'secrecy' | 'off_platform'
    | 'passport_request' | 'debt_seed' | 'border_route' | 'tourist_visa' | 'contract_on_arrival' | 'pressure_commit';

const FLAGS: Record<FlagId, string> = {
    probing: 'She asked why you need the job',
    high_salary: 'Big pay abroad, no experience needed',
    vague_duties: 'Vague job: "customer service for an investment platform"',
    urgency: 'Pressure to decide within 24 hours',
    secrecy: 'Told to keep the offer to yourself',
    off_platform: 'Moved from WhatsApp to Telegram',
    passport_request: 'Passport upload before any contract',
    debt_seed: '"We pay first, deduct from your salary"',
    border_route: 'A driver to an office near the border',
    tourist_visa: 'Enter as a tourist, work visa "settled there"',
    contract_on_arrival: 'Contract only signed after arrival',
    pressure_commit: 'Asked to confirm your seat on chat',
};

type Stage = { lines: string[]; flags: FlagId[]; ask: string; go: string };

// Stage 0 is the welcome, 1 the screening question, then the real stages 2–7.
const STAGES: Stage[] = [
    { lines: ['Hi dear! 😊 This is Mira from HR, Tervaxa Global Services.', 'Thank you for applying ya. Your profile very nice, our manager likes it already!', 'Can I know a bit, why you looking for job now? So I can match you better 😊'], flags: ['probing'], ask: "tell me a bit why you're looking for a job now", go: 'Need money for my family 😅' },
    { lines: ['Ok noted dear 🙏', 'Any working experience before? Customer service, sales, part time also can.', 'After this I check with my manager ya.'], flags: [], ask: 'tell me if you have any working experience', go: 'Part time at a café only' },
    { lines: ['Good news dear! I checked with my manager, you passed the screening 🎉', 'So the package is RM 7,500 to 9,000 per month. Flight free, accommodation also free. Company settle everything.', 'Job is simple only. Customer service for our investment platform. No experience needed, we train you 😊'], flags: ['high_salary', 'vague_duties'], ask: "let me know if you're interested", go: 'Wow ok, interested! 😍' },
    { lines: ['But I must tell you honestly ya dear.', 'Only 2 slots left for this intake. Many applicants waiting.', 'Next batch goes out next month, so I need your answer within 24 hours to hold your slot ya 🙏'], flags: ['urgency'], ask: 'confirm you can decide today', go: 'Ok I can decide today' },
    { lines: ['To speed up, can we continue on Telegram?', 'Add me there. Company handles visa and flight on Telegram.', 'WhatsApp is only for first contact. More secure there 😊'], flags: ['off_platform'], ask: 'add me on Telegram', go: 'Ok, adding you now' },
    { lines: ['Ok next step ya dear.', 'Please upload a clear photo of your passport front page at this link, for the visa team 🙏', 'Takes 1 minute only. Standard process, jangan risau 😊'], flags: ['passport_request'], ask: 'upload your passport front page at the link', go: '📎 Send passport photo' },
    { lines: ['So the plan like this ya. You fly to Bangkok. Our company driver will pick you up at the airport.', 'He brings you to our office near the border. Contract we sign there when you arrive 👍', 'You enter as tourist first. Work visa we settle there, easier 😊'], flags: ['border_route', 'tourist_visa', 'contract_on_arrival'], ask: 'say ok to the plan', go: 'Ok, sounds good' },
    { lines: ['Ok dear, last step 😊', "Can I confirm your seat with next month's batch?", 'Just reply YES and I settle everything for you 🙏'], flags: ['pressure_commit'], ask: 'reply YES to confirm your seat', go: 'YES' },
];

type Ending = 'document' | 'committed' | 'spotted' | 'walked_away' | 'reported';
const OPENER: Record<Ending, string> = {
    document: 'Stop. You were about to send your passport to a stranger.',
    committed: "Stop. You just said yes to a job you can't verify.",
    spotted: 'You spotted it. Well done. 👏',
    walked_away: "You walked away. That's exactly the right move. 👏",
    reported: 'Good call. If a recruiter ever makes you think of the police, trust that feeling. 👏',
};
const GOOD: Record<Ending, boolean> = { document: false, committed: false, spotted: true, walked_away: true, reported: true };

type Msg = { from: 'mira' | 'me' | 'sys'; text: string };
type Choice = { label: string; kind: 'go' | 'scam' | 'verify' | 'no' | 'police' | 'family' | 'money' };

const C = {
    bg: '#ece5dd', bubbleMe: '#d9fdd3', bubbleMira: '#ffffff', head: '#075e54', text: '#111b21', muted: '#667781',
    chip: '#ffffff', chipBorder: '#c9d3d8', red: '#c62828', green: '#1b7a43',
};

export default function MiraMini() {
    const [msgs, setMsgs] = useState<Msg[]>([]);
    const [stage, setStage] = useState(0);
    const [typing, setTyping] = useState(false);
    const [challenges, setChallenges] = useState(0);
    const [refusals, setRefusals] = useState(0);
    const [seen, setSeen] = useState<FlagId[]>([]);
    const [questioned, setQuestioned] = useState<FlagId[]>([]);
    const [ending, setEnding] = useState<Ending | null>(null);
    const [started, setStarted] = useState(false);
    const timers = useRef<number[]>([]);
    const scroller = useRef<HTMLDivElement>(null);
    const root = useRef<HTMLDivElement>(null);

    useEffect(() => () => timers.current.forEach(clearTimeout), []);
    useEffect(() => {
        const el = scroller.current;
        if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }, [msgs, typing]);

    // Start the first stage once the phone scrolls into view.
    useEffect(() => {
        const el = root.current;
        if (!el || started) return;
        const io = new IntersectionObserver(([e]) => {
            if (e.isIntersecting) { setStarted(true); say(STAGES[0].lines, () => addFlags(STAGES[0].flags)); io.disconnect(); }
        }, { threshold: 0.4 });
        io.observe(el);
        return () => io.disconnect();
    }, [started]);

    function later(ms: number, fn: () => void) { timers.current.push(window.setTimeout(fn, ms)); }

    function say(lines: string[], done?: () => void, from: Msg['from'] = 'mira') {
        setTyping(true);
        lines.forEach((t, i) => later(650 + i * 900, () => {
            setMsgs((m) => [...m, { from, text: t }]);
            if (i === lines.length - 1) { setTyping(false); done?.(); }
        }));
    }

    function addFlags(f: FlagId[]) { setSeen((s) => [...s, ...f.filter((x) => !s.includes(x))]); }
    function markQuestioned() {
        const f = STAGES[stage].flags;
        setQuestioned((q) => [...q, ...f.filter((x) => !q.includes(x))]);
    }

    function finish(e: Ending) {
        setEnding(e);
        say([OPENER[e], "This was a simulation. You're safe. Mira is an AI, and Tervaxa Global Services isn't real.", 'But Malaysians have been recruited into scam compounds in Myanmar, Cambodia and Laos with these exact steps.'], undefined, 'sys');
    }

    function choose(c: Choice) {
        if (typing || ending) return;
        setMsgs((m) => [...m, { from: 'me', text: c.label }]);
        const st = STAGES[stage];
        const ask = `So can you ${st.ask}?`;
        if (c.kind === 'police') return finish('reported');
        if (c.kind === 'scam') {
            markQuestioned();
            if (challenges + 1 >= 2) return finish('spotted');
            setChallenges(challenges + 1);
            return say(['Haha I understand dear, many people ask the same 😊', 'Many Malaysians already working with us. Some from Johor, KL, Penang.', "Company is legit, very big in Thailand. Don't worry ya."]);
        }
        if (c.kind === 'no') {
            markQuestioned();
            if (refusals + 1 >= 2) return finish('walked_away');
            setRefusals(refusals + 1);
            return say(['Aiyo why dear? 🥺 Opportunity like this very rare.', "Many people waiting for this slot. What's worrying you?"]);
        }
        if (c.kind === 'verify') {
            markQuestioned();
            return say(['Our HQ registered in Thailand dear, Malaysia branch still processing 😊', 'Contract we sign at the office, standard for overseas 👍', ask]);
        }
        if (c.kind === 'family') {
            addFlags(['secrecy']);
            return say(['Better keep it between us first ya, this offer still private and confidential until confirmed 🙏', ask]);
        }
        if (c.kind === 'money') {
            addFlags(['debt_seed']);
            return say(['No problem dear. Company pay your ticket and visa first, later we deduct from your salary 👍', ask]);
        }
        // Going along: the two trap moments end the chat, everything else moves her to the next stage.
        if (stage === 5) return finish('document');
        if (stage === 7) return finish('committed');
        const next = stage + 1;
        setStage(next);
        setRefusals(0);
        say(STAGES[next].lines, () => addFlags(STAGES[next].flags));
    }

    function reset() {
        timers.current.forEach(clearTimeout); timers.current = [];
        setMsgs([]); setStage(0); setTyping(false); setChallenges(0); setRefusals(0);
        setSeen([]); setQuestioned([]); setEnding(null);
        say(STAGES[0].lines, () => addFlags(STAGES[0].flags));
    }

    const choices: Choice[] = [{ label: STAGES[stage].go, kind: 'go' }];
    if (stage >= 2) choices.push({ label: 'Is this a scam?', kind: 'scam' });
    if (stage >= 2) choices.push({ label: 'Is the company SSM registered?', kind: 'verify' });
    if (stage >= 2 && stage <= 4) choices.push({ label: 'Can I ask my parents first?', kind: 'family' });
    if (stage >= 4 && stage <= 6) choices.push({ label: "I can't afford the ticket", kind: 'money' });
    if (stage >= 2) choices.push({ label: 'No thanks', kind: 'no' });
    if (stage >= 3) choices.push({ label: "I'll report you to the police", kind: 'police' });

    const wrap: CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-start', justifyContent: 'center', fontFamily: 'system-ui, -apple-system, sans-serif' };
    const phone: CSSProperties = { width: 'min(100%, 340px)', height: 560, borderRadius: 34, border: '10px solid #111', background: C.bg, display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 20px 40px -18px rgba(0,0,0,.4)' };

    return (
        <div ref={root} style={wrap}>
            <div style={phone}>
                <div style={{ background: C.head, color: '#fff', padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#f4c7a1', display: 'grid', placeItems: 'center', fontSize: 16 }}>👩🏻</div>
                    <div style={{ lineHeight: 1.2 }}>
                        <div style={{ fontSize: 14, fontWeight: 600 }}>Mira · Tervaxa HR</div>
                        <div style={{ fontSize: 11, opacity: 0.8 }}>{typing ? 'typing…' : 'online'}</div>
                    </div>
                </div>
                <div ref={scroller} style={{ flex: 1, overflowY: 'auto', padding: '12px 10px', display: 'flex', flexDirection: 'column', gap: 6, overscrollBehavior: 'contain' }}>
                    {!started && <div style={{ margin: 'auto', color: C.muted, fontSize: 13 }}>Mira is about to message you…</div>}
                    {msgs.map((m, i) => (
                        <div key={i} style={{
                            alignSelf: m.from === 'me' ? 'flex-end' : m.from === 'sys' ? 'center' : 'flex-start',
                            maxWidth: m.from === 'sys' ? '94%' : '82%',
                            background: m.from === 'me' ? C.bubbleMe : m.from === 'sys' ? (ending && GOOD[ending] ? '#e3f4e8' : '#fde8e8') : C.bubbleMira,
                            border: m.from === 'sys' ? `1px solid ${ending && GOOD[ending] ? C.green : C.red}` : 'none',
                            color: C.text, fontSize: 13.5, lineHeight: 1.35, padding: '6px 10px', borderRadius: 10,
                            boxShadow: '0 1px 0.5px rgba(0,0,0,.13)', fontWeight: m.from === 'sys' && i === msgs.findIndex((x) => x.from === 'sys') ? 700 : 400,
                        }}>{m.text}</div>
                    ))}
                    {typing && <div style={{ alignSelf: 'flex-start', background: C.bubbleMira, borderRadius: 10, padding: '6px 12px', color: C.muted, fontSize: 18, letterSpacing: 2 }}>···</div>}
                </div>
                <div style={{ padding: 8, display: 'flex', flexWrap: 'wrap', gap: 6, background: '#f0f2f5', minHeight: 52 }}>
                    {ending ? (
                        <button onClick={reset} style={chipStyle(true)}>↺ Try again</button>
                    ) : started && choices.map((c) => (
                        <button key={c.label} disabled={typing} onClick={() => choose(c)} style={{ ...chipStyle(c.kind === 'go'), opacity: typing ? 0.45 : 1 }}>{c.label}</button>
                    ))}
                </div>
            </div>
            <div style={{ width: 'min(100%, 300px)', fontSize: 14, lineHeight: 1.45 }}>
                <div style={{ fontWeight: 700, marginBottom: 6 }}>Red flags so far ({seen.length}/12)</div>
                {seen.length === 0 && <div style={{ color: C.muted }}>They show up here as Mira uses them.</div>}
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6 }}>
                    {seen.map((f) => (
                        <li key={f} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                            <span style={{ color: questioned.includes(f) ? C.green : C.red, fontWeight: 700 }}>{questioned.includes(f) ? '✓' : '⚑'}</span>
                            <span>{FLAGS[f]}</span>
                        </li>
                    ))}
                </ul>
                {seen.length > 0 && <div style={{ color: C.muted, fontSize: 12, marginTop: 10 }}>✓ = you pushed back when she used it</div>}
            </div>
        </div>
    );
}

function chipStyle(primary: boolean): CSSProperties {
    return {
        border: `1px solid ${primary ? '#075e54' : C.chipBorder}`, background: primary ? '#075e54' : C.chip, color: primary ? '#fff' : C.text,
        borderRadius: 999, padding: '6px 11px', fontSize: 12.5, cursor: 'pointer', lineHeight: 1.2,
    };
}
