import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';

// A small copy of the edit mode Ain added to pocketofpink.com (?edit=1, June 2026).
// In edit mode every piece of the hero can be dragged, resized and rotated, and the
// result is saved as plain numbers in src/config/layout.json. That file is what the
// live site reads, so moving a sticker never means touching the code.

type Item = { x: number; y: number; scale: number; rotation: number };
type Def = { id: string; kind: 'img' | 'text'; src?: string; left: number; top: number; width: number; alt?: string };

const BASE = '/case-studies/pocketofpink/';
const DEFS: Def[] = [
    { id: 'hero-logo', kind: 'img', src: BASE + 'logo-2026.webp', left: 3, top: 3, width: 17, alt: 'Pocket of Pink logo' },
    { id: 'hero-headline-block', kind: 'text', left: 5, top: 26, width: 46 },
    { id: 'hero-illustration', kind: 'img', src: BASE + 'hero-group.webp', left: 53, top: 14, width: 40, alt: 'Illustration of three young people reading and drawing' },
    { id: 'sticker-future-equality', kind: 'img', src: BASE + 'sticker-future-equality.webp', left: 10, top: 72, width: 17, alt: 'Future is equality sticker' },
    { id: 'sticker-face-bun', kind: 'img', src: BASE + 'sticker-face-bun.webp', left: 82, top: 74, width: 11, alt: 'Face sticker' },
];
const ZERO: Item = { x: 0, y: 0, scale: 1, rotation: 0 };
const fresh = () => Object.fromEntries(DEFS.map((d) => [d.id, { ...ZERO }])) as Record<string, Item>;

type Drag = { id: string; mode: 'move' | 'resize' | 'rotate'; sx: number; sy: number; start: Item; cx: number; cy: number };

export default function PopEditMode() {
    const stage = useRef<HTMLDivElement>(null);
    const [edit, setEdit] = useState(true);
    const [layout, setLayout] = useState<Record<string, Item>>(fresh);
    const [active, setActive] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);
    const drag = useRef<Drag | null>(null);

    const W = () => stage.current?.getBoundingClientRect().width || 1;

    const onDown = (e: RPointerEvent, id: string, mode: Drag['mode']) => {
        if (!edit) return;
        e.preventDefault();
        e.stopPropagation();
        const el = (e.currentTarget as HTMLElement).closest('[data-item]') as HTMLElement;
        const r = el.getBoundingClientRect();
        const m: Drag['mode'] = mode === 'move' && e.shiftKey ? 'resize' : mode === 'move' && e.altKey ? 'rotate' : mode;
        drag.current = { id, mode: m, sx: e.clientX, sy: e.clientY, start: { ...layout[id] }, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
        setActive(id);
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    };

    const onMove = useCallback((e: PointerEvent) => {
        const d = drag.current;
        if (!d) return;
        const w = W();
        // Store offsets in "1440px site pixels" so the numbers look like the real layout.json
        const k = 1440 / w;
        setLayout((L) => {
            const s = d.start;
            let next: Item = s;
            if (d.mode === 'move') next = { ...s, x: Math.round(s.x + (e.clientX - d.sx) * k), y: Math.round(s.y + (e.clientY - d.sy) * k) };
            if (d.mode === 'resize') {
                const d0 = Math.hypot(d.sx - d.cx, d.sy - d.cy) || 1;
                const d1 = Math.hypot(e.clientX - d.cx, e.clientY - d.cy);
                next = { ...s, scale: Math.min(3, Math.max(0.25, +(s.scale * (d1 / d0)).toFixed(3))) };
            }
            if (d.mode === 'rotate') {
                const a0 = Math.atan2(d.sy - d.cy, d.sx - d.cx);
                const a1 = Math.atan2(e.clientY - d.cy, e.clientX - d.cx);
                next = { ...s, rotation: Math.round(s.rotation + ((a1 - a0) * 180) / Math.PI) };
            }
            return { ...L, [d.id]: next };
        });
    }, []);

    const onUp = useCallback(() => { drag.current = null; }, []);

    useEffect(() => {
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        return () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); };
    }, [onMove, onUp]);

    const onWheel = (e: React.WheelEvent, id: string) => {
        if (!edit || !e.shiftKey) return;
        e.preventDefault();
        setLayout((L) => ({ ...L, [id]: { ...L[id], scale: Math.min(3, Math.max(0.25, +(L[id].scale * (e.deltaY < 0 ? 1.06 : 0.94)).toFixed(3))) } }));
    };

    const changed = Object.fromEntries(Object.entries(layout).filter(([, v]) => v.x || v.y || v.scale !== 1 || v.rotation));
    const json = JSON.stringify(Object.keys(changed).length ? changed : {}, null, 2);

    const copy = async () => {
        try { await navigator.clipboard.writeText(json); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch { /* clipboard blocked */ }
    };

    return (
        <div className="pop-edit" style={{ display: 'grid', gap: 14 }}>
            <style>{'.pop-edit .pe-stage{aspect-ratio:16/10}@media (max-width:560px){.pop-edit .pe-label{display:none}.pop-edit .pe-stage{aspect-ratio:4/3.6}}'}</style>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', fontFamily: 'ui-sans-serif, system-ui', fontSize: 13 }}>
                <button type="button" onClick={() => setEdit((v) => !v)} style={btn(edit)}>
                    {edit ? 'Edit mode: on' : 'Edit mode: off'}
                </button>
                <button type="button" onClick={() => { setLayout(fresh()); setActive(null); }} style={btn(false)}>Reset all</button>
                <span style={{ color: '#7a3a5c', opacity: 0.85 }}>
                    {edit ? 'Drag to move · corner dot to resize · top dot to rotate' : 'This is what visitors see'}
                </span>
            </div>

            <div
                ref={stage}
                className="pe-stage"
                onPointerDown={() => setActive(null)}
                style={{
                    position: 'relative', width: '100%', overflow: 'hidden', borderRadius: 14,
                    background: 'radial-gradient(circle at 70% 40%, #f6b6da 0%, #ec94cc 55%, #e07cb9 100%)',
                    touchAction: edit ? 'none' : 'auto', userSelect: 'none',
                    backgroundImage: edit
                        ? 'linear-gradient(rgba(255,255,255,.18) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.18) 1px, transparent 1px), radial-gradient(circle at 70% 40%, #f6b6da 0%, #ec94cc 55%, #e07cb9 100%)'
                        : undefined,
                    backgroundSize: edit ? '5% 8%, 5% 8%, 100% 100%' : undefined,
                }}
            >
                {DEFS.map((d) => {
                    const it = layout[d.id];
                    const w = stage.current?.getBoundingClientRect().width || 900;
                    const px = w / 1440;
                    const on = edit && active === d.id;
                    return (
                        <div
                            key={d.id}
                            data-item
                            onPointerDown={(e) => onDown(e, d.id, 'move')}
                            onWheel={(e) => onWheel(e, d.id)}
                            style={{
                                position: 'absolute', left: d.left + '%', top: d.top + '%', width: d.width + '%',
                                transform: `translate(${it.x * px}px, ${it.y * px}px) rotate(${it.rotation}deg) scale(${it.scale})`,
                                transformOrigin: 'center', cursor: edit ? 'move' : 'default',
                                outline: edit ? (on ? '2px solid #fff' : '1px dashed rgba(255,255,255,.75)') : 'none',
                                outlineOffset: 3, zIndex: on ? 5 : 1,
                            }}
                        >
                            {edit && (
                                <span className="pe-label" style={{ position: 'absolute', top: -20, left: 0, fontSize: 9, letterSpacing: '.06em', textTransform: 'uppercase', color: '#fff', background: 'rgba(60,10,40,.7)', padding: '2px 5px', borderRadius: 3, whiteSpace: 'nowrap', fontFamily: 'ui-monospace, monospace', pointerEvents: 'none' }}>
                                    {d.id}
                                </span>
                            )}
                            {d.kind === 'img' ? (
                                <img src={d.src} alt={d.alt} draggable={false} style={{ width: '100%', display: 'block', pointerEvents: 'none' }} />
                            ) : (
                                <div style={{ fontFamily: '"Bowlby One", "Arial Black", Impact, sans-serif', fontWeight: 900, lineHeight: 0.98, fontSize: 'clamp(15px, 3.6vw, 40px)', color: '#16070f', textTransform: 'uppercase' }}>
                                    Pocket of Pink is building the generation that owns <span style={{ color: '#fff' }}>gender justice.</span>
                                </div>
                            )}
                            {on && (
                                <>
                                    <span onPointerDown={(e) => onDown(e, d.id, 'resize')} title="Drag to resize" style={handle({ right: -9, bottom: -9, cursor: 'nwse-resize' })} />
                                    <span onPointerDown={(e) => onDown(e, d.id, 'rotate')} title="Drag to rotate" style={handle({ left: 'calc(50% - 8px)', top: -30, cursor: 'grab', borderRadius: '50%' })} />
                                </>
                            )}
                        </div>
                    );
                })}
            </div>

            <div style={{ background: '#1d0b16', color: '#f9d6ea', borderRadius: 12, padding: '12px 14px', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 12, lineHeight: 1.5 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8 }}>
                    <span style={{ opacity: 0.7 }}>src/config/layout.json</span>
                    <button type="button" onClick={copy} style={{ ...btn(false), padding: '4px 10px', fontSize: 11 }}>{copied ? 'Copied!' : 'Copy layout'}</button>
                </div>
                <pre style={{ margin: 0, whiteSpace: 'pre-wrap', maxHeight: 190, overflow: 'auto' }}>{json === '{}' ? '{}  // move something above' : json}</pre>
            </div>
        </div>
    );
}

function btn(on: boolean): React.CSSProperties {
    return {
        border: '1.5px solid #c2367f', borderRadius: 999, padding: '6px 14px', cursor: 'pointer', fontWeight: 600,
        background: on ? '#c2367f' : '#fff', color: on ? '#fff' : '#c2367f', fontSize: 13,
    };
}
function handle(pos: React.CSSProperties): React.CSSProperties {
    return { position: 'absolute', width: 16, height: 16, background: '#fff', border: '2px solid #c2367f', borderRadius: 4, touchAction: 'none', ...pos };
}
