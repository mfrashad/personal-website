import { useEffect, useRef, useState, type CSSProperties } from 'react';

// An in-browser re-creation of my 2018 FreeCodeCamp URL Shortener Microservice (github.com/mfrashad/url-shortener).
// The real one was Express + MongoDB on Heroku and is gone. Here the "database" is localStorage, but the logic is
// the original's: _id = count + 1, the JSON has the same three keys, and /:id answers with a 301 to 'https://' + url.
// "2018 routing" keeps the original bug: the URL travels as one path segment, so any '/' in it gives a 404.

type Doc = { _id: number; url: string; shortUrl: string };
type Log = { method: string; path: string; status: string; ok: boolean; note?: string };

const HOST = 'mfrashad-urlshortener.herokuapp.com';
const KEY = 'cs-url-shortener-db-v1';
const TEAL = '#009688';
const TEAL_BTN = '#26a69a';
const EXAMPLES = ['www.google.com', 'www.foo.com:80', 'https://github.com/mfrashad'];

const load = (): Doc[] => {
    try {
        const v = JSON.parse(localStorage.getItem(KEY) || '[]');
        return Array.isArray(v) ? v : [];
    } catch {
        return [];
    }
};

export default function UrlShortenerMini() {
    const [db, setDb] = useState<Doc[]>([]);
    const [input, setInput] = useState('www.foo.com:80');
    const [fixed, setFixed] = useState(false);
    const [result, setResult] = useState<Doc | null>(null);
    const [log, setLog] = useState<Log | null>(null);
    const [code, setCode] = useState('');
    const [visit, setVisit] = useState<Log & { target?: string } | null>(null);
    const [narrow, setNarrow] = useState(false);
    const root = useRef<HTMLDivElement>(null);

    useEffect(() => setDb(load()), []);
    useEffect(() => {
        const el = root.current;
        if (!el) return;
        const ro = new ResizeObserver(([e]) => setNarrow(e.contentRect.width < 560));
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    const save = (next: Doc[]) => {
        setDb(next);
        try {
            localStorage.setItem(KEY, JSON.stringify(next));
        } catch {
            /* private mode: keep it in memory */
        }
    };

    // GET /api/new/:url
    const submit = (e?: React.FormEvent) => {
        e?.preventDefault();
        const raw = input.trim();
        const segment = fixed ? encodeURIComponent(raw) : raw;
        const path = '/api/new/' + segment;
        // Express matches ':url' against ONE path segment. Empty, or containing '/', means no route.
        if (!segment || segment.includes('/')) {
            setLog({
                method: 'GET',
                path,
                status: '404 Not Found',
                ok: false,
                note: "$.getJSON had no error handler, so on the real page nothing happened. The old cards just stayed there.",
            });
            return;
        }
        const id = db.length + 1; // collection.count() + 1
        const doc: Doc = { _id: id, url: raw, shortUrl: `http://${HOST}/${id}` };
        save([...db, doc]);
        setResult(doc);
        setCode(String(id));
        setLog({ method: 'GET', path, status: '200 OK', ok: true });
    };

    // GET /:id
    const go = (c = code) => {
        const doc = db.find((d) => d._id === +c);
        if (!doc) {
            setVisit({ method: 'GET', path: '/' + c, status: '302 Found', ok: false, note: `No document with _id ${c || '(empty)'}, so it sends you back to the home page.`, target: '/' });
            return;
        }
        const target = fixed && /^https?:\/\//i.test(doc.url) ? doc.url : 'https://' + doc.url;
        setVisit({ method: 'GET', path: '/' + c, status: '301 Moved Permanently', ok: true, target });
    };

    const clear = () => {
        save([]);
        setResult(null);
        setLog(null);
        setVisit(null);
    };

    const roboto = '"Roboto", "Helvetica Neue", Arial, sans-serif';
    const mono: CSSProperties = { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: narrow ? 11.5 : 13, overflowWrap: 'anywhere' };
    const panel: CSSProperties = { background: '#fff', borderRadius: 2, padding: narrow ? 16 : 22, boxShadow: '0 2px 2px 0 rgba(0,0,0,.14), 0 3px 1px -2px rgba(0,0,0,.12), 0 1px 5px 0 rgba(0,0,0,.2)' };
    const chip = (on: boolean): CSSProperties => ({ ...mono, wordBreak: 'normal', padding: '6px 10px', borderRadius: 6, border: '1.5px solid #1e1e1e', background: on ? '#1e1e1e' : '#fff', color: on ? '#fff' : '#1e1e1e', cursor: 'pointer' });
    const btn: CSSProperties = { background: TEAL_BTN, color: '#fff', border: 0, borderRadius: 2, padding: '0 22px', height: 36, fontSize: 14, letterSpacing: '.5px', textTransform: 'uppercase', cursor: 'pointer', boxShadow: '0 2px 2px 0 rgba(0,0,0,.14), 0 1px 5px 0 rgba(0,0,0,.2)', fontFamily: roboto, flexShrink: 0 };
    const logLine = (l: Log) => (
        <div style={{ ...mono, marginTop: 10, padding: '8px 10px', borderRadius: 4, background: l.ok ? '#e8f5e9' : '#fdecea', color: l.ok ? '#1b5e20' : '#b71c1c' }}>
            {l.method} {l.path} → <b>{l.status}</b>
            {l.note && <div style={{ color: '#5f4b4b', marginTop: 4, wordBreak: 'normal' }}>{l.note}</div>}
        </div>
    );

    return (
        <div ref={root} style={{ fontFamily: roboto, color: 'rgba(0,0,0,.87)' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <span style={{ ...mono, wordBreak: 'normal', background: '#fde68a', padding: '5px 9px', borderRadius: 6, border: '1.5px solid #1e1e1e' }}>
                    In-browser re-creation · links are saved in this browser's localStorage
                </span>
                <div style={{ display: 'flex', gap: 6 }} role="group" aria-label="Routing">
                    <button type="button" style={chip(!fixed)} onClick={() => setFixed(false)}>2018 routing</button>
                    <button type="button" style={chip(fixed)} onClick={() => setFixed(true)}>with the fix</button>
                </div>
            </div>

            <div style={{ background: TEAL, padding: narrow ? 10 : 24, borderRadius: 8 }}>
                <div style={{ ...panel, boxShadow: '0 16px 24px 2px rgba(0,0,0,.14), 0 6px 30px 5px rgba(0,0,0,.12), 0 8px 10px -5px rgba(0,0,0,.3)' }}>
                    <h3 style={{ fontFamily: roboto, fontWeight: 300, fontSize: narrow ? 26 : 40, lineHeight: 1.15, margin: '0 0 18px', color: 'rgba(0,0,0,.87)' }}>URL Shortener Microservice</h3>
                    <form onSubmit={submit}>
                        <label htmlFor="cs-url-in" style={{ fontSize: 12, color: '#9e9e9e' }}>Enter URL to shorten</label>
                        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: narrow ? 'wrap' : 'nowrap' }}>
                            <input
                                id="cs-url-in"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Enter Url"
                                autoComplete="off"
                                spellCheck={false}
                                style={{ flex: 1, minWidth: 0, width: narrow ? '100%' : undefined, border: 0, borderBottom: '1px solid #9e9e9e', outline: 'none', fontSize: 16, padding: '8px 0', fontFamily: roboto, background: 'transparent' }}
                            />
                            <button type="submit" style={btn}>Submit</button>
                        </div>
                    </form>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10, alignItems: 'center' }}>
                        <span style={{ fontSize: 12, color: '#757575' }}>try:</span>
                        {EXAMPLES.map((x) => (
                            <button key={x} type="button" onClick={() => setInput(x)} style={{ ...mono, wordBreak: 'normal', fontSize: 12, padding: '3px 8px', border: '1px solid #b2dfdb', background: '#e0f2f1', borderRadius: 12, cursor: 'pointer' }}>
                                {x}
                            </button>
                        ))}
                    </div>
                    {log && logLine(log)}

                    {result && (
                        <>
                            <div style={{ ...panel, marginTop: 14 }}>
                                <h5 style={{ fontSize: 19, fontWeight: 400, margin: '0 0 8px' }}>Shortened URL</h5>
                                <button type="button" onClick={() => { setCode(String(result._id)); go(String(result._id)); }} style={{ ...mono, background: 'none', border: 0, padding: 0, color: '#039be5', cursor: 'pointer', textAlign: 'left' }}>
                                    {result.shortUrl}
                                </button>
                            </div>
                            <div style={{ ...panel, marginTop: 12 }}>
                                <h5 style={{ fontSize: 19, fontWeight: 400, margin: '0 0 8px' }}>JSON File</h5>
                                <code style={mono}>{JSON.stringify(result)}</code>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Visiting a short link */}
            <div style={{ marginTop: 14, background: '#fff', border: '1.5px solid #1e1e1e', borderRadius: 8, padding: narrow ? 12 : 16 }}>
                <strong style={{ fontSize: 15, display: 'block', marginBottom: 8 }}>Visit a short link</strong>
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        go();
                    }}
                    style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#f1f3f4', borderRadius: 18, padding: '4px 4px 4px 12px', flexWrap: 'nowrap' }}
                >
                    <span style={{ ...mono, wordBreak: 'normal', color: '#5f6368', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0, flexShrink: 1 }}>{narrow ? '…herokuapp.com/' : `http://${HOST}/`}</span>
                    <input value={code} onChange={(e) => setCode(e.target.value)} aria-label="Short code" placeholder="1" style={{ ...mono, width: 54, flexShrink: 0, border: 0, background: '#fff', borderRadius: 4, padding: '5px 6px', outline: 'none' }} />
                    <button type="submit" style={{ ...btn, height: 30, padding: '0 14px', borderRadius: 15, marginLeft: 'auto' }}>Go</button>
                </form>
                {visit && (
                    <div style={{ ...mono, marginTop: 10, lineHeight: 1.6 }}>
                        <div>
                            {visit.method} {visit.path} → <b style={{ color: visit.ok ? '#1b5e20' : '#8d6e00' }}>{visit.status}</b>
                        </div>
                        <div>
                            Location:{' '}
                            {visit.ok && visit.target ? (
                                <a href={visit.target} target="_blank" rel="noopener noreferrer nofollow" style={{ color: '#039be5' }}>
                                    {visit.target}
                                </a>
                            ) : (
                                visit.target
                            )}
                        </div>
                        {visit.note && <div style={{ color: '#6b6a62', wordBreak: 'normal' }}>{visit.note}</div>}
                        {visit.ok && !fixed && <div style={{ color: '#6b6a62', wordBreak: 'normal' }}>The 2018 code always glued 'https://' on the front, port 80 or not.</div>}
                    </div>
                )}

                <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <strong style={{ fontSize: 13 }}>
                        Collection <code style={{ ...mono, wordBreak: 'normal' }}>url</code> ({db.length} {db.length === 1 ? 'doc' : 'docs'})
                    </strong>
                    {db.length > 0 && (
                        <button type="button" onClick={clear} style={{ ...chip(false), padding: '3px 8px', fontSize: 12 }}>
                            Clear
                        </button>
                    )}
                </div>
                <div style={{ maxHeight: 150, overflowY: 'auto', marginTop: 6 }}>
                    {db.length === 0 ? (
                        <div style={{ ...mono, color: '#8a877d', wordBreak: 'normal' }}>Empty. Shorten something above.</div>
                    ) : (
                        db
                            .slice()
                            .reverse()
                            .map((d) => (
                                <button
                                    key={d._id}
                                    type="button"
                                    onClick={() => {
                                        setCode(String(d._id));
                                        go(String(d._id));
                                    }}
                                    style={{ ...mono, display: 'flex', gap: 10, width: '100%', textAlign: 'left', background: 'none', border: 0, borderTop: '1px dashed #ddd', padding: '5px 0', cursor: 'pointer' }}
                                >
                                    <span style={{ color: TEAL, minWidth: 28 }}>/{d._id}</span>
                                    <span style={{ color: '#333' }}>{d.url}</span>
                                </button>
                            ))
                    )}
                </div>
            </div>
        </div>
    );
}
