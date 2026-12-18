import { useState } from 'react';

// The CashBear merchant dashboard's money maths was one line in app/models/company.rb:
//   total_payable_amount = total_sales * COMMISSION
// COMMISSION lived in config/initializers/constants.rb: 0.2 at 18:53, 0.02 at 00:25, 0.25 at 05:39.
// The numbers below are the seeded demo data from the portfolio slide ("Evil Corps").

const SALES = 136911;
const C = {
    bar: '#3c8dbc',
    side: '#222d32',
    page: '#ecf0f5',
    green: '#00a65a',
    red: '#dd4b39',
    yellow: '#f39c12',
    blue: '#0073b7',
    ink: '#333',
    soft: '#777',
};
const mono = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
const sans = "'Source Sans Pro', 'Helvetica Neue', Arial, sans-serif";

const rm = (n: number) => 'RM ' + n.toLocaleString('en-MY', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

const MARKS = [
    { v: 20, label: '0.2 · Sat 18:53' },
    { v: 2, label: '0.02 · Sun 00:25' },
    { v: 25, label: '0.25 · Sun 05:39' },
];

function Box({ color, icon, label, value }: { color: string; icon: string; label: string; value: string }) {
    return (
        <div style={{ flex: '1 1 140px', minWidth: 0, display: 'flex', background: '#fff', boxShadow: '0 1px 1px rgba(0,0,0,.1)', borderRadius: 2, minHeight: 64 }}>
            <div style={{ width: 56, flexShrink: 0, background: color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 700 }}>{icon}</div>
            <div style={{ padding: '8px 10px', minWidth: 0 }}>
                <div style={{ fontSize: 11, textTransform: 'uppercase', color: C.ink, letterSpacing: 0.3 }}>{label}</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: C.ink, marginTop: 2, whiteSpace: 'nowrap' }}>{value}</div>
            </div>
        </div>
    );
}

export default function CashBearCommission() {
    const [pct, setPct] = useState(25);
    const rate = pct / 100;
    const payable = Math.round(SALES * rate * 100) / 100;
    const constant = String(Number(rate.toFixed(2)));

    return (
        <div style={{ fontFamily: sans, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid #d2d6de' }}>
                <div style={{ display: 'flex', alignItems: 'center', background: C.bar, color: '#fff', height: 38 }}>
                    <div style={{ width: 44, height: '100%', background: '#367fa9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14 }}>CB</div>
                    <div style={{ padding: '0 12px', fontSize: 16 }}>≡</div>
                    <div style={{ marginLeft: 'auto', padding: '0 12px', fontSize: 13 }}>admin</div>
                </div>
                <div style={{ display: 'flex' }}>
                    <div style={{ width: 44, flexShrink: 0, background: C.side }} />
                    <div style={{ flex: 1, minWidth: 0, background: C.page, padding: '14px 14px 18px' }}>
                        <div style={{ fontSize: 'clamp(18px, 3.4vw, 24px)', color: C.ink, marginBottom: 12 }}>Merchant Dashboard - Evil Corps</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                            <Box color={C.green} icon="$" label="Sales" value={rm(SALES)} />
                            <Box color={C.red} icon="$" label="Payable amount" value={rm(payable)} />
                            <Box color={C.yellow} icon="🛒" label="Transaction" value="1300" />
                            <Box color={C.blue} icon="👥" label="Customers" value="19" />
                        </div>
                    </div>
                </div>
            </div>

            <div style={{ background: '#1e2430', color: '#e6edf3', borderRadius: 10, padding: '12px 14px', fontFamily: mono, fontSize: 13, lineHeight: 1.7, overflowX: 'auto' }}>
                <div style={{ color: '#8b949e' }}># config/initializers/constants.rb</div>
                <div>COMMISSION = <span style={{ color: '#ffa657' }}>{constant}</span></div>
                <div style={{ color: '#8b949e', marginTop: 6 }}># app/models/company.rb</div>
                <div>total_sales * COMMISSION <span style={{ color: '#8b949e' }}>#=&gt; {payable.toLocaleString('en-MY', { maximumFractionDigits: 2 })}</span></div>
            </div>

            <div>
                <label htmlFor="cb-commission" style={{ fontSize: 14, color: C.ink, fontWeight: 600 }}>CashBear's cut: {pct}%</label>
                <input id="cb-commission" type="range" min={0} max={50} step={1} value={pct} onChange={(e) => setPct(+e.target.value)} style={{ width: '100%', accentColor: C.red, marginTop: 6 }} />
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
                    <span style={{ fontSize: 12.5, color: C.soft, alignSelf: 'center' }}>From the git log:</span>
                    {MARKS.map((m) => (
                        <button
                            key={m.v}
                            onClick={() => setPct(m.v)}
                            style={{ padding: '5px 11px', borderRadius: 999, border: `1.5px solid ${C.red}`, background: pct === m.v ? C.red : 'transparent', color: pct === m.v ? '#fff' : C.red, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', fontFamily: mono }}
                        >
                            {m.label}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
