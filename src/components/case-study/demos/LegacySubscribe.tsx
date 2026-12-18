import { useState, type CSSProperties } from 'react';

// A working mini version of the Legacy Brands subscribe flow, run entirely in the browser.
// Rules copied from the repos (mfrashad/legacy-brand js/subscribe.js, _data/*.yml, and the Cloud Function):
// - packages: 3 to 9 products, $29.99 to $89.99 a month
// - extra ticks past the package size are refused; subscribing with too few shows the site's toast text
// - the subscribe function refuses after the 28th of the month (same error text)
// - 15% of what you pay is credited to the pillar you choose, and city/pillar/products ride along as invoice metadata
// No network calls and no real payment.

const PACKAGES = [3, 4, 5, 6, 7, 8, 9].map((q) => ({ q, price: 29.99 + (q - 3) * 10 }));
const PRODUCTS: [string, string][] = [
    ['2 x Napkins', '2-napkins'], ['Toilet Tissue', 'toilet-tissue'], ['Multi-Purpose Bathroom Cleaner', 'bathroom-cleaner'],
    ['Dishwashing Detergent', 'dishwashing-detergent'], ['2 x Dishwashing Liquid', '2-dishwashing-liquid'], ['Glass Cleaner', 'glass-cleaner'],
    ['2 x Hand Soap', '2-hand-soap'], ['2 x Paper Plates', '2-paper-plates'], ['Paper Towels', 'paper-towels'], ['Trash Bags', 'trash-bags'],
    ['Multi-Purpose Kitchen Cleaner', 'kitchen-cleaner'], ['Multi-Surface Floor Cleaner', 'floor-cleaner'], ['Shower Cleaner', 'shower-cleaner'],
    ['Stainless Steel Cleaner', 'stainless-cleaner'], ['Tile Grout Cleaner', 'tile-grout-cleaner'], ['Toilet Bowl Cleaner', 'toilet-cleaner'],
];
const PILLARS = ['Technical & Community Center', 'Markets & Bodegas', 'Educational Fund', 'Manufacturing & Distribution', 'Careers', 'Capital', 'Properties'];
const CITIES = ['New York, NY', 'Chicago, IL', 'Detroit, MI', 'Atlanta, GA', 'Baltimore, MD', 'Houston, TX', 'Memphis, TN', 'New Orleans, LA'];
const MAX_DATE = 28;
const ord = (d: number) => d + (d % 10 === 1 && d !== 11 ? 'st' : d % 10 === 2 && d !== 12 ? 'nd' : d % 10 === 3 && d !== 13 ? 'rd' : 'th');

const GREEN = '#2e9e4f';
const INK = '#1f2a24';
const MUTED = '#66736b';

const box: CSSProperties = { background: '#fff', border: '1px solid #dfe9e2', borderRadius: 12, padding: 14 };
const h: CSSProperties = { fontWeight: 800, fontSize: 14, margin: '0 0 8px', color: INK };
const select: CSSProperties = { width: '100%', font: 'inherit', fontSize: 14, padding: '8px 10px', borderRadius: 8, border: '1px solid #cfdcd3', background: '#fff', color: INK };

export default function LegacySubscribe() {
    const [pkg, setPkg] = useState(0);
    const [picked, setPicked] = useState<string[]>(['Toilet Tissue', 'Paper Towels', 'Trash Bags']);
    const [city, setCity] = useState(CITIES[0]);
    const [pillar, setPillar] = useState(PILLARS[2]);
    const [day, setDay] = useState(12);
    const [toast, setToast] = useState('');
    const [invoice, setInvoice] = useState<null | { amount: number; meta: Record<string, string>; day: number }>(null);

    const { q, price } = PACKAGES[pkg];

    const toggle = (name: string) => {
        setInvoice(null);
        if (picked.includes(name)) return setPicked(picked.filter((p) => p !== name));
        if (picked.length >= q) return; // the site silently refuses an extra tick, so does this
        setToast('');
        setPicked([...picked, name]);
    };

    const subscribe = () => {
        if (picked.length !== q) {
            setInvoice(null);
            return setToast(`Please select ${q} products for this package, or change to another package.`);
        }
        if (day > MAX_DATE) {
            setInvoice(null);
            return setToast(`Subscription only available between 1st - ${MAX_DATE}th day of the month`);
        }
        setToast('');
        setInvoice({ amount: price, day, meta: { products: picked.join(', '), city, pillar: `Legacy ${pillar}` } });
    };

    return (
        <div style={{ color: INK, fontFamily: 'inherit', maxWidth: 880, margin: '0 auto', display: 'grid', gap: 12 }}>
            <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
                <div style={box}>
                    <p style={h}>1. Package</p>
                    <select style={select} value={pkg} onChange={(e) => { setPkg(+e.target.value); setPicked([]); setInvoice(null); setToast(''); }}>
                        {PACKAGES.map((p, i) => <option key={p.q} value={i}>${p.price.toFixed(2)} - {p.q} Products</option>)}
                    </select>
                    <p style={{ fontSize: 13, color: MUTED, margin: '8px 0 0' }}>{picked.length} of {q} picked</p>
                </div>
                <div style={box}>
                    <p style={h}>3. City and pillar</p>
                    <select style={{ ...select, marginBottom: 8 }} value={city} onChange={(e) => { setCity(e.target.value); setInvoice(null); }}>
                        {CITIES.map((c) => <option key={c}>{c}</option>)}
                    </select>
                    <select style={select} value={pillar} onChange={(e) => { setPillar(e.target.value); setInvoice(null); }}>
                        {PILLARS.map((p) => <option key={p} value={p}>Legacy {p}</option>)}
                    </select>
                </div>
                <div style={box}>
                    <p style={h}>4. Today is the {ord(day)}</p>
                    <input type="range" min={1} max={31} value={day} onChange={(e) => { setDay(+e.target.value); setInvoice(null); }} style={{ width: '100%', accentColor: GREEN }} aria-label="Day of the month" />
                    <p style={{ fontSize: 13, color: MUTED, margin: '4px 0 0' }}>Drag past the 28th and try to subscribe</p>
                </div>
            </div>

            <div style={box}>
                <p style={h}>2. Pick your products</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: 8 }}>
                    {PRODUCTS.map(([name, img]) => {
                        const on = picked.includes(name);
                        return (
                            <button key={name} type="button" onClick={() => toggle(name)} aria-pressed={on}
                                style={{ position: 'relative', font: 'inherit', fontSize: 11.5, lineHeight: 1.25, color: INK, background: on ? '#eaf7ee' : '#fff', border: `2px solid ${on ? GREEN : '#e3ebe5'}`, borderRadius: 10, padding: '6px 6px 8px', cursor: 'pointer', textAlign: 'center' }}>
                                <img src={`/case-studies/legacy-brand/products/${img}.webp`} alt="" loading="lazy" style={{ width: '100%', aspectRatio: '1', objectFit: 'contain', display: 'block', marginBottom: 4 }} />
                                {name}
                                <span style={{ position: 'absolute', top: 4, left: 4, width: 20, height: 20, borderRadius: 99, background: on ? GREEN : '#fff', border: `2px solid ${GREEN}`, color: on ? '#fff' : GREEN, fontSize: 14, lineHeight: '16px', fontWeight: 800 }}>{on ? '✓' : '+'}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
                <button type="button" onClick={subscribe} style={{ font: 'inherit', fontWeight: 800, fontSize: 15, color: '#fff', border: 0, borderRadius: 99, padding: '12px 22px', background: 'linear-gradient(90deg,#a6d64a,#1a9f5a)', cursor: 'pointer' }}>
                    Subscribe for ${price.toFixed(2)}/month
                </button>
                {toast && <span role="status" style={{ fontSize: 14, background: '#2b2b2b', color: '#fff', padding: '8px 12px', borderRadius: 8 }}>{toast}</span>}
            </div>

            {invoice && (
                <div style={{ ...box, background: '#f6faf7', display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }} role="status">
                    <div>
                        <p style={h}>What lands on the dashboard</p>
                        <div style={{ fontSize: 14, lineHeight: 1.7 }}>
                            <div>Paid this month: <b>${invoice.amount.toFixed(2)}</b></div>
                            <div>Contribution (15%): <b style={{ color: GREEN }}>${(invoice.amount * 0.15).toFixed(2)}</b></div>
                            <div>Goes to: <b>Legacy {pillar}</b>, {city}</div>
                            <div style={{ color: MUTED }}>Billed again on the {ord(invoice.day)} of every month</div>
                        </div>
                    </div>
                    <div>
                        <p style={h}>Stripe invoice metadata</p>
                        <pre style={{ margin: 0, fontSize: 12, lineHeight: 1.5, background: '#1f2a24', color: '#d7f5df', padding: 10, borderRadius: 8, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                            {JSON.stringify(invoice.meta, null, 2)}
                        </pre>
                    </div>
                </div>
            )}
        </div>
    );
}
