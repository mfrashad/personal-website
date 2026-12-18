import { useState, type CSSProperties } from 'react';

// iOASIS, rebuilt as a click-through: the native home screen and drawer from the repo
// (navigation/MainTabNavigator.js + constants/ScreenUrls.js). Each drawer item opened one of
// UTP's existing library web pages in a WebView; here the "WebView" shows which site it was.

const BLUE = '#004B85';
const ACTIVE = '#2196f3';

type Item = { title: string; host: string; what: string };

// Order and titles from constants/ScreenUrls.js; hosts from the same file.
const SERVICES: Item[] = [
    { title: 'iScan Search Engine', host: 'mulibrary.utp.edu.my', what: 'the library catalogue search' },
    { title: 'My Library Account', host: 'sierra-app.utp.edu.my', what: 'the library system login for your account' },
    { title: 'A-Z Database List', host: 'libguides.utp.edu.my', what: 'the list of research databases' },
    { title: 'Remote Access', host: 'libguides.utp.edu.my', what: 'the guide to using the databases off campus' },
    { title: 'Room Booking', host: 'ibest.utp.edu.my', what: 'discussion room booking' },
    { title: 'Interlibrary Loan (ILL)', host: 'libguides.utp.edu.my', what: 'the interlibrary loan page' },
    { title: 'Appointment with Librarian', host: 'ibest.utp.edu.my', what: 'booking a slot with a librarian' },
    { title: 'Calendar & Event', host: 'ibest.utp.edu.my', what: 'the library events calendar' },
    { title: 'Live Chat', host: 'libguides.utp.edu.my', what: 'chat with the library' },
    { title: 'Enquiry', host: 'libanswers.utp.edu.my', what: 'the iOASIS enquiry page' },
    { title: 'Feedback', host: 'utp.libsurveys.com', what: 'the iOASIS feedback survey' },
    { title: 'FAQ', host: 'libanswers.utp.edu.my', what: 'the library FAQ' },
];

type Screen = { kind: 'home' } | { kind: 'web'; i: number } | { kind: 'qr' };

const bar = (w: string, op = 1): CSSProperties => ({ height: 9, width: w, borderRadius: 5, background: '#e3e8ef', opacity: op, margin: '8px 0' });

export default function IoasisDrawer() {
    const [screen, setScreen] = useState<Screen>({ kind: 'home' });
    const [open, setOpen] = useState(false);
    const [toast, setToast] = useState('');

    const go = (s: Screen) => { setScreen(s); setOpen(false); setToast(''); };
    const title = screen.kind === 'home' ? 'Home' : screen.kind === 'qr' ? 'QR Scanner' : SERVICES[screen.i].title;

    const drawerItem = (label: string, active: boolean, onClick: () => void, key: string) => (
        <button key={key} type="button" onClick={onClick} style={{
            display: 'block', width: '100%', textAlign: 'left', border: 'none', font: 'inherit', fontSize: 13.5, cursor: 'pointer',
            padding: '11px 16px', background: active ? 'rgba(0,0,0,.04)' : '#fff', color: active ? ACTIVE : '#222', fontWeight: active ? 700 : 400,
        }}>{label}</button>
    );

    return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'center', justifyContent: 'center', fontFamily: 'Roboto, Manrope, system-ui, sans-serif' }}>
            {/* phone */}
            <div style={{ width: 300, maxWidth: '100%', background: '#111', borderRadius: 34, padding: '14px 10px', boxShadow: '0 12px 30px rgba(0,0,0,.25)', flex: '0 0 auto' }}>
                <div style={{ position: 'relative', height: 540, borderRadius: 18, overflow: 'hidden', background: '#fff' }}>
                    <div style={{ height: 20, background: '#00375f', color: '#fff', fontSize: 10, padding: '3px 10px' }}>11:10</div>
                    <div style={{ height: 50, background: BLUE, display: 'flex', alignItems: 'center', color: '#fff', position: 'relative' }}>
                        {screen.kind === 'qr' ? (
                            <button type="button" aria-label="Back" onClick={() => go({ kind: 'home' })} style={{ background: 'none', border: 'none', color: '#fff', fontSize: 22, padding: '0 14px', cursor: 'pointer' }}>←</button>
                        ) : (
                            <button type="button" aria-label="Open menu" onClick={() => setOpen(true)} style={{ background: 'none', border: 'none', padding: '0 14px', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 4 }}>
                                {[0, 1, 2].map((k) => <span key={k} style={{ display: 'block', width: 22, height: 3, background: '#fff', borderRadius: 2 }} />)}
                            </button>
                        )}
                        <div style={{ position: 'absolute', left: 56, right: 56, textAlign: 'center', fontSize: 16, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', pointerEvents: 'none' }}>{title}</div>
                    </div>

                    <div style={{ position: 'absolute', top: 70, left: 0, right: 0, bottom: 0, overflowY: 'auto' }}>
                        {screen.kind === 'home' && (
                            <div>
                                <img src="/case-studies/ioasis/ads-banner.webp" alt="iOASIS 'Life Goes Mobile' banner" style={{ width: '100%', display: 'block', marginTop: 10 }} />
                                <div style={{ margin: '10px 10px 0', background: BLUE, color: '#fff', textAlign: 'center', padding: '5px 0', fontSize: 15 }}>Today's Opening Hour</div>
                                <div style={{ padding: '10px 12px 14px', fontSize: 11.5, lineHeight: 1.6, color: '#222' }}>
                                    <div>Information Resource Centre | OPEN | 9:30am - 1pm</div>
                                    <div>IRC Study Space Pocket C | 24HOURS | 24 Hours</div>
                                    <div style={{ fontSize: 10, color: '#8a8f98', marginTop: 4 }}>live from LibCal in the app, copied from the promo shot here</div>
                                </div>
                                <img src="/case-studies/ioasis/footer.webp" alt="" style={{ width: '100%', display: 'block' }} />
                                <div style={{ background: BLUE, color: '#fff', textAlign: 'center', fontWeight: 700, fontSize: 12, padding: '10px 0 40px', lineHeight: 1.8 }}>
                                    <div>Information Resource Centre</div>
                                    <div>Universiti Teknologi PETRONAS</div>
                                    <div style={{ display: 'flex', gap: 14, justifyContent: 'center', marginTop: 4, fontSize: 11 }}>
                                        {['f', 'ig', 't'].map((s) => <span key={s} style={{ width: 22, height: 22, borderRadius: 11, border: '1.5px solid #fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{s}</span>)}
                                    </div>
                                </div>
                            </div>
                        )}
                        {screen.kind === 'web' && (
                            <div style={{ padding: 14 }}>
                                <div style={{ display: 'inline-block', fontSize: 11, background: '#eef2f7', color: '#3a4656', borderRadius: 999, padding: '4px 10px', fontFamily: 'ui-monospace, monospace' }}>🔒 {SERVICES[screen.i].host}</div>
                                <div style={{ marginTop: 14, fontSize: 13, color: '#222', lineHeight: 1.5 }}>
                                    This screen is a WebView of <strong>{SERVICES[screen.i].what}</strong>, the same page the library already ran on the web.
                                </div>
                                <div style={{ marginTop: 14 }}>
                                    <div style={bar('70%')} /><div style={bar('92%')} /><div style={bar('84%')} /><div style={bar('60%')} />
                                    <div style={{ height: 90, borderRadius: 8, background: '#eef2f7', margin: '14px 0' }} />
                                    <div style={bar('88%', 0.7)} /><div style={bar('75%', 0.7)} /><div style={bar('50%', 0.7)} />
                                </div>
                            </div>
                        )}
                        {screen.kind === 'qr' && (
                            <div style={{ position: 'absolute', inset: 0, background: '#1b1b1b', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#ddd', fontSize: 13 }}>
                                <div style={{ width: 170, height: 170, position: 'relative' }}>
                                    {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => (
                                        <span key={`${x}${y}`} style={{
                                            position: 'absolute', width: 36, height: 36, [x ? 'right' : 'left']: 0, [y ? 'bottom' : 'top']: 0,
                                            borderColor: '#fff', borderStyle: 'solid', borderWidth: `${y ? 0 : 4}px ${x ? 4 : 0}px ${y ? 4 : 0}px ${x ? 0 : 4}px`,
                                        }} />
                                    ))}
                                </div>
                                <div style={{ marginTop: 18 }}>Point the camera at a QR code</div>
                            </div>
                        )}
                    </div>

                    {screen.kind === 'home' && !open && (
                        <button type="button" aria-label="Open QR scanner" onClick={() => go({ kind: 'qr' })} style={{
                            position: 'absolute', right: 16, bottom: 16, width: 52, height: 52, borderRadius: 26, border: 'none', background: '#fff',
                            boxShadow: '0 4px 8px rgba(0,0,0,.35)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                            <span style={{ width: 22, height: 22, position: 'relative', display: 'block' }}>
                                {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => (
                                    <span key={`${x}${y}`} style={{
                                        position: 'absolute', width: 8, height: 8, [x ? 'right' : 'left']: 0, [y ? 'bottom' : 'top']: 0,
                                        borderColor: BLUE, borderStyle: 'solid', borderWidth: `${y ? 0 : 2.5}px ${x ? 2.5 : 0}px ${y ? 2.5 : 0}px ${x ? 0 : 2.5}px`,
                                    }} />
                                ))}
                            </span>
                        </button>
                    )}

                    {/* drawer */}
                    <div onClick={() => setOpen(false)} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,.45)', opacity: open ? 1 : 0, pointerEvents: open ? 'auto' : 'none', transition: 'opacity .2s' }} />
                    <div style={{
                        position: 'absolute', top: 0, bottom: 0, left: 0, width: '78%', background: '#fff', overflowY: 'auto',
                        transform: open ? 'translateX(0)' : 'translateX(-102%)', transition: 'transform .25s ease', boxShadow: open ? '4px 0 14px rgba(0,0,0,.25)' : 'none', paddingTop: 24,
                    }}>
                        {drawerItem('Home', screen.kind === 'home', () => go({ kind: 'home' }), 'home')}
                        {SERVICES.map((s, i) => drawerItem(s.title, screen.kind === 'web' && screen.i === i, () => go({ kind: 'web', i }), s.title))}
                        {drawerItem('IRC AR', false, () => { setOpen(false); setToast('IRC AR opens in the phone\'s browser, outside the app.'); }, 'ar')}
                    </div>

                    {toast && (
                        <div style={{ position: 'absolute', left: 14, right: 14, bottom: 80, background: '#323232', color: '#fff', fontSize: 12.5, borderRadius: 6, padding: '10px 12px' }}>{toast}</div>
                    )}
                </div>
            </div>

            {/* side panel: what's behind the screen */}
            <div style={{ flex: '1 1 220px', maxWidth: 320, fontSize: 14, lineHeight: 1.55, color: '#2b2b2b' }}>
                <div style={{ fontWeight: 800, marginBottom: 6 }}>{title}</div>
                {screen.kind === 'home' && <p style={{ margin: 0 }}>The only fully native screen. A banner, today's hours from the library's LibCal feed, and a floating button for the QR scanner. Tap the ☰ to open the drawer.</p>}
                {screen.kind === 'web' && <p style={{ margin: 0 }}>Opens <code style={{ fontSize: 12.5 }}>{SERVICES[screen.i].host}</code> inside the app. {SERVICES.filter((s) => s.host === SERVICES[screen.i].host).length > 1 ? `${SERVICES.filter((s) => s.host === SERVICES[screen.i].host).length} drawer items live on this same site.` : 'The only item on this site.'}</p>}
                {screen.kind === 'qr' && <p style={{ margin: 0 }}>The QR scanner, added in October 2019 with the floating button on the home screen. This one is a picture; the real one opened the camera.</p>}
                <p style={{ margin: '10px 0 0', fontSize: 12.5, color: '#6a675e' }}>Rebuilt from the app's code. The banner is cropped from the promo slide; the web pages behind each item are left out.</p>
            </div>
        </div>
    );
}
