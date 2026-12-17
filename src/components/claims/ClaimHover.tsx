import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { HoverClaim } from '@data/claims';

const STRENGTH_LABEL: Record<HoverClaim['strength'], string> = {
    public: 'Public proof',
    partial: 'Partly public',
    word: 'My word',
};
const STRENGTH_DOT: Record<HoverClaim['strength'], string> = {
    public: 'bg-evergreen',
    partial: 'bg-budding',
    word: 'bg-neutral-400',
};

const OPEN_EVENT = 'claim-hover-open';
const CARD_WIDTH = 340;
const GAP = 10;
const EDGE = 12;

// **bold** and [label](href) inside tooltip text.
function renderRich(text: string) {
    return text.split(/(\*\*.*?\*\*|\[.*?\]\(.*?\))/g).map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
        const link = part.match(/^\[(.*?)\]\((.*?)\)$/);
        if (link) return <a key={i} href={link[2]} className="underline">{link[1]}</a>;
        return part;
    });
}

interface Props {
    claim: HoverClaim;
    children: ReactNode;
}

export default function ClaimHover({ claim, children }: Props) {
    const [open, setOpen] = useState(false);
    const [pos, setPos] = useState<{ top: number; left: number; width: number; above: boolean } | null>(null);
    const triggerRef = useRef<HTMLSpanElement>(null);
    const cardRef = useRef<HTMLDivElement>(null);
    const timer = useRef<number | undefined>(undefined);
    const lastPointer = useRef<string>('mouse');
    const uid = useId();
    const cardId = `claim-card-${uid.replace(/:/g, '')}`;

    const clear = () => window.clearTimeout(timer.current);
    const show = useCallback((delay = 0) => {
        clear();
        timer.current = window.setTimeout(() => setOpen(true), delay);
    }, []);
    const hide = useCallback((delay = 0) => {
        clear();
        timer.current = window.setTimeout(() => setOpen(false), delay);
    }, []);

    // Place the card under the phrase (or above it when there's no room), kept inside the viewport.
    const place = useCallback(() => {
        const t = triggerRef.current;
        if (!t) return;
        const rects = Array.from(t.getClientRects());
        // A phrase can wrap onto two lines; anchor to the line the pointer is most likely on (the first).
        const r = rects[0] ?? t.getBoundingClientRect();
        const vw = document.documentElement.clientWidth;
        const vh = window.innerHeight;
        const width = Math.min(CARD_WIDTH, vw - EDGE * 2);
        const left = Math.max(EDGE, Math.min(r.left + r.width / 2 - width / 2, vw - width - EDGE));
        const cardH = cardRef.current?.offsetHeight ?? 0;
        const last = rects[rects.length - 1] ?? r;
        let top = last.bottom + GAP;
        const above = !!cardH && top + cardH > vh - EDGE && r.top - GAP - cardH > EDGE;
        if (above) top = r.top - GAP - cardH;
        setPos({ top, left, width, above });
    }, []);

    useLayoutEffect(() => {
        if (!open) return;
        place();
        // Second pass once the card has a height (images load lazily).
        const raf = requestAnimationFrame(place);
        return () => cancelAnimationFrame(raf);
    }, [open, place]);

    useEffect(() => {
        if (!open) return;
        window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: uid }));
        const onOther = (e: Event) => {
            if ((e as CustomEvent).detail !== uid) setOpen(false);
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setOpen(false);
                triggerRef.current?.focus();
            }
        };
        const onDown = (e: PointerEvent) => {
            const target = e.target as Node;
            if (!triggerRef.current?.contains(target) && !cardRef.current?.contains(target)) setOpen(false);
        };
        window.addEventListener(OPEN_EVENT, onOther);
        window.addEventListener('keydown', onKey);
        window.addEventListener('pointerdown', onDown);
        window.addEventListener('scroll', place, { passive: true });
        window.addEventListener('resize', place);
        return () => {
            window.removeEventListener(OPEN_EVENT, onOther);
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('pointerdown', onDown);
            window.removeEventListener('scroll', place);
            window.removeEventListener('resize', place);
        };
    }, [open, place, uid]);

    useEffect(() => () => clear(), []);

    const href = `/verify#${claim.id}`;
    const figure = (spacing: string) =>
        claim.image && (
            <figure className={spacing}>
                <img
                    src={claim.image.src}
                    alt={claim.image.alt}
                    loading="lazy"
                    onLoad={place}
                    className="w-full max-h-40 object-cover object-top rounded-md border border-neutral-200 dark:border-neutral-700"
                />
                {claim.image.caption && (
                    <figcaption className="mt-1 text-[11px] leading-snug text-content-muted">{claim.image.caption}</figcaption>
                )}
            </figure>
        );

    return (
        <>
            <span
                ref={triggerRef}
                tabIndex={0}
                role="button"
                aria-expanded={open}
                aria-controls={open ? cardId : undefined}
                aria-label={`${claim.title}: show context`}
                className="claim-hover-trigger"
                onPointerDown={(e) => {
                    lastPointer.current = e.pointerType;
                }}
                onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse') show(90);
                }}
                onPointerLeave={(e) => {
                    if (e.pointerType === 'mouse') hide(220);
                }}
                onClick={(e) => {
                    // Touch: the first tap opens the card (even on a linked phrase); a second tap follows the link.
                    if (lastPointer.current === 'mouse') return;
                    const onLink = !!(e.target as HTMLElement).closest('a');
                    if (!open) {
                        e.preventDefault();
                        show();
                    } else if (!onLink) {
                        hide();
                    }
                }}
                onFocus={() => {
                    // Touch opens on click instead, so a linked phrase isn't followed on the first tap.
                    if (lastPointer.current === 'mouse') show(0);
                }}
                onBlur={(e) => {
                    if (!cardRef.current?.contains(e.relatedTarget as Node)) hide(150);
                }}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        if (!(e.target as HTMLElement).closest('a')) {
                            e.preventDefault();
                            setOpen((o) => !o);
                        }
                    }
                }}
            >
                {children}
            </span>
            {open &&
                createPortal(
                    <div
                        ref={cardRef}
                        id={cardId}
                        role="dialog"
                        aria-label={claim.title}
                        className="claim-hover-card"
                        style={{
                            top: pos?.top ?? -9999,
                            left: pos?.left ?? -9999,
                            width: pos?.width ?? CARD_WIDTH,
                            visibility: pos ? 'visible' : 'hidden',
                        }}
                        onPointerEnter={(e) => {
                            if (e.pointerType === 'mouse') clear();
                        }}
                        onPointerLeave={(e) => {
                            if (e.pointerType === 'mouse') hide(220);
                        }}
                        onBlur={(e) => {
                            const next = e.relatedTarget as Node | null;
                            if (!cardRef.current?.contains(next) && !triggerRef.current?.contains(next)) hide(150);
                        }}
                    >
                        <div className="flex items-center gap-2 mb-1.5">
                            {claim.age !== undefined && (
                                <span className="font-mono text-[11px] leading-none px-1.5 py-1 rounded bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900">
                                    Age {claim.age}
                                </span>
                            )}
                            <span className="font-semibold text-[15px] leading-tight text-content-headings">{claim.title}</span>
                        </div>
                        {/* The text sits next to the phrase: below it, text then image; above it, image then text. */}
                        {pos?.above && figure('mb-2.5')}
                        <p className="text-[14px] leading-relaxed text-content-body">{renderRich(claim.tooltip)}</p>
                        {claim.more && (
                            <a
                                href={claim.more.href}
                                className="mt-2 inline-block text-[14px] font-medium text-content-link hover:text-content-link-hover underline underline-offset-2"
                            >
                                {claim.more.label} &rarr;
                            </a>
                        )}
                        {!pos?.above && figure('mt-2.5')}
                        <div className="mt-3 pt-2.5 border-t border-neutral-200 dark:border-neutral-700 flex items-center justify-between gap-3">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-content-muted">
                                <span className={`w-1.5 h-1.5 rounded-full ${STRENGTH_DOT[claim.strength]}`} />
                                {STRENGTH_LABEL[claim.strength]}
                            </span>
                            <a href={href} className="text-[13px] font-medium text-content-link hover:text-content-link-hover whitespace-nowrap">
                                Full story &amp; proof &rarr;
                            </a>
                        </div>
                    </div>,
                    document.body
                )}
        </>
    );
}

// Split text into plain strings and claim phrases. `used` keeps one card per claim per bio,
// so a long bio doesn't underline "40,000+ users" three times.
export function splitClaims(text: string, claims: HoverClaim[], used: Set<string>) {
    const out: Array<string | { text: string; claim: HoverClaim }> = [];
    let rest = text;
    const compiled = claims.flatMap((c) => c.patterns.map((p) => ({ claim: c, re: new RegExp(p, 'i') })));
    while (rest) {
        let best: { index: number; length: number; claim: HoverClaim } | null = null;
        for (const { claim, re } of compiled) {
            if (used.has(claim.id)) continue;
            const m = re.exec(rest);
            if (!m || !m[0]) continue;
            if (!best || m.index < best.index || (m.index === best.index && m[0].length > best.length)) {
                best = { index: m.index, length: m[0].length, claim };
            }
        }
        if (!best) {
            out.push(rest);
            break;
        }
        if (best.index > 0) out.push(rest.slice(0, best.index));
        out.push({ text: rest.slice(best.index, best.index + best.length), claim: best.claim });
        used.add(best.claim.id);
        rest = rest.slice(best.index + best.length);
    }
    return out;
}
