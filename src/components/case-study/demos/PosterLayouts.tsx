import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

// A mini Bookshelf poster. 16 books from my own Hardcover shelves (covers saved
// locally), laid out the way the real app does it:
//   Grid   = CoverGrid.tsx   (2:3 covers in a centred grid, 8px gaps)
//   Stack  = BookStackChart.tsx (one stack per year, spine height = page count,
//            spine colour/width/offset hashed from the title, 500-page guides, 🍌 scale)
//   Mosaic = MosaicGrid.tsx  (CodePen-style diamond lattice, colour pairs by nth-child,
//            cover at 43% width lifted 60% up)
// Every book is one absolutely positioned box, so switching layouts is just CSS
// transitions on transform/width/height plus a cross-fade between cover and spine.

type Layout = 'grid' | 'stack' | 'mosaic';
type ThemeId = 'original' | 'sky' | 'night' | 'cream';

interface BookData { slug: string; title: string; author: string; pages: number; year: string }

const BOOKS: BookData[] = [
    { slug: 'the-odyssey', title: 'The Odyssey', author: 'Homer', pages: 300, year: '2026' },
    { slug: 'circe', title: 'Circe', author: 'Madeline Miller', pages: 400, year: '2026' },
    { slug: 'the-will-of-the-many', title: 'The Will of the Many', author: 'James Islington', pages: 640, year: '2026' },
    { slug: 'empire-of-ai', title: 'Empire of AI', author: 'Karen Hao', pages: 448, year: '2026' },
    { slug: 'babel', title: 'Babel', author: 'R.F. Kuang', pages: 544, year: '2025' },
    { slug: 'the-poppy-war', title: 'The Poppy War', author: 'R.F. Kuang', pages: 527, year: '2025' },
    { slug: 'red-rising', title: 'Red Rising', author: 'Pierce Brown', pages: 382, year: '2025' },
    { slug: 'yellowface', title: 'Yellowface', author: 'R.F. Kuang', pages: 326, year: '2025' },
    { slug: 'the-way-of-kings', title: 'The Way of Kings', author: 'Brandon Sanderson', pages: 1007, year: '2024' },
    { slug: 'words-of-radiance', title: 'Words of Radiance', author: 'Brandon Sanderson', pages: 1088, year: '2024' },
    { slug: 'dark-matter', title: 'Dark Matter', author: 'Blake Crouch', pages: 340, year: '2024' },
    { slug: 'why-we-sleep', title: 'Why We Sleep', author: 'Matthew Walker', pages: 360, year: '2024' },
    { slug: 'project-hail-mary', title: 'Project Hail Mary', author: 'Andy Weir', pages: 476, year: '2023' },
    { slug: 'mistborn', title: 'Mistborn', author: 'Brandon Sanderson', pages: 541, year: '2023' },
    { slug: 'deep-work', title: 'Deep Work', author: 'Cal Newport', pages: 304, year: '2023' },
    { slug: 'educated', title: 'Educated', author: 'Tara Westover', pages: 352, year: '2023' },
];

// ── Ported from the app's src/lib/spine.ts ──
const PALETTES = [
    '#1a2a3a', '#2d3e50', '#1b3a4b', '#0d2137', '#2c1810', '#3d2817', '#4a3728', '#1a0f0a',
    '#1a3320', '#2d4a35', '#1b382a', '#0d2618', '#3a1a2a', '#4d2838', '#5a2d3d', '#2a0f1a',
    '#c4b998', '#b8a880', '#a89870', '#c0ad85', '#d4a574', '#c4956a', '#b4855a', '#e6b88a',
    '#e63988', '#ff1493', '#cc2277', '#dd3388', '#2196f3', '#1976d2', '#1565c0', '#0d47a1',
    '#ff9800', '#f57c00', '#ef6c00', '#e65100', '#fdd835', '#fbc02d', '#f9a825', '#f57f17',
    '#009688', '#00897b', '#00796b', '#00695c', '#000000', '#1a1a1a', '#0a0a0a', '#111111',
    '#b0b0b0', '#9e9e9e', '#8a8a8a', '#a0a0a0',
];
function hashNum(str: string) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) hash = (str.charCodeAt(i) + ((hash << 5) - hash)) | 0;
    return Math.abs(hash);
}
const hashColor = (s: string) => PALETTES[hashNum(s) % PALETTES.length];
function spineTextColor(hex: string) {
    const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.5 ? '#1a1a1a' : '#ffffff';
}

// ── Ported from MosaicGrid.tsx (the colour pairs of the original pen) ──
const YELLOW = 'rgb(238,188,31)', PINK = 'rgb(255,82,145)', BLUE = 'rgb(64,98,187)', GREEN = 'rgb(6,141,126)', WHITE = 'rgb(248,255,229)';
function pair(i: number): [string, string] {
    if (i % 9 === 0 || i % 9 === 4) return [WHITE, GREEN];
    if (i % 7 === 0 || i % 7 === 3) return [BLUE, WHITE];
    if (i % 5 === 0) return [GREEN, PINK];
    if (i % 2 === 0) return [PINK, BLUE];
    return [YELLOW, GREEN];
}

const THEMES: Record<ThemeId, { label: string; swatch: string; bg?: string; ink?: string; dark?: boolean }> = {
    original: { label: 'Original', swatch: 'linear-gradient(135deg,#fff 50%,#182028 50%)' },
    sky: { label: 'Sky', swatch: '#94e8ff', bg: '#94e8ff', ink: '#111' },
    cream: { label: 'Paper', swatch: '#f6efdf', bg: '#f6efdf', ink: '#2a2118' },
    night: { label: 'Night', swatch: '#182028', bg: '#182028', ink: '#f2f0ea', dark: true },
};

interface Box { x: number; y: number; w: number; h: number; z: number }
interface Diamond { x: number; y: number; s: number; ca: string; cb: string; z: number }
interface StackLabel { cx: number; topY: number; baseY: number; year: string; count: number; pages: number }
interface Computed {
    height: number;
    boxes: Box[];
    diamonds: Diamond[];
    stack?: { labels: StackLabel[]; guides: { y: number; pages: number }[]; left: number; right: number; banana?: number; showRight: boolean };
}

const CM_PER_PAGE = 0.008;

function computeLayout(layout: Layout, W: number): Computed {
    const n = BOOKS.length;
    if (layout === 'grid') {
        const cols = W >= 700 ? 8 : W >= 470 ? 6 : 4;
        const gap = W >= 470 ? 8 : 6;
        const pad = W >= 470 ? 22 : 12;
        const cw = Math.min(96, (W - pad * 2 - gap * (cols - 1)) / cols);
        const ch = cw * 1.5;
        const rows = Math.ceil(n / cols);
        const totalW = cols * cw + (cols - 1) * gap;
        const x0 = (W - totalW) / 2;
        const boxes = BOOKS.map((_, i) => ({ x: x0 + (i % cols) * (cw + gap), y: pad + Math.floor(i / cols) * (ch + gap), w: cw, h: ch, z: 1 }));
        return { height: pad * 2 + rows * ch + (rows - 1) * gap, boxes, diamonds: [] };
    }
    if (layout === 'mosaic') {
        const per = W >= 640 ? 4 : 3;
        const s = (W / (per + 0.5)) * 1.08; // a little wider than the frame, like the app's negative margin
        const x0 = (W - (per + 0.5) * s) / 2;
        const y0 = 6;
        const rows = Math.ceil(n / per);
        const boxes: Box[] = [];
        const diamonds: Diamond[] = [];
        BOOKS.forEach((_, i) => {
            const r = Math.floor(i / per), c = i % per;
            const dx = x0 + c * s + (r % 2) * (s / 2);
            const dy = y0 + r * (s / 2);
            const [ca, cb] = pair(i + 1);
            diamonds.push({ x: dx, y: dy, s, ca, cb, z: i * 2 + 2 });
            const cw = s * 0.43, ch = cw * 1.5;
            boxes.push({ x: dx + s / 2 - cw / 2, y: dy + s / 2 - ch * 0.6, w: cw, h: ch, z: i * 2 + 3 });
        });
        return { height: y0 + (s * (rows + 1)) / 2 + 6, boxes, diamonds };
    }
    // stack
    const years = Array.from(new Set(BOOKS.map((b) => b.year))).sort((a, b) => b.localeCompare(a));
    const showRight = W >= 560;
    const left = W >= 470 ? 46 : 40;
    const right = showRight ? 78 : 10;
    const chartH = W >= 470 ? 330 : 290;
    const topPad = 34, bottomPad = 36;
    const avail = W - left - right;
    const colW = Math.min(150, avail / (years.length + 0.3 * (years.length - 1)));
    const gap = years.length > 1 ? Math.min(colW * 0.6, (avail - colW * years.length) / (years.length - 1)) : 0;
    const totalW = colW * years.length + gap * (years.length - 1);
    const cx0 = left + (avail - totalW) / 2 + colW / 2;
    const totals = years.map((y) => BOOKS.filter((b) => b.year === y).reduce((s, b) => s + b.pages, 0));
    const maxPages = Math.max(...totals);
    const k = (chartH * 0.85) / maxPages;
    const baseY = topPad + chartH;
    const boxes: Box[] = new Array(n);
    const labels: StackLabel[] = [];
    years.forEach((year, yi) => {
        const cx = cx0 + yi * (colW + gap);
        let acc = 0;
        BOOKS.forEach((b, i) => {
            if (b.year !== year) return;
            const hsh = hashNum(b.title);
            const h = Math.max(6, b.pages * k);
            const w = colW * (1 + ((hsh % 25) - 5) / 150);
            const off = (((hsh >> 4) % 5) - 2) * (colW / 110);
            acc += h;
            boxes[i] = { x: cx - w / 2 + off, y: baseY - acc, w, h, z: 1 };
        });
        labels.push({ cx, topY: baseY - acc, baseY, year, count: BOOKS.filter((b) => b.year === year).length, pages: totals[yi] });
    });
    const interval = maxPages <= 1000 ? 250 : maxPages <= 3000 ? 500 : 1000;
    const guides: { y: number; pages: number }[] = [];
    for (let p = 0; p * k <= chartH + 1; p += interval) guides.push({ y: baseY - p * k, pages: p });
    const bananaPages = Math.round(18 / CM_PER_PAGE);
    return {
        height: baseY + bottomPad,
        boxes,
        diamonds: [],
        stack: { labels, guides, left, right, showRight, banana: bananaPages <= maxPages * 1.1 ? baseY - bananaPages * k : undefined },
    };
}

const LAYOUTS: { id: Layout; label: string; icon: string }[] = [
    { id: 'grid', label: 'Cover Grid', icon: '🖼️' },
    { id: 'stack', label: 'Stack Chart', icon: '📊' },
    { id: 'mosaic', label: 'Mosaic', icon: '◆' },
];

function btn(active: boolean): CSSProperties {
    return {
        fontWeight: 700, fontSize: 13, lineHeight: 1.2, padding: '6px 11px', cursor: 'pointer',
        border: '2px solid #000', borderRadius: 0, fontFamily: 'inherit',
        background: active ? '#000' : '#fff200', color: active ? '#fff200' : '#000',
        boxShadow: active ? 'none' : '2px 2px 0 #000', transform: active ? 'translate(2px,2px)' : 'none',
        transition: 'all .12s', whiteSpace: 'nowrap',
    };
}

export default function PosterLayouts() {
    const wrapRef = useRef<HTMLDivElement>(null);
    const [W, setW] = useState(0);
    const [layout, setLayout] = useState<Layout>('grid');
    const [theme, setTheme] = useState<ThemeId>('original');
    const [touched, setTouched] = useState(false);
    const [visible, setVisible] = useState(false);
    const [reduced, setReduced] = useState(false);

    useEffect(() => {
        const el = wrapRef.current;
        if (!el) return;
        const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
        ro.observe(el);
        const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 });
        io.observe(el);
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        setReduced(mq.matches);
        return () => { ro.disconnect(); io.disconnect(); };
    }, []);

    // Show off the morph on its own until someone touches a control; only while on screen.
    useEffect(() => {
        if (touched || !visible || reduced) return;
        const order: Layout[] = ['grid', 'stack', 'mosaic'];
        const t = window.setTimeout(() => setLayout((l) => order[(order.indexOf(l) + 1) % 3]), 3400);
        return () => window.clearTimeout(t);
    }, [layout, touched, visible, reduced]);

    const comp = useMemo(() => (W > 0 ? computeLayout(layout, W) : null), [layout, W]);
    const diamonds = useMemo(() => (W > 0 ? computeLayout('mosaic', W).diamonds : []), [W]);

    const th = THEMES[theme];
    const bg = th.bg ?? (layout === 'mosaic' ? '#182028' : '#ffffff');
    const ink = th.ink ?? (layout === 'mosaic' ? '#f2f0ea' : '#1c1917');
    const dark = th.dark ?? (theme === 'original' && layout === 'mosaic');
    const muted = dark ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.45)';
    const line = dark ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.1)';

    const dur = reduced ? 0 : 750;
    const ease = 'cubic-bezier(.65,0,.25,1)';
    const isStack = layout === 'stack';
    const isMosaic = layout === 'mosaic';

    const pick = (l: Layout) => { setTouched(true); setLayout(l); };
    const pickTheme = (t: ThemeId) => { setTouched(true); setTheme(t); };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontFamily: 'inherit' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
                <div role="group" aria-label="Layout" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {LAYOUTS.map((l) => (
                        <button key={l.id} type="button" aria-pressed={layout === l.id} onClick={() => pick(l.id)} style={btn(layout === l.id)}>
                            <span aria-hidden style={{ marginRight: 5 }}>{l.icon}</span>{l.label}
                        </button>
                    ))}
                </div>
                <div role="group" aria-label="Colour theme" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {(Object.keys(THEMES) as ThemeId[]).map((id) => (
                        <button
                            key={id}
                            type="button"
                            aria-pressed={theme === id}
                            aria-label={`${THEMES[id].label} theme`}
                            title={THEMES[id].label}
                            onClick={() => pickTheme(id)}
                            style={{
                                width: 26, height: 26, borderRadius: '50%', cursor: 'pointer', padding: 0,
                                background: THEMES[id].swatch, border: '2px solid #000',
                                boxShadow: theme === id ? '0 0 0 3px #fff, 0 0 0 5px #000' : '1.5px 1.5px 0 #000',
                                transition: 'box-shadow .12s',
                            }}
                        />
                    ))}
                    <span style={{ fontSize: 12, color: '#6a675e', marginLeft: 2, minWidth: 44 }}>{th.label}</span>
                </div>
            </div>

            <div
                ref={wrapRef}
                style={{
                    position: 'relative', overflow: 'hidden', borderRadius: 10, border: '2px solid #000',
                    background: bg, height: comp ? comp.height : 330,
                    transition: `height ${dur}ms ${ease}, background-color 500ms`,
                    touchAction: 'pan-y',
                }}
            >
                {comp && (
                    <>
                        {/* Stack chart guides + axis labels */}
                        {comp.stack && (
                            <div aria-hidden style={{ position: 'absolute', inset: 0, opacity: isStack ? 1 : 0, transition: `opacity ${isStack ? 450 : 200}ms ${isStack ? '350ms' : '0ms'}`, pointerEvents: 'none' }}>
                                {comp.stack.guides.map((g) => (
                                    <div key={g.pages}>
                                        <div style={{ position: 'absolute', left: comp.stack!.left, right: comp.stack!.right, top: g.y, borderTop: `1px solid ${line}` }} />
                                        <span style={{ position: 'absolute', top: g.y - 7, left: 0, width: comp.stack!.left - 6, textAlign: 'right', fontSize: 10, fontFamily: 'ui-monospace, Menlo, monospace', color: muted }}>{g.pages.toLocaleString()}</span>
                                        {comp.stack!.showRight && g.pages > 0 && (
                                            <span style={{ position: 'absolute', top: g.y - 7, left: W - comp.stack!.right + 6, fontSize: 10, fontFamily: 'ui-monospace, Menlo, monospace', color: muted }}>{Math.round(g.pages * CM_PER_PAGE)}cm</span>
                                        )}
                                    </div>
                                ))}
                                {comp.stack.banana !== undefined && (
                                    <>
                                        <div style={{ position: 'absolute', left: comp.stack.left, right: comp.stack.right, top: comp.stack.banana, borderTop: `1px dashed ${line}` }} />
                                        {comp.stack.showRight && <span style={{ position: 'absolute', top: comp.stack.banana - 8, left: W - comp.stack.right + 6, fontSize: 10.5, color: muted, whiteSpace: 'nowrap' }}>🍌 1 banana</span>}
                                    </>
                                )}
                                {comp.stack.labels.map((l) => (
                                    <div key={l.year}>
                                        {W < 560 ? (
                                            <div style={{ position: 'absolute', left: l.cx - 40, width: 80, top: l.topY - 30, textAlign: 'center', fontSize: 10, lineHeight: 1.25, color: muted, whiteSpace: 'nowrap' }}>
                                                <b style={{ color: ink, opacity: 0.75 }}>{l.count} books</b><br />{l.pages.toLocaleString()} pages
                                            </div>
                                        ) : (
                                            <div style={{ position: 'absolute', left: l.cx - 80, width: 160, top: l.topY - 22, textAlign: 'center', fontSize: 12, color: muted, whiteSpace: 'nowrap' }}>
                                                <b style={{ color: ink, opacity: 0.75 }}>{l.count} books</b> <span style={{ opacity: 0.6 }}>|</span> {l.pages.toLocaleString()} pages
                                            </div>
                                        )}
                                        <div style={{ position: 'absolute', left: l.cx - 40, width: 80, top: l.baseY + 8, textAlign: 'center', fontSize: W < 470 ? 13 : 15, fontWeight: 800, color: ink }}>{l.year}</div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Mosaic diamonds (face + depth shadow, from the original pen's ::before/::after) */}
                        {diamonds.map((d, i) => (
                            <div
                                key={`d${i}`}
                                aria-hidden
                                style={{
                                    position: 'absolute', left: d.x, top: d.y, width: d.s, height: d.s, zIndex: d.z,
                                    opacity: isMosaic ? 1 : 0,
                                    transform: isMosaic ? 'scale(1)' : 'scale(.4) rotate(-30deg)',
                                    transition: reduced ? 'none' : `opacity ${isMosaic ? 500 : 250}ms ${isMosaic ? 250 + i * 25 : 0}ms, transform ${isMosaic ? 600 : 250}ms ${ease} ${isMosaic ? 250 + i * 25 : 0}ms`,
                                    pointerEvents: 'none',
                                }}
                            >
                                <div style={{
                                    position: 'absolute', inset: 0,
                                    clipPath: 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)',
                                    backgroundImage: `linear-gradient(-45deg, ${d.ca} 53.5%, ${d.cb} 53.5%, ${d.cb} 60%, ${d.ca} 60%), linear-gradient(45deg, ${d.ca} 65.3%, ${d.cb} 65.3%, ${d.cb} 69.9%, ${d.ca} 69.9%)`,
                                    backgroundSize: '50% 100%, 100% 100%', backgroundPosition: 'left, right', backgroundRepeat: 'no-repeat',
                                }} />
                                <div style={{
                                    position: 'absolute', inset: 0,
                                    clipPath: 'polygon(100% 50%, 50% 100%, 0 50%, 20% 50%, 50% 80%, 80% 50%)',
                                    backgroundImage: `linear-gradient(45deg, ${d.ca} 40%, ${d.cb} 40%), linear-gradient(-45deg, ${d.ca} 30%, ${d.cb} 30%)`,
                                    backgroundSize: '50% 100%, 100% 100%', backgroundPosition: 'left, right', backgroundRepeat: 'no-repeat',
                                }} />
                            </div>
                        ))}

                        {/* The books */}
                        {BOOKS.map((b, i) => {
                            const bx = comp.boxes[i];
                            const color = hashColor(b.title);
                            const delay = reduced ? 0 : i * 22;
                            const fs = Math.min(bx.h * 0.55, W < 470 ? 9.5 : 13);
                            const hsh = hashNum(b.title);
                            return (
                                <div
                                    key={b.slug}
                                    title={`${b.title} by ${b.author} · ${b.pages} pages · read ${b.year}`}
                                    style={{
                                        position: 'absolute', left: 0, top: 0, width: bx.w, height: bx.h, zIndex: bx.z,
                                        transform: `translate(${bx.x}px, ${bx.y}px)`,
                                        transition: `transform ${dur}ms ${ease} ${delay}ms, width ${dur}ms ${ease} ${delay}ms, height ${dur}ms ${ease} ${delay}ms`,
                                        willChange: 'transform',
                                    }}
                                >
                                    {/* spine */}
                                    <div style={{
                                        position: 'absolute', inset: 0, overflow: 'hidden',
                                        borderRadius: ['3px', '2px', '1px', '0px'][hsh % 4],
                                        backgroundColor: color,
                                        backgroundImage: 'linear-gradient(to right,rgba(0,0,0,.18) 0%,rgba(0,0,0,.06) 6%,rgba(255,255,255,.06) 15%,rgba(255,255,255,.1) 45%,rgba(255,255,255,.04) 55%,rgba(0,0,0,.04) 85%,rgba(0,0,0,.15) 100%)',
                                        boxShadow: 'inset 0 1px 0 rgba(255,255,255,.15), inset 0 -1px 0 rgba(0,0,0,.2), 0 1px 2px rgba(0,0,0,.15)',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        opacity: isStack ? 1 : 0, transition: `opacity ${isStack ? 300 : 250}ms ${isStack ? delay + 250 : 0}ms`,
                                    }}>
                                        {isStack && bx.h >= 12 && (
                                            <span style={{
                                                color: spineTextColor(color), fontSize: Math.max(7, fs), fontWeight: 500, lineHeight: 1.15,
                                                textAlign: 'center', padding: '0 6px', opacity: 0.92,
                                                overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: Math.max(1, Math.floor(bx.h / (Math.max(7, fs) * 1.2))), WebkitBoxOrient: 'vertical',
                                            }}>{b.title}</span>
                                        )}
                                    </div>
                                    {/* cover */}
                                    <img
                                        src={`/case-studies/bookshelf/covers/${b.slug}.webp`}
                                        alt={isStack ? '' : `${b.title} cover`}
                                        draggable={false}
                                        loading="lazy"
                                        style={{
                                            position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block',
                                            borderRadius: isMosaic ? 0 : 4,
                                            boxShadow: isMosaic ? '5px -5px 10px rgba(0,0,0,.3)' : '2px 3px 8px rgba(0,0,0,.18)',
                                            opacity: isStack ? 0 : 1, transition: `opacity ${isStack ? 280 : 400}ms ${isStack ? delay : delay + 200}ms`,
                                        }}
                                    />
                                </div>
                            );
                        })}
                    </>
                )}
            </div>
        </div>
    );
}
