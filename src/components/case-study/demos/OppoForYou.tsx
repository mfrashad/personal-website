import { useMemo, useState } from 'react';

// A small copy of OPPO's grid with twelve real listings from the live feed (14 Dec 2026 refresh).
// Each one carries the verdict the AI scorer gave it: a 0-100 fit score, eligible yes/no/unknown,
// and the blockers it found in the listing's own eligibility text. "For you" uses the same rule
// as the real site: score 55+, not ruled out, and no unresolved blocker. Nothing is fetched.

type Opp = {
    title: string;
    type: 'fellowship' | 'grant' | 'award' | 'course' | 'scholarship';
    deadline: string | null; // YYYY-MM-DD, null = rolling
    score: number;
    eligible: 'yes' | 'no' | 'unknown';
    blockers: string[];
    why: string;
    funding: string | null;
    funded: boolean;
    effort: 'light' | 'moderate' | 'heavy' | null;
    time: string | null;
};

const OPPS: Opp[] = [
    { title: 'Astra Fellowship 2027: AI safety research at Constellation, Berkeley', type: 'fellowship', deadline: null, score: 98, eligible: 'yes', blockers: [], why: 'A premier AI safety research fellowship squarely aligned with your focus on AI safety and alignment.', funding: 'Fully funded', funded: true, effort: 'light', time: '5 months, in person' },
    { title: 'Microsoft Imagine Cup 2027', type: 'award', deadline: '2027-02-28', score: 95, eligible: 'yes', blockers: [], why: 'A global competition with funding, credits and visibility that fits an early-stage AI startup founder.', funding: 'Up to US$250,000', funded: true, effort: 'light', time: null },
    { title: 'EA Funds grants for high-impact projects', type: 'grant', deadline: null, score: 95, eligible: 'yes', blockers: [], why: 'Funds AI safety and alignment projects with no geographic restrictions on applicants.', funding: '$1,000 to $500,000', funded: true, effort: 'moderate', time: null },
    { title: 'Mozilla Foundation Fellowship 2027–2028', type: 'fellowship', deadline: '2027-03-12', score: 94, eligible: 'yes', blockers: [], why: 'Strong fit for an AI builder seeking funding to build trustworthy, public-interest technology.', funding: 'Up to US$125,000', funded: true, effort: 'moderate', time: '12 months' },
    { title: 'Cambridge Digital Minds Fellowship 2027', type: 'fellowship', deadline: '2027-01-31', score: 90, eligible: 'yes', blockers: [], why: 'Aligned with AI safety, governance and digital minds research.', funding: '£1,000 per week', funded: true, effort: 'light', time: '12 weeks, in person' },
    { title: 'Google 5-Day AI Evaluation Intensive', type: 'course', deadline: null, score: 90, eligible: 'yes', blockers: [], why: 'A free, global course on testing and evaluating AI agents, close to your daily work.', funding: null, funded: false, effort: 'light', time: '5 days, remote' },
    { title: 'Harvard Berkman Klein Center Fellowship 2027–2028', type: 'fellowship', deadline: '2027-01-08', score: 88, eligible: 'yes', blockers: [], why: 'A fellowship aligned with AI governance work, open to practitioners worldwide.', funding: 'Up to $75,000', funded: true, effort: 'moderate', time: '12 months, in person' },
    { title: "ITU Secretary-General's Youth Advisory Board", type: 'fellowship', deadline: '2027-01-15', score: 82, eligible: 'unknown', blockers: ['Aged 18–28 as of 1 June 2027'], why: 'Strong fit with technology governance, but the age limit needs checking.', funding: 'Partly funded', funded: false, effort: 'light', time: '2 years, hybrid' },
    { title: 'CFI AI Research Fellowship 2027', type: 'fellowship', deadline: '2027-03-01', score: 78, eligible: 'unknown', blockers: ['Requires mid-career or senior research or policy experience'], why: 'Matches AI and governance interests, but asks for mid-career experience.', funding: 'Up to US$50,000', funded: true, effort: 'moderate', time: '12 months, remote' },
    { title: 'Fulbright U.S.–ASEAN Visiting Scholar Award', type: 'fellowship', deadline: null, score: 0, eligible: 'no', blockers: ['Requires Singaporean citizenship or permanent residency'], why: 'The listing asks for Singaporean citizenship or permanent residency.', funding: null, funded: true, effort: null, time: null },
    { title: "Notre Dame Provost's Postdoctoral Fellowship", type: 'fellowship', deadline: null, score: 0, eligible: 'no', blockers: ['Requires a completed or near-completion PhD'], why: 'A postdoctoral fellowship, so it needs a doctorate.', funding: '$75,000 salary', funded: true, effort: null, time: '2 years' },
    { title: 'European Court of Auditors paid traineeships', type: 'scholarship', deadline: null, score: 0, eligible: 'no', blockers: ['Requires nationality of an EU member state'], why: 'The listing is for nationals of EU member states.', funding: 'Paid', funded: true, effort: null, time: null }
];

const TYPE: Record<Opp['type'], { label: string; bg: string; fg: string }> = {
    fellowship: { label: '🚀 Fellowship', bg: '#9b5de5', fg: '#fff' },
    grant: { label: '💰 Grant', bg: '#06d6a0', fg: '#000' },
    award: { label: '🏆 Award', bg: '#ffc44d', fg: '#000' },
    course: { label: '📚 Course', bg: '#4cc9f0', fg: '#000' },
    scholarship: { label: '🎓 Scholarship', bg: '#4361ee', fg: '#fff' }
};

const isForYou = (o: Opp) => o.score >= 55 && o.eligible !== 'no' && !(o.eligible === 'unknown' && o.blockers.length > 0);
const fmt = (d: string | null) => (d ? new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : 'Rolling');

const S = {
    wrap: { background: '#fff7e7', borderRadius: 16, padding: 14, fontFamily: "'DM Sans', system-ui, sans-serif", color: '#111' } as const,
    brut: { border: '3px solid #000', borderRadius: 14, background: '#fff', boxShadow: '4px 4px 0 #000' } as const,
    chip: { display: 'inline-flex', alignItems: 'center', gap: 4, border: '2px solid #000', borderRadius: 99, padding: '1px 8px', fontSize: 11, fontWeight: 700, lineHeight: '16px', whiteSpace: 'nowrap' } as const
};

function Toggle({ on, onClick, children, color = '#e84855' }: { on: boolean; onClick: () => void; children: React.ReactNode; color?: string }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={on}
            style={{ ...S.chip, fontSize: 12.5, padding: '5px 12px', cursor: 'pointer', background: on ? color : '#fff', color: on ? '#fff' : '#111', boxShadow: on ? 'none' : '2px 2px 0 #000', transform: on ? 'translate(2px,2px)' : 'none', fontFamily: 'inherit' }}
        >
            {children}
        </button>
    );
}

export default function OppoForYou() {
    const [forYou, setForYou] = useState(false);
    const [funded, setFunded] = useState(false);
    const [light, setLight] = useState(false);
    const [sort, setSort] = useState<'fit' | 'deadline'>('deadline');
    const [open, setOpen] = useState<string | null>(null);

    const list = useMemo(() => {
        const L = OPPS.filter((o) => (!forYou || isForYou(o)) && (!funded || o.funded) && (!light || o.effort === 'light'));
        const key = (o: Opp) => (o.deadline ? Date.parse(o.deadline) : Infinity);
        return [...L].sort((a, b) => (sort === 'fit' ? b.score - a.score : key(a) - key(b) || b.score - a.score));
    }, [forYou, funded, light, sort]);

    return (
        <div style={S.wrap}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 12 }}>
                <Toggle on={forYou} onClick={() => setForYou(!forYou)} color="#9b5de5">⭐ For you</Toggle>
                <Toggle on={funded} onClick={() => setFunded(!funded)} color="#06a77d">💰 Funded</Toggle>
                <Toggle on={light} onClick={() => setLight(!light)} color="#2b8fd6">🪶 Light effort</Toggle>
                <span style={{ flex: 1 }} />
                <label style={{ fontSize: 12.5, fontWeight: 700, display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                    Sort
                    <select value={sort} onChange={(e) => setSort(e.target.value as 'fit' | 'deadline')} style={{ ...S.chip, fontSize: 12.5, padding: '4px 8px', background: '#fff', fontFamily: 'inherit' }}>
                        <option value="deadline">deadline</option>
                        <option value="fit">best fit</option>
                    </select>
                </label>
            </div>
            <div style={{ fontSize: 12, color: 'rgba(0,0,0,.6)', margin: '0 2px 10px' }}>
                Showing <b>{list.length}</b> of {OPPS.length} real listings. Tap a card to see what the scorer said.
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
                {list.map((o) => {
                    const t = TYPE[o.type];
                    const fy = isForYou(o);
                    const isOpen = open === o.title;
                    return (
                        <button
                            type="button"
                            key={o.title}
                            onClick={() => setOpen(isOpen ? null : o.title)}
                            aria-expanded={isOpen}
                            style={{ ...S.brut, padding: 0, textAlign: 'left', cursor: 'pointer', overflow: 'hidden', display: 'flex', flexDirection: 'column', fontFamily: 'inherit', color: '#111', opacity: o.eligible === 'no' ? 0.72 : 1 }}
                        >
                            <div style={{ background: t.bg, color: t.fg, borderBottom: '3px solid #000', padding: '5px 10px', fontSize: 11.5, fontWeight: 800, display: 'flex', justifyContent: 'space-between' }}>
                                <span>{t.label}{fy ? ` · ⭐ ${o.score}` : ''}</span>
                            </div>
                            <div style={{ padding: '10px 10px 12px', display: 'flex', flexDirection: 'column', gap: 7, flex: 1 }}>
                                <div style={{ fontWeight: 800, fontSize: 14, lineHeight: 1.25, fontFamily: "'Poppins', system-ui, sans-serif" }}>{o.title}</div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                                    <span style={{ ...S.chip, background: o.deadline ? '#fff' : '#cdeffd' }}>{o.deadline ? '📅 ' : '🔄 '}{fmt(o.deadline)}</span>
                                    {o.funding && <span style={{ ...S.chip, background: o.funded ? '#b8f2e0' : '#eee' }}>{o.funding}</span>}
                                    {o.effort === 'light' && <span style={{ ...S.chip, background: '#fff3c4' }}>🪶 Light apply</span>}
                                    {o.eligible === 'no' && <span style={{ ...S.chip, background: '#ffd6db' }}>🚫 Not eligible</span>}
                                    {o.eligible === 'unknown' && <span style={{ ...S.chip, background: '#ffe9c7' }}>⚠️ Check eligibility</span>}
                                </div>
                                {isOpen && (
                                    <div style={{ borderTop: '2px dashed rgba(0,0,0,.2)', paddingTop: 7, fontSize: 12.5, lineHeight: 1.4 }}>
                                        {o.blockers.length > 0 && (
                                            <div style={{ color: '#b3261e', fontWeight: 700, marginBottom: 4 }}>Blocker: {o.blockers.join(' · ')}</div>
                                        )}
                                        <div style={{ color: 'rgba(0,0,0,.72)' }}>{o.why}</div>
                                        {o.time && <div style={{ marginTop: 4, fontWeight: 700 }}>⏱ {o.time}</div>}
                                    </div>
                                )}
                            </div>
                        </button>
                    );
                })}
            </div>
            {list.length === 0 && <div style={{ ...S.brut, padding: 18, textAlign: 'center', fontWeight: 700 }}>Nothing matches all three. Turn one off.</div>}
        </div>
    );
}
