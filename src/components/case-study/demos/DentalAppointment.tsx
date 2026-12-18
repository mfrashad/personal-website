import { useState, type CSSProperties } from 'react';

// The "Make an Appointment" modal from mfrashad/dental-website, run entirely in the browser.
// Copied from the repo: labels from _data/text.yml (en/my), the timepicker range from js/main.js
// (9:30 to 18:00, every 30 minutes, same for every day), opening hours from _data/open_hour.yml.
// The 2019 inputs had no name attributes, so a real browser would post none of them. The switch shows both.
// No network calls: nothing is sent anywhere.

const TEXT = {
    en: { title: 'Make an Appointment', name: 'Full Name', email: 'Email', date: 'Date', time: 'Time', message: 'Message', button: 'Make an Appointment', lang: 'Tukar ke Bahasa Melayu?' },
    my: { title: 'Buat Temujanji', name: 'Nama Penuh', email: 'Email', date: 'Tarikh', time: 'Waktu', message: 'Mesej', button: 'Buat Temujanji', lang: 'Change to English?' },
};
const HOURS: Record<number, [string, string] | null> = { 0: ['10:00', '16:00'], 1: ['10:00', '18:00'], 2: ['10:00', '18:00'], 3: ['10:00', '18:00'], 4: ['10:00', '18:00'], 5: null, 6: ['09:30', '18:00'] };
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TIMES: string[] = [];
for (let m = 9 * 60 + 30; m <= 18 * 60; m += 30) {
    const h = Math.floor(m / 60), mm = m % 60;
    TIMES.push(`${h > 12 ? h - 12 : h}:${mm ? '30' : '00'}${h >= 12 ? 'pm' : 'am'}`);
}
const to24 = (t: string) => {
    const [, h, m, ap] = t.match(/(\d+):(\d+)(am|pm)/)!;
    let hh = +h % 12; if (ap === 'pm') hh += 12;
    return `${String(hh).padStart(2, '0')}:${m}`;
};

const BLUE = '#2f89fc';
const INK = '#1c2733';
const MUTED = '#6b7785';
const field: CSSProperties = { width: '100%', font: 'inherit', fontSize: 14, padding: '8px 2px', border: 'none', borderBottom: '1px solid #dde3ea', background: 'transparent', color: INK, outline: 'none', boxSizing: 'border-box' };
const label: CSSProperties = { fontSize: 11, color: MUTED, display: 'block', marginTop: 10 };

export default function DentalAppointment() {
    const [lang, setLang] = useState<'en' | 'my'>('en');
    const [fixed, setFixed] = useState(false);
    const [f, setF] = useState({ name: 'Test Patient', email: 'patient@example.com', date: '2019-09-21', time: '11:00am', message: 'I would like to ask about braces.' });
    const [sent, setSent] = useState(false);
    const t = TEXT[lang];

    const set = (k: keyof typeof f) => (e: { target: { value: string } }) => { setF({ ...f, [k]: e.target.value }); setSent(false); };
    const d = f.date ? new Date(f.date + 'T00:00:00') : null;
    const dow = d ? d.getDay() : -1;
    const open = dow >= 0 ? HOURS[dow] : undefined;
    const t24 = to24(f.time);
    const clash = dow < 0 ? '' : open === null ? `The clinic is closed on Fridays, but the 2019 picker let you choose one.`
        : open && (t24 < open[0] || t24 > open[1]) ? `${DAY_NAMES[dow]} hours are ${open[0]} to ${open[1]}, but the picker offered 9:30am to 6:00pm every day.` : '';
    const mdy = d ? `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}` : '';
    const body = fixed ? [['name', f.name], ['email', f.email], ['date', mdy], ['time', f.time], ['message', f.message]] : [];

    return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontFamily: '"Open Sans", system-ui, sans-serif', color: INK }}>
            <div style={{ flex: '1 1 300px', minWidth: 0, background: '#fff', borderRadius: 6, boxShadow: '0 6px 24px rgba(20,40,70,.12)', overflow: 'hidden' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid #eef1f4' }}>
                    <span style={{ fontSize: 15 }}>{t.title}</span>
                    <button onClick={() => { setLang(lang === 'en' ? 'my' : 'en'); setSent(false); }} style={{ border: 'none', background: 'none', color: BLUE, fontSize: 12, cursor: 'pointer', padding: 0 }}>{t.lang}</button>
                </div>
                <div style={{ padding: '4px 16px 16px' }}>
                    <span style={label}>{t.name}</span>
                    <input style={field} value={f.name} onChange={set('name')} />
                    <span style={label}>{t.email}</span>
                    <input style={field} value={f.email} onChange={set('email')} />
                    <div style={{ display: 'flex', gap: 12 }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <span style={label}>{t.date}</span>
                            <input type="date" style={field} value={f.date} onChange={set('date')} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <span style={label}>{t.time}</span>
                            <select style={field} value={f.time} onChange={set('time')}>{TIMES.map((x) => <option key={x}>{x}</option>)}</select>
                        </div>
                    </div>
                    {clash && <div style={{ fontSize: 12, color: '#9a5b00', background: '#fff6e5', borderRadius: 6, padding: '6px 8px', marginTop: 8 }}>{clash}</div>}
                    <span style={label}>{t.message}</span>
                    <textarea style={{ ...field, resize: 'none' }} rows={2} value={f.message} onChange={set('message')} />
                    <button onClick={() => setSent(true)} style={{ marginTop: 14, background: BLUE, color: '#fff', border: 'none', borderRadius: 20, padding: '7px 14px', fontSize: 13, cursor: 'pointer' }}>{t.button}</button>
                </div>
            </div>

            <div style={{ flex: '1 1 280px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', background: '#eef2f7', borderRadius: 999, padding: 3, fontSize: 13 }}>
                    {[['As shipped in 2019', false], ['With name attributes', true]].map(([lbl, v]) => (
                        <button key={String(v)} onClick={() => { setFixed(v as boolean); setSent(false); }} style={{ flex: 1, border: 'none', borderRadius: 999, padding: '7px 8px', cursor: 'pointer', background: fixed === v ? '#fff' : 'transparent', color: fixed === v ? INK : MUTED, fontWeight: fixed === v ? 700 : 400, boxShadow: fixed === v ? '0 1px 4px rgba(0,0,0,.1)' : 'none', font: 'inherit' }}>{lbl as string}</button>
                    ))}
                </div>
                <code style={{ display: 'block', fontSize: 11.5, lineHeight: 1.5, background: '#1c2733', color: '#d6e2f0', borderRadius: 8, padding: '10px 12px', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                    {'<input type="text" id="appointment_name"\n       '}{fixed && <span style={{ color: '#8ee3a8' }}>{'name="name" '}</span>}{`placeholder="${t.name}">`}
                </code>
                <div style={{ flex: 1, background: '#fff', border: '1px solid #e3e8ee', borderRadius: 10, padding: 14, fontSize: 13 }}>
                    <div style={{ fontSize: 11, color: MUTED, textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 8 }}>What the browser sends to Formspree</div>
                    {!sent && <div style={{ color: MUTED }}>Press "{t.button}" to see it.</div>}
                    {sent && body.length === 0 && (
                        <div>
                            <div style={{ fontFamily: 'ui-monospace, monospace', background: '#f6f8fa', borderRadius: 6, padding: '8px 10px', color: MUTED }}>(empty)</div>
                            <p style={{ margin: '10px 0 0', lineHeight: 1.5 }}>None of the five fields has a <b>name</b>, and a browser only posts fields that do. Everything the visitor typed stays on their screen.</p>
                        </div>
                    )}
                    {sent && body.length > 0 && (
                        <div>
                            {body.map(([k, v]) => (
                                <div key={k} style={{ display: 'flex', gap: 8, padding: '4px 0', borderBottom: '1px dashed #e8edf2' }}>
                                    <b style={{ width: 70, flexShrink: 0 }}>{k}</b><span style={{ wordBreak: 'break-word' }}>{v || '—'}</span>
                                </div>
                            ))}
                            <p style={{ margin: '10px 0 0', lineHeight: 1.5, color: MUTED }}>Formspree would forward this to the clinic's inbox as an email. The date uses the picker's m/d/yyyy format.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
