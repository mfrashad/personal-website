import { useEffect, useRef, useState, type CSSProperties } from 'react';

// A working copy of my 2018 FreeCodeCamp TwitchTV tracker (github.com/mfrashad/twitchtv-online-tracker).
// Channel list and look are the original's. The Kraken API it used is gone, so the statuses are SAMPLE data:
// the two live rows are copied from my own 2018 screenshot of the app, everything else starts offline and
// can be flipped with its switch. Avatars are cropped from that same screenshot (none for the last two rows).
// "Today" mode shows what the real page does now: an "error" alert and three empty tabs.

type Live = { game: string; status: string } | null;
type Ch = { login: string; name: string; logo?: string; live: Live; from2018?: boolean };

const IMG = '/case-studies/twitchtv/avatars/';
const START: Ch[] = [
    { login: 'ESL_SC2', name: 'ESL_SC2', logo: 'esl_sc2.webp', live: { game: 'StarCraft II', status: 'RERUN: Polt vs. StarDust - Group C - IEM Cologne - StarCraft 2' }, from2018: true },
    { login: 'cretetion', name: 'cretetion', logo: 'cretetion.webp', live: null },
    { login: 'freecodecamp', name: 'FreeCodeCamp', logo: 'freecodecamp.webp', live: null },
    { login: 'storbeck', name: 'storbeck', logo: 'storbeck.webp', live: null },
    { login: 'habathcx', name: 'habathcx', logo: 'habathcx.webp', live: null },
    { login: 'OgamingSC2', name: 'OgamingSC2', logo: 'ogamingsc2.webp', live: { game: 'StarCraft II', status: 'GSL 2018 S1 RO16 GROUPE B' }, from2018: true },
    { login: 'RobotCaleb', name: 'RobotCaleb', live: null },
    { login: 'noobs2ninjas', name: 'noobs2ninjas', live: null },
];
const SAMPLE_LIVE = { game: 'Live (sample)', status: 'made-up status, flipped on here' };
const C = { page: '#383c4a', panel: '#4b5162', blue: '#5294e2', blueHover: '#4284c2', grey: '#7c818c' };
type Tab = 'all' | 'online' | 'offline';

export default function TwitchTrackerMini() {
    const [chs, setChs] = useState<Ch[]>(START);
    const [tab, setTab] = useState<Tab>('all');
    const [today, setToday] = useState(false);
    const [alertOpen, setAlertOpen] = useState(false);
    const [hood, setHood] = useState(false);
    const [hover, setHover] = useState(-1);
    const [narrow, setNarrow] = useState(false);
    const root = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = root.current;
        if (!el) return;
        const ro = new ResizeObserver(([e]) => setNarrow(e.contentRect.width < 540));
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    const flip = (i: number) =>
        setChs((list) => list.map((c, j) => (j !== i ? c : { ...c, live: c.live ? null : START[i].live ?? SAMPLE_LIVE })));

    const switchMode = (t: boolean) => {
        setToday(t);
        setAlertOpen(t);
    };

    // Same filters as initChannels(): all, .filter(live), .filter(!live)
    const rows = today ? [] : chs.map((c, i) => ({ c, i })).filter(({ c }) => (tab === 'all' ? true : tab === 'online' ? !!c.live : !c.live));
    const ids = chs.map((_, i) => `id${i + 1}`);
    const streams = chs.map((c, i) => ({ c, id: ids[i] })).filter(({ c }) => c.live);

    const mono: CSSProperties = { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: narrow ? 11 : 12.5, lineHeight: 1.55 };
    const chip = (on: boolean): CSSProperties => ({ ...mono, padding: '6px 10px', borderRadius: 6, border: '1.5px solid #1e1e1e', background: on ? '#1e1e1e' : '#fff', color: on ? '#fff' : '#1e1e1e', cursor: 'pointer' });
    const logo = narrow ? 44 : 60;

    return (
        <div ref={root} style={{ fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <span style={{ ...mono, background: '#fde68a', padding: '5px 9px', borderRadius: 6, border: '1.5px solid #1e1e1e' }}>Sample data · not live from Twitch</span>
                <div style={{ display: 'flex', gap: 6 }} role="group" aria-label="Which API">
                    <button type="button" style={chip(!today)} onClick={() => switchMode(false)}>2018 (sample data)</button>
                    <button type="button" style={chip(today)} onClick={() => switchMode(true)}>today's API</button>
                </div>
            </div>

            <div style={{ background: C.page, borderRadius: 8, padding: narrow ? '14px 8px' : '22px 16px', position: 'relative', minHeight: today ? 240 : undefined }}>
                <div style={{ maxWidth: 600, margin: '0 auto', background: C.panel, paddingBottom: 5 }}>
                    <div role="tablist" style={{ display: 'flex', borderBottom: '1px solid #ddd' }}>
                        {(['all', 'online', 'offline'] as Tab[]).map((t) => (
                            <button
                                key={t}
                                role="tab"
                                aria-selected={tab === t}
                                type="button"
                                onClick={() => setTab(t)}
                                style={{ flex: 1, border: 0, padding: '11px 0', fontSize: 14, cursor: 'pointer', color: '#fff', background: tab === t ? C.blue : 'transparent', fontFamily: 'inherit', textTransform: 'capitalize' }}
                            >
                                {t}
                            </button>
                        ))}
                    </div>
                    <div style={{ height: 20 }} />
                    {rows.map(({ c, i }) => {
                        const bg = c.live ? (hover === i ? C.blueHover : C.blue) : hover === i ? C.grey : 'transparent';
                        return (
                            <div key={c.login} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(-1)} style={{ display: 'flex', alignItems: 'center', background: bg, color: '#fff', minHeight: 70, padding: narrow ? '5px 8px' : '5px 0' }}>
                                <a href={`https://www.twitch.tv/${c.login}`} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', flex: 1, minWidth: 0, color: '#fff', textDecoration: 'none' }}>
                                    <div style={{ width: narrow ? 56 : 108, display: 'flex', justifyContent: 'center', flexShrink: 0 }}>
                                        {c.logo ? (
                                            <img src={IMG + c.logo} alt="" width={logo} height={logo} style={{ width: logo, height: logo, borderRadius: '50%', border: '1px solid #ddd' }} />
                                        ) : (
                                            <div aria-hidden style={{ width: logo, height: logo, borderRadius: '50%', border: '1px solid #ddd', background: '#2f3340', display: 'grid', placeItems: 'center', fontSize: logo * 0.4, color: '#aab' }}>
                                                {c.name[0]}
                                            </div>
                                        )}
                                    </div>
                                    {narrow ? (
                                        <div style={{ flex: 1, minWidth: 0, paddingLeft: 8 }}>
                                            <div style={{ fontSize: 15, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</div>
                                            <div style={{ fontSize: 12.5, opacity: 0.95, marginTop: 2 }}>
                                                {c.live ? (
                                                    <>
                                                        {c.live.game} : <small style={{ fontSize: 11 }}>{c.live.status}</small>
                                                    </>
                                                ) : (
                                                    'Offline'
                                                )}
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            <div style={{ width: 140, flexShrink: 0, fontSize: 18, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</div>
                                            <div style={{ flex: 1, minWidth: 0, textAlign: 'center', fontSize: 14, padding: '0 6px' }}>
                                                {c.live ? (
                                                    <>
                                                        {c.live.game} :<br />
                                                        <small style={{ fontSize: 11 }}>{c.live.status}</small>
                                                    </>
                                                ) : (
                                                    'Offline'
                                                )}
                                            </div>
                                        </>
                                    )}
                                </a>
                                <label title="Flip this channel's sample status" style={{ display: 'flex', alignItems: 'center', padding: '0 10px', cursor: 'pointer', flexShrink: 0 }}>
                                    <input type="checkbox" checked={!!c.live} onChange={() => flip(i)} aria-label={`${c.name} live (sample)`} style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }} />
                                    <span aria-hidden style={{ width: 34, height: 20, borderRadius: 10, background: c.live ? '#2b2f3a' : '#626879', position: 'relative', transition: 'background .2s', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.35)' }}>
                                        <span style={{ position: 'absolute', top: 3, left: c.live ? 17 : 3, width: 14, height: 14, borderRadius: 7, background: c.live ? '#9ef0b0' : '#d0d3da', transition: 'left .2s' }} />
                                    </span>
                                </label>
                            </div>
                        );
                    })}
                    {!today && rows.length === 0 && <div style={{ color: '#c9ccd6', textAlign: 'center', padding: '18px 0', fontSize: 14 }}>Nobody here. Flip a switch on the All tab.</div>}
                    <div style={{ height: today ? 20 : 0 }} />
                </div>

                {alertOpen && (
                    <div role="alertdialog" aria-label="Browser alert" style={{ position: 'absolute', top: narrow ? 60 : 70, left: '50%', transform: 'translateX(-50%)', width: 'min(300px, 86%)', background: '#fff', borderRadius: 10, boxShadow: '0 12px 40px rgba(0,0,0,.45)', padding: '14px 16px', color: '#1e1e1e' }}>
                        <div style={{ fontSize: 13, color: '#6b6a62', marginBottom: 4 }}>mfrashad.github.io says</div>
                        <div style={{ fontSize: 16, marginBottom: 12 }}>error</div>
                        <div style={{ textAlign: 'right' }}>
                            <button type="button" onClick={() => setAlertOpen(false)} style={{ background: '#1a73e8', color: '#fff', border: 0, borderRadius: 14, padding: '6px 18px', cursor: 'pointer' }}>
                                OK
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {today && (
                <div style={{ ...mono, marginTop: 10, padding: '8px 10px', borderRadius: 6, background: '#fdecea', color: '#b71c1c', overflowWrap: 'anywhere' }}>
                    GET https://api.twitch.tv/kraken/users?login=ESL_SC2,cretetion,… → <b>404</b>. The error callback runs alert("error"), and nothing else ever fills the tabs.
                </div>
            )}

            {/* Under the hood: the two requests and the join */}
            <div style={{ marginTop: 12, background: '#fff', border: '1.5px solid #1e1e1e', borderRadius: 8, padding: narrow ? 12 : 16 }}>
                <button type="button" onClick={() => setHood((h) => !h)} aria-expanded={hood} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', fontWeight: 700, fontSize: 15, color: '#1e1e1e', fontFamily: 'inherit' }}>
                    {hood ? '▾' : '▸'} Under the hood: two requests and a join
                </button>
                {hood && (
                    <div style={{ ...mono, marginTop: 10, display: 'grid', gap: 10, color: '#1e1e1e' }}>
                        <div>
                            <b>① who are they?</b>
                            <div style={{ wordBreak: 'break-all' }}>GET /kraken/users?login={chs.map((c) => c.login).join(',')}</div>
                            <div style={{ color: '#55524a' }}>→ users: [{chs.slice(0, 2).map((c, i) => `{ _id: "${ids[i]}", display_name: "${c.name}" }`).join(', ')}, … {chs.length} in all]</div>
                        </div>
                        <div>
                            <b>② who is streaming?</b>
                            <div style={{ wordBreak: 'break-all' }}>GET /kraken/streams/?stream_type=all&channel={ids.join(',')}</div>
                            <div style={{ color: '#55524a' }}>
                                → streams: [{streams.length === 0 ? '' : streams.map(({ c, id }) => `{ channel: { _id: "${id}", game: "${c.live!.game}" } }`).join(', ')}] <i>(only live channels come back: {streams.length})</i>
                            </div>
                        </div>
                        <div>
                            <b>③ the join, in initChannels()</b>
                            <div style={{ color: '#55524a' }}>for every user, look for a stream with the same _id. Found → live = {'{ game, status }'}, not found → live = null. Then three lists: all, live, not live.</div>
                        </div>
                        <div style={{ color: '#8a877d' }}>Same shape as the 2018 responses, trimmed. The ids are placeholders.</div>
                    </div>
                )}
            </div>
        </div>
    );
}
