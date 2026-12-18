import { useMemo, useRef, useState, type CSSProperties } from 'react';

// A pocket version of the clublist.my home page: category chips + search over a
// 24-club slice of the real src/data/clubs.json (87 clubs). Text is copied from the
// data as-is; images are the site's own cover/logo files, shrunk to small webp.
// The "grass" button is the site's easter egg with its real milestone messages.

type Club = { s: string; n: string; cat: string; city: string; state: string; free: boolean; v: boolean; when: string | null; t: string };

const CLUBS: Club[] = [
    { s: 'malaysian-ai-run-club', n: 'Malaysian AI Run Club', cat: 'running', city: 'Kuala Lumpur', state: 'Kuala Lumpur', free: true, v: true, when: 'Monday 7:00pm', t: 'AI community run & walk at AICB — tech folks hitting the pavement together' },
    { s: 'bjs-run-club', n: 'BJS Run Club', cat: 'running', city: 'Bukit Jalil', state: 'Kuala Lumpur', free: true, v: true, when: 'Monday 8:30pm', t: 'High-energy Bukit Jalil mega-crew with social and speed nights' },
    { s: 'windrunners', n: 'Windrunners', cat: 'running', city: 'Desa ParkCity', state: 'Kuala Lumpur', free: true, v: true, when: 'Tuesday 7:30pm', t: 'Lively Desa ParkCity crew with free drinks and lucky-draw prizes' },
    { s: 'journey-run-club', n: 'Journey Run Club', cat: 'running', city: 'Sri Hartamas', state: 'Kuala Lumpur', free: true, v: true, when: 'Monday 8:15pm', t: 'Beginner-welcoming Monday-night club with split pace groups' },
    { s: 'swift-tuesdays', n: 'Swift Tuesdays', cat: 'running', city: 'Jalan Duta', state: 'Kuala Lumpur', free: true, v: false, when: 'Tuesday 8:15pm', t: 'Short, easy Tuesday-night social run at Jalan Duta' },
    { s: 'run-the-howei', n: 'Run the Howei', cat: 'running', city: 'George Town', state: 'Penang', free: true, v: true, when: 'Friday 6:15pm', t: 'Inclusive Friday-evening run club at Gurney Bay with guide runners' },
    { s: 'moiruns', n: 'MOIRUNS Run Club', cat: 'running', city: 'Johor Bahru', state: 'Johor', free: true, v: true, when: 'Saturday 7:30am', t: 'Free Saturday-morning 5K with coffee and conversation after' },
    { s: 'raonner-kuching', n: 'Raonner Run Club', cat: 'running', city: 'Kuching', state: 'Sarawak', free: true, v: true, when: null, t: 'Kuching (Cat City) social run club' },
    { s: 'akurun-melaka', n: 'AKURUN Running Community', cat: 'running', city: 'Melaka City', state: 'Melaka', free: true, v: true, when: null, t: "Melaka City's local running community hosting regular group runs" },
    { s: 'chessy-night-club', n: 'Chessy Night Club', cat: 'board-game', city: 'Kuala Lumpur', state: 'Kuala Lumpur', free: true, v: true, when: 'Friday 8:30pm–12am', t: 'Weeknight chess at Flint Cafe — all levels, all welcome' },
    { s: 'friends-who-chess', n: 'Friends Who Chess', cat: 'board-game', city: 'Bangsar', state: 'Kuala Lumpur', free: true, v: true, when: null, t: 'Social chess events in KL & PJ — all levels, all ages' },
    { s: 'jom-mahjong', n: 'Jom Mahjong', cat: 'board-game', city: 'Kuala Lumpur', state: 'Kuala Lumpur', free: true, v: true, when: null, t: 'Spreading the love of Mahjong in Malaysia — beginners welcome' },
    { s: 'kuala-lumpur-reads', n: 'Kuala Lumpur Reads', cat: 'book', city: 'Kuala Lumpur', state: 'Kuala Lumpur', free: true, v: true, when: 'Saturday 8:30–10:30am', t: 'Silent reading at Perdana Botanical Garden every Saturday morning' },
    { s: 'book-and-bru-club', n: 'Book & Bru Club', cat: 'book', city: 'Klang Valley', state: 'Kuala Lumpur', free: false, v: true, when: null, t: 'A Klang Valley book club for readers who love good conversation' },
    { s: 'eat-books-club', n: 'Eat Books Club', cat: 'book', city: 'Kuala Lumpur', state: 'Kuala Lumpur', free: false, v: true, when: 'Monthly', t: 'Themed monthly reads in cafés, with hikes, swims, and good company' },
    { s: 'pickle-pagi', n: 'Pickle Pagi', cat: 'fitness', city: 'Klang Valley', state: 'Kuala Lumpur', free: false, v: true, when: 'Daily', t: 'Daily pickleball across KL & Selangor for just RM6' },
    { s: 'rex-ladies-muay-thai', n: 'Rex Community — Ladies Muay Thai', cat: 'fitness', city: 'Kuala Lumpur', state: 'Kuala Lumpur', free: false, v: true, when: null, t: 'Women-only Muay Thai with park-to-park runs every 2 months' },
    { s: 'crafternoon-club', n: 'Crafternoon Club', cat: 'arts', city: 'Kuala Lumpur', state: 'Kuala Lumpur', free: true, v: true, when: null, t: 'Cozy craft meetups for yarn, journals, stickers, paint, and more' },
    { s: 'sinema-raya', n: 'Sinema Raya', cat: 'arts', city: 'Kuala Lumpur', state: 'Kuala Lumpur', free: true, v: true, when: 'Fortnightly', t: 'In-person film circle every fortnight — movies, talk, mingle' },
    { s: 'kolektif-kucing', n: 'Kolektif Kucing', cat: 'social', city: 'Kampung Attap', state: 'Kuala Lumpur', free: true, v: true, when: null, t: "A third space for cool cat people in Kampung Attap — adopt, don't shop" },
    { s: 'build-for-public', n: 'Build for Public', cat: 'ai-builder', city: 'Kuala Lumpur', state: 'Kuala Lumpur', free: true, v: true, when: 'Monthly', t: 'Open-source movement shipping tech for the public good — monthly KL co-builds' },
    { s: 'ai-tinkerers-kl', n: 'AI Tinkerers KL', cat: 'ai-builder', city: 'Kuala Lumpur', state: 'Kuala Lumpur', free: true, v: true, when: null, t: 'KL chapter of the global AI engineers community — demos, code, technical talks' },
    { s: 'coderpuffs', n: 'CoderPuffs', cat: 'ai-builder', city: 'Kuala Lumpur', state: 'Kuala Lumpur', free: true, v: true, when: null, t: 'Women-first coding and AI community — learning while café-hopping' },
    { s: 'kracked-devs', n: 'Kracked Devs', cat: 'tech', city: 'Kuala Lumpur', state: 'Kuala Lumpur', free: true, v: true, when: null, t: 'Level up through bounties, bootcamps, hackathons, and apprenticeships' },
];

const CATS = [
    { slug: 'running', label: 'Running Clubs', emoji: '🏃' },
    { slug: 'book', label: 'Book Clubs', emoji: '📚' },
    { slug: 'ai-builder', label: 'AI Builders', emoji: '🤖' },
    { slug: 'board-game', label: 'Board Game Clubs', emoji: '♟️' },
    { slug: 'fitness', label: 'Sports & Fitness', emoji: '🏋️' },
    { slug: 'social', label: 'Social & Community', emoji: '🫂' },
    { slug: 'arts', label: 'Arts & Creative', emoji: '🎨' },
    { slug: 'tech', label: 'Tech & Dev', emoji: '💻' },
];
const CAT_LABEL: Record<string, string> = Object.fromEntries(CATS.map((c) => [c.slug, c.label]));

// Milestones copied from the site's touch-grass.tsx
const MILESTONES: [number, string][] = [
    [100, 'Okay, now go actually touch grass 🌳'],
    [50, 'Touch-grass champion 🏆'],
    [25, 'Seasoned outdoorsist 🥾'],
    [10, 'Certified outdoorsy 🌿'],
    [3, 'Mmm, fresh air 🍃'],
    [1, 'Welcome outside 🌱'],
];

const G = { accent: '#2d7a3a', accentDark: '#1f5e2b', soft: '#c8eacb', border: '#d0e4d2', fg: '#141f14', muted: '#4d6450', surface: '#fafffe', bg: '#e8f2e9' };
const IMG = '/case-studies/clublist/clubs/';

function Card({ c }: { c: Club }) {
    return (
        <div style={{ position: 'relative', background: G.surface, border: `1px solid ${G.border}`, borderRadius: 12, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <div style={{ height: 64, background: G.soft }}>
                <img src={`${IMG}${c.s}-c.webp`} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            </div>
            {!c.v && (
                <span style={{ position: 'absolute', top: 6, left: 6, fontFamily: 'ui-monospace, monospace', fontSize: 9, padding: '2px 5px', borderRadius: 4, background: 'rgba(255,255,255,.9)', color: G.muted }}>unverified</span>
            )}
            <img src={`${IMG}${c.s}-l.webp`} alt="" loading="lazy" style={{ width: 44, height: 44, borderRadius: '50%', border: '3px solid #fff', margin: '-24px auto 0', background: '#fff', objectFit: 'cover', display: 'block', position: 'relative' }} />
            <div style={{ padding: '4px 10px 10px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 13, lineHeight: 1.25, color: G.fg }}>{c.n}</div>
                <div style={{ fontSize: 11, lineHeight: 1.4, color: G.muted, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{c.t}</div>
                {c.when && <div style={{ fontSize: 10.5, color: G.muted }}>🕒 {c.when}</div>}
                <div style={{ display: 'flex', gap: 4, justifyContent: 'center', flexWrap: 'wrap', marginTop: 'auto', paddingTop: 2 }}>
                    <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 99, background: G.soft, color: G.accentDark, fontWeight: 600 }}>{c.city}</span>
                    <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 99, background: '#eef3ee', color: G.muted }}>{c.free ? 'Free' : 'Paid'}</span>
                </div>
            </div>
        </div>
    );
}

export default function ClubFilter() {
    const [cat, setCat] = useState<string | null>(null);
    const [q, setQ] = useState('');
    const [count, setCount] = useState(0);
    const [toast, setToast] = useState<string | null>(null);
    const [bursts, setBursts] = useState<number[]>([]);
    const seq = useRef(0);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const shown = useMemo(() => {
        const words = q.toLowerCase().split(/\s+/).filter(Boolean);
        return CLUBS.filter((c) => {
            if (cat && c.cat !== cat) return false;
            const hay = `${c.n} ${c.city} ${c.state} ${c.t} ${CAT_LABEL[c.cat]} ${c.free ? 'free' : 'paid'}`.toLowerCase();
            return words.every((w) => hay.includes(w));
        });
    }, [cat, q]);

    const touch = () => {
        const next = count + 1;
        setCount(next);
        const msg = (MILESTONES.find(([t]) => next >= t) ?? MILESTONES[MILESTONES.length - 1])[1];
        setToast(`${msg} · ×${next}`);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setToast(null), 1800);
        const id = seq.current++;
        setBursts((b) => [...b, id]);
        setTimeout(() => setBursts((b) => b.filter((x) => x !== id)), 900);
    };

    const chip = (active: boolean): CSSProperties => ({
        flex: '0 0 auto', border: `1px solid ${active ? G.accent : 'transparent'}`, background: active ? G.accent : G.soft, color: active ? '#fff' : G.accentDark,
        borderRadius: 99, padding: '6px 11px', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap',
    });

    return (
        <div style={{ background: `linear-gradient(180deg, #dcebf3 0%, ${G.bg} 55%)`, borderRadius: 14, padding: 'clamp(12px, 3vw, 22px)', fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif', color: G.fg, maxWidth: '100%', boxSizing: 'border-box', overflow: 'hidden' }}>
            <style>{`@keyframes cf-sprout { 0% { transform: translate(0,0) rotate(0) scale(.4); opacity: 0 } 40% { opacity: 1; transform: translate(var(--dx), -38px) rotate(var(--r)) scale(1) } 100% { opacity: 0; transform: translate(var(--dx), 10px) rotate(var(--r)) scale(.9) } }`}</style>
            <div style={{ fontWeight: 800, fontSize: 'clamp(22px, 4.5vw, 32px)', letterSpacing: '-0.03em', lineHeight: 1.1 }}>
                Find your people.<br />Touch{' '}
                <span style={{ position: 'relative', display: 'inline-block' }}>
                    <button type="button" onClick={touch} aria-label={`Touch grass. Touched ${count} times.`} style={{ font: 'inherit', letterSpacing: 'inherit', color: G.accent, background: 'none', border: 0, padding: 0, cursor: 'pointer', textDecoration: 'underline dotted', textUnderlineOffset: 6, textDecorationThickness: 2 }}>grass</button>
                    <span aria-hidden="true" style={{ position: 'absolute', left: '50%', top: 4, pointerEvents: 'none' }}>
                        {bursts.map((b) => Array.from({ length: 7 }, (_, i) => (
                            <svg key={`${b}-${i}`} width="14" height="14" viewBox="0 0 24 24" style={{ position: 'absolute', animation: 'cf-sprout .9s ease-out forwards', ['--dx' as string]: `${(i - 3) * 12}px`, ['--r' as string]: `${(i - 3) * 9}deg` } as CSSProperties}>
                                <path d="M12 22 C11 16 11 10 12 5 M12 22 C9 16 7 13 5 9 M12 22 C15 16 17 13 19 9" stroke={['#2d7a3a', '#3f9150', '#5aa86a'][i % 3]} strokeWidth="2.4" strokeLinecap="round" fill="none" />
                            </svg>
                        )))}
                    </span>
                    {toast && (
                        <span style={{ position: 'absolute', left: 0, top: '100%', marginTop: 6, whiteSpace: 'nowrap', background: G.accent, color: '#fff', borderRadius: 99, padding: '4px 10px', fontSize: 11.5, fontWeight: 600, letterSpacing: 0, fontFamily: 'ui-monospace, monospace', zIndex: 3 }}>{toast}</span>
                    )}
                </span>.
            </div>

            <div style={{ display: 'flex', gap: 6, overflowX: 'auto', margin: '16px -4px 10px', padding: '2px 4px 6px', WebkitOverflowScrolling: 'touch' }}>
                <button type="button" style={chip(cat === null)} onClick={() => setCat(null)}>All</button>
                {CATS.map((c) => (
                    <button key={c.slug} type="button" style={chip(cat === c.slug)} onClick={() => setCat(cat === c.slug ? null : c.slug)}>
                        {c.label} {c.emoji}
                    </button>
                ))}
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fff', border: `1px solid ${G.border}`, borderRadius: 10, padding: '8px 12px' }}>
                <span aria-hidden="true" style={{ fontSize: 14, opacity: 0.6 }}>🔍</span>
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search clubs, cities, vibes…" style={{ border: 0, outline: 'none', flex: 1, minWidth: 0, fontSize: 14, fontFamily: 'inherit', background: 'transparent', color: G.fg }} />
                {q && <button type="button" onClick={() => setQ('')} style={{ border: 0, background: 'none', cursor: 'pointer', color: G.muted, fontSize: 13 }}>clear</button>}
            </label>

            <div style={{ fontSize: 12, color: G.muted, margin: '10px 2px 8px', fontFamily: 'ui-monospace, monospace' }}>
                {shown.length} of {CLUBS.length} clubs in this sample · the live site has 87
            </div>

            <div style={{ height: 'clamp(380px, 60vh, 520px)', overflowY: 'auto', borderRadius: 10, paddingRight: 2 }}>
                {shown.length ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(150px, 44%), 1fr))', gap: 10 }}>
                        {shown.map((c) => <Card key={c.s} c={c} />)}
                    </div>
                ) : (
                    <div style={{ textAlign: 'center', padding: '60px 10px', color: G.muted, fontSize: 14 }}>
                        No clubs match that yet. On the real site this is where you'd hit “Know a club? Add it”.
                    </div>
                )}
            </div>
        </div>
    );
}
