import { useEffect, useRef, useState, type CSSProperties } from 'react';

// "Try the API": calls the real, public, no-key OpenNGO REST API from the browser
// (www.openngo.my sends Access-Control-Allow-Origin: *). The apex domain redirects
// without CORS headers, so the www host is used on purpose. If the request fails,
// a saved example response is shown instead and labelled as such.

const BASE = 'https://www.openngo.my/api/v1';

const LOCATIONS: [string, string][] = [
    ['', 'Any location'], ['kuala-lumpur', 'Kuala Lumpur'], ['selangor', 'Selangor'], ['penang', 'Penang'], ['sabah', 'Sabah'],
    ['sarawak', 'Sarawak'], ['johor', 'Johor'], ['melaka', 'Melaka'], ['negeri-sembilan', 'Negeri Sembilan'], ['pahang', 'Pahang'],
    ['kelantan', 'Kelantan'], ['terengganu', 'Terengganu'], ['labuan', 'Labuan'], ['anywhere-in-malaysia', 'Nationwide'],
];

type Kind = 'companies' | 'jobs';

// Saved from GET /companies?q=education&location=kuala-lumpur&limit=3 on 18 Dec 2026 (trimmed)
const SAMPLE = {
    data: [
        { slug: 'cimb-foundation', name: 'CIMB Foundation', location: 'Kuala Lumpur', company_type: 'Foundation', causes: [] },
        { slug: 'unicef-malaysia', name: 'UNICEF (Malaysia)', location: 'Kuala Lumpur', company_type: 'Non-profit Organisations', causes: ['Changemakers', 'NGO'] },
        { slug: 'sols-foundation', name: 'SOLS FOUNDATION', location: 'Kuala Lumpur', company_type: 'Non-profit Organisations', causes: [] },
    ],
    meta: { total: 22, limit: 3, offset: 0 },
};

type Rec = Record<string, unknown> & { taxonomies?: { taxonomy: string; term_label: string }[] };

function trim(kind: Kind, r: Rec) {
    const tax = r.taxonomies ?? [];
    const base: Record<string, unknown> = { slug: r.slug, name: r.name, location: r.location ?? null };
    if (kind === 'companies') base.company_type = r.company_type ?? null;
    else base.job_vacancy_type = tax.filter((t) => t.taxonomy === 'job-vacancy-type').map((t) => t.term_label);
    base.causes = tax.filter((t) => t.taxonomy === 'category').map((t) => t.term_label);
    return base;
}

const C = { accent: '#c8623f', dark: '#2a1a14', cream: '#fbf3ec', border: '#ead9cc', muted: '#7a6458', code: '#1f1713' };

export default function NgoApiPlayground() {
    const [kind, setKind] = useState<Kind>('companies');
    const [q, setQ] = useState('education');
    const [loc, setLoc] = useState('kuala-lumpur');
    const [state, setState] = useState<{ status: 'idle' | 'loading' | 'ok' | 'offline'; ms?: number; code?: number; body?: unknown }>({ status: 'idle' });
    const fired = useRef(false);

    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (loc) params.set('location', loc);
    params.set('limit', '3');
    const url = `${BASE}/${kind}?${params.toString()}`;

    const send = async () => {
        setState({ status: 'loading' });
        const t0 = performance.now();
        try {
            const res = await fetch(url, { headers: { Accept: 'application/json' } });
            const json = await res.json();
            const ms = Math.round(performance.now() - t0);
            const body = Array.isArray(json.data) ? { data: json.data.map((r: Rec) => trim(kind, r)), meta: json.meta } : json;
            setState({ status: 'ok', ms, code: res.status, body });
        } catch {
            setState({ status: 'offline', body: SAMPLE });
        }
    };

    useEffect(() => {
        if (fired.current) return;
        fired.current = true;
        send();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const tabBtn = (k: Kind, label: string) => (
        <button type="button" onClick={() => setKind(k)} style={{
            border: `1px solid ${kind === k ? C.accent : C.border}`, background: kind === k ? C.accent : '#fff', color: kind === k ? '#fff' : C.dark,
            borderRadius: 99, padding: '6px 14px', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
        }}>{label}</button>
    );

    const field: CSSProperties = { border: `1px solid ${C.border}`, borderRadius: 8, padding: '8px 10px', fontSize: 14, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', background: '#fff', color: C.dark, minWidth: 0, width: '100%', boxSizing: 'border-box' };
    const total = (state.body as { meta?: { total?: number } } | undefined)?.meta?.total;

    return (
        <div style={{ background: C.cream, borderRadius: 14, padding: 'clamp(12px, 3vw, 22px)', fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif', color: C.dark, boxSizing: 'border-box', maxWidth: '100%', overflow: 'hidden' }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                {tabBtn('companies', 'NGOs')}
                {tabBtn('jobs', 'Volunteer roles')}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); send(); }} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: 8, alignItems: 'end' }}>
                <label style={{ fontSize: 11, color: C.muted, fontFamily: 'ui-monospace, monospace', display: 'grid', gap: 4 }}>
                    q
                    <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="keyword" style={field} />
                </label>
                <label style={{ fontSize: 11, color: C.muted, fontFamily: 'ui-monospace, monospace', display: 'grid', gap: 4 }}>
                    location
                    <select value={loc} onChange={(e) => setLoc(e.target.value)} style={field}>
                        {LOCATIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                </label>
                <button type="submit" disabled={state.status === 'loading'} style={{ background: C.accent, color: '#fff', border: 0, borderRadius: 8, padding: '10px 14px', fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                    {state.status === 'loading' ? 'Sending…' : 'Send →'}
                </button>
            </form>

            <div style={{ marginTop: 12, background: '#fff', border: `1px solid ${C.border}`, borderRadius: 8, padding: '8px 10px', fontFamily: 'ui-monospace, monospace', fontSize: 12, overflowX: 'auto', whiteSpace: 'nowrap' }}>
                <span style={{ background: C.accent, color: '#fff', borderRadius: 4, padding: '1px 6px', marginRight: 8, fontWeight: 700 }}>GET</span>{url}
            </div>

            <div style={{ marginTop: 10, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', fontSize: 12, fontFamily: 'ui-monospace, monospace', color: C.muted, minHeight: 20 }}>
                {state.status === 'ok' && <><span style={{ background: '#dcefdc', color: '#24632e', borderRadius: 4, padding: '1px 6px', fontWeight: 700 }}>{state.code}</span><span>{state.ms} ms, live from openngo.my</span>{typeof total === 'number' && <span>· {total} matches</span>}</>}
                {state.status === 'offline' && <span style={{ background: '#f6e3c8', color: '#7a4a12', borderRadius: 4, padding: '1px 6px' }}>couldn't reach the API, showing a saved example response</span>}
                {state.status === 'loading' && <span>calling the API…</span>}
            </div>

            <pre style={{ margin: '8px 0 0', background: C.code, color: '#f4e9df', borderRadius: 10, padding: 14, fontSize: 12, lineHeight: 1.5, height: 300, overflow: 'auto', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>
                {state.body ? JSON.stringify(state.body, null, 2) : ' '}
            </pre>
            <div style={{ fontSize: 11.5, color: C.muted, marginTop: 6 }}>
                Trimmed for display. Full records also carry the description, logo, cover, socials and a link back to the wikiimpact.com listing.
            </div>
        </div>
    );
}
