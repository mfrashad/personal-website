import { useState, type CSSProperties } from 'react';

// The old ISTAID CMS named every uploaded gallery photo "<album title>_<unix time>".
// Those 550 timestamped files survived into the 2026 rebuild, so they double as an upload log.
// Data generated from public/istaid_images in mfrashad/istaid-website (times read in Medan, UTC+7).
// Each entry: [month, [[album title as typed at upload, photos, thumb id]]]

const DATA: [string, [string, number, number][]][] = [["2018-09", [["Hidroponik", 1, 1], ["Tadabbur surah alMulk 5", 9, 2], ["Dialog Pengenalan Ekonomi Syariah", 4, 3], ["Bedah Buku Hayatussahabah", 2, 4], ["Seminar Pengobatan alternatif", 2, 5], ["Khalifah dan Sains", 9, 6]]], ["2018-10", [["Kunjungan ibu DWP Pelindo I", 5, 7], ["Produk Khalifah Dan Sains Istaid Center", 7, 8], ["Peresmian Food Truck Baraka Istaid", 8, 9], ["Ceramah Umum Menjadi Generasi Unggul", 5, 10], ["MALAY (Mabit Alumni Yamc", 4, 11], ["Kunjungan Tim Istaid Center ke Malaysia", 36, 12]]], ["2018-11", []], ["2018-12", []], ["2019-01", [["Kunjungan Pengajian Humaira KL", 21, 13]]], ["2019-02", [["YAMC KIDS 2", 14, 14]]], ["2019-03", [["Tadabbur Surah Al 'Adiyat", 11, 15], ["Kajian Al lHikam", 9, 16], ["Tadabbur Surah Al Bayyinah", 10, 17], ["YAMC (Youth Academician Moeslim Camp) 2", 11, 18], ["YAMC Angkatan 2", 4, 19], ["YAMC 5", 8, 20], ["Myskat _ Ulama Nusantara", 3, 21], ["YAMC Angkatan 4", 4, 22], ["yamc4", 19, 23], ["ENLIGHTENING PARENTING - OKINA FITRIANI", 2, 24], ["Seminar LGBT", 4, 25], ["Kunjungan Muslimat KL", 6, 26], ["Kunjungan Persatuan LSM Islam Malaysia (ACCIN) 2016", 1, 27], ["Kunjungan Mentri Agama Lukman Hakim", 1, 28]]], ["2019-04", [["YAMC 6", 29, 29]]], ["2019-05", [["YAMC Intermediate", 10, 30], ["YAMC KIDS 3", 4, 31], ["Pedagogi Art n Play", 5, 32], ["Buka Puasa Bersama", 5, 33], ["Buka Puasa Bersama di Istaid Center", 6, 34]]], ["2019-06", []], ["2019-07", [["Istaid Special Lecture _ Dakwah Digital, Tantangan fiqh dakwah di era informasi", 12, 35]]], ["2019-08", [["Kunjungan Pengajian Teratak Datin Malaysia", 27, 36], ["Kunjungan Imam Masjid Damansara Malaysia", 7, 37]]], ["2019-09", []], ["2019-10", []], ["2019-11", []], ["2019-12", []], ["2020-01", []], ["2020-02", [["Timang AktifOtak Medan", 39, 38], ["tadabbur al Fajr", 10, 39], ["HIdroponik for KIDS", 18, 40]]], ["2020-03", []], ["2020-04", []], ["2020-05", []], ["2020-06", []], ["2020-07", [["Kajian Online Bulan Puasa", 4, 41], ["Tadabbur Online", 2, 42], ["SAY (Sharing Alumni YAMC)", 4, 43], ["Kajian Khusus Muslimah", 1, 44]]], ["2020-08", [["Program Tebar Qurban", 12, 45], ["Program Berbagi Berkah", 11, 46], ["Proyek Pembangunan Tahfiz", 28, 47]]], ["2020-09", [["Tahfidz Istaid Center", 20, 48]]], ["2020-10", [["Berbagi berkah", 8, 49], ["PKTI (Program Karantina Tahfiz Istaid)", 17, 50]]], ["2020-11", []], ["2020-12", []], ["2021-01", []], ["2021-02", []], ["2021-03", [["berbagi berkah 3", 4, 51], ["Mabit Mahasiswa USU", 14, 52]]], ["2021-04", []], ["2021-05", []], ["2021-06", []], ["2021-07", [["Pembukaan Tahfidz Istaid 2021", 16, 53]]], ["2021-08", []], ["2021-09", []], ["2021-10", []], ["2021-11", []], ["2021-12", []], ["2022-01", []], ["2022-02", []], ["2022-03", []], ["2022-04", [["Kelas Pemikiran Dasar", 9, 54], ["PEsantren Kilat Istaid", 8, 55]]]];

const GREEN_DARK = '#065f46';
const PALE = '#a7dcc6';
const INK = '#1f2937';
const MUTED = '#6b7280';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const label = (m: string) => {
    const [y, mo] = m.split('-');
    return `${MONTHS[+mo - 1]} ${y}`;
};
const total = (a: [string, number, number][]) => a.reduce((s, x) => s + x[1], 0);
const MAX = Math.max(...DATA.map((d) => total(d[1])));
const ALL = DATA.reduce((s, d) => s + total(d[1]), 0);

export default function IstaidUploads() {
    const [sel, setSel] = useState(DATA.findIndex((d) => d[0] === '2019-03'));
    const [month, albums] = DATA[sel];
    const n = total(albums);

    const barWrap: CSSProperties = { display: 'flex', alignItems: 'flex-end', gap: 2, height: 150, padding: '0 2px', borderBottom: `1px solid #d1d5db` };

    return (
        <div style={{ color: INK, fontFamily: 'inherit', maxWidth: 860, margin: '0 auto' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, alignItems: 'baseline', marginBottom: 12 }}>
                <div style={{ fontWeight: 800, fontSize: 17 }}>Photos uploaded per month</div>
                <div style={{ fontSize: 13, color: MUTED }}>{ALL} photos, Sep 2018 to Apr 2022</div>
            </div>
            <div style={barWrap} role="listbox" aria-label="Upload months">
                {DATA.map(([m, a], i) => {
                    const t = total(a);
                    const on = i === sel;
                    return (
                        <button
                            key={m}
                            type="button"
                            role="option"
                            aria-selected={on}
                            aria-label={`${label(m)}: ${t} photos`}
                            title={`${label(m)}: ${t} photos`}
                            onClick={() => t && setSel(i)}
                            onMouseEnter={() => t && setSel(i)}
                            style={{ flex: 1, minWidth: 0, height: '100%', display: 'flex', alignItems: 'flex-end', padding: 0, border: 0, background: 'transparent', cursor: t ? 'pointer' : 'default' }}
                        >
                            <span
                                style={{
                                    display: 'block',
                                    width: '100%',
                                    height: t ? `${Math.max(4, (t / MAX) * 100)}%` : 2,
                                    background: t ? (on ? GREEN_DARK : '#6fc7a3') : '#e5e7eb',
                                    borderRadius: t ? '4px 4px 0 0' : 0,
                                    transition: 'background .15s',
                                }}
                            />
                        </button>
                    );
                })}
            </div>
            <div style={{ display: 'flex', fontSize: 12, color: MUTED, marginTop: 6 }}>
                {DATA.map(([m], i) => (
                    <span key={m} style={{ flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'visible' }}>
                        {m.endsWith('-01') || i === 0 ? m.slice(0, 4) : ''}
                    </span>
                ))}
            </div>

            <div style={{ marginTop: 18, padding: '14px 14px 16px', background: '#f3faf6', border: `1px solid ${PALE}`, borderRadius: 12 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'baseline', marginBottom: 12 }}>
                    <span style={{ fontWeight: 800, fontSize: 18, color: GREEN_DARK }}>{label(month)}</span>
                    <span style={{ fontSize: 14, color: MUTED }}>
                        {n} photos in {albums.length} {albums.length === 1 ? 'album' : 'albums'}
                    </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(132px, 1fr))', gap: 10 }}>
                    {albums.map(([t, c, img]) => (
                        <figure key={img} style={{ margin: 0, background: '#fff', borderRadius: 8, overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,.12)' }}>
                            <img src={`/case-studies/istaid/uploads/${img}.webp`} alt={t} loading="lazy" style={{ display: 'block', width: '100%', aspectRatio: '4/3', objectFit: 'cover' }} />
                            <figcaption style={{ padding: '6px 8px 8px', fontSize: 12.5, lineHeight: 1.3 }}>
                                <div style={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{t}</div>
                                <div style={{ color: MUTED }}>{c} {c === 1 ? 'photo' : 'photos'}</div>
                            </figcaption>
                        </figure>
                    ))}
                </div>
            </div>
        </div>
    );
}
