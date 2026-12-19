import { useState, type ReactNode } from 'react';
import ClaimHover, { splitClaims } from '@components/claims/ClaimHover';
import type { HoverClaim } from '@data/claims';

const LINK_HOVER_MESSAGES: Record<string, string> = {
    '/diving': 'Wanna see my dive log?',
    '/books': 'Wanna check my books?',
    '/blog': 'Read my writings!',
    '/hobbies': 'Check out my hobbies!',
    '/about': 'Learn more about me!',
    '/achievements': 'Check out my achievements!',
    '/speaking': 'See where I\'ve spoken!',
    '/content': 'Check out my content!',
    '/resources': 'Browse my curated lists!',
    '/media': 'Check what people say about me!',
};

function dispatchSpriteSpeak(href: string, clear = false) {
    const message = clear ? null : LINK_HOVER_MESSAGES[href];
    if (message || clear) {
        window.dispatchEvent(new CustomEvent('sprite-speak', { detail: { message } }));
    }
}

interface MinimalBioSliderProps {
    bios: string[];
    claims?: HoverClaim[];
}

// Strip annotation syntax and render markdown links and bold
function renderBio(text: string, claims: HoverClaim[]) {
    // One hover card per claim per bio (the first mention gets it).
    const used = new Set<string>();
    // First, strip all annotation syntax {type:content} -> content
    let cleaned = text.replace(/\{(?:highlight|underline|circle|box):([^}]*)\}/g, '$1');

    // Split by newlines to preserve paragraph structure
    const paragraphs = cleaned.split('\n\n');

    return paragraphs.map((paragraph, pIndex) => {
        // Split by lines within paragraph
        const lines = paragraph.split('\n');

        return (
            <p key={pIndex} className={pIndex > 0 ? 'mt-4' : ''}>
                {lines.map((line, lIndex) => (
                    <span key={lIndex}>
                        {lIndex > 0 && <br />}
                        {renderLine(line, `${pIndex}-${lIndex}`, claims, used)}
                    </span>
                ))}
            </p>
        );
    });
}

// Wrap phrases that match a claim (hacking at 11, 40,000+ users...) in a hover card.
function annotate(text: string, keyPrefix: string, claims: HoverClaim[], used: Set<string>): ReactNode {
    if (!claims.length) return text;
    const parts = splitClaims(text, claims, used);
    if (parts.length === 1 && typeof parts[0] === 'string') return text;
    return parts.map((p, i) =>
        typeof p === 'string' ? p : (
            <ClaimHover key={`${keyPrefix}-c${i}`} claim={p.claim}>{p.text}</ClaimHover>
        )
    );
}

// Render a single line with bold and links
function renderLine(text: string, keyPrefix: string, claims: HoverClaim[], used: Set<string>) {
    // Match **bold** and [links](url)
    const parts = text.split(/(\*\*.*?\*\*|\[.*?\]\(.*?\))/g);

    return parts.map((part, i) => {
        const key = `${keyPrefix}-${i}`;

        // Bold
        if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={key}>{annotate(part.slice(2, -2), key, claims, used)}</strong>;
        }

        // Link
        const linkMatch = part.match(/^\[(.*?)\]\((.*?)\)$/);
        if (linkMatch) {
            const [, linkText, url] = linkMatch;
            const isExternal = url.startsWith('http://') || url.startsWith('https://');
            // Links like [dive](/diving) get their claim's card on the whole link text.
            const linkClaim = claims.find((c) => !used.has(c.id) && c.links?.includes(url));
            if (linkClaim) used.add(linkClaim.id);
            return (
                <a
                    key={key}
                    href={url}
                    className="text-blue-600 hover:text-blue-800 underline transition-colors"
                    {...(isExternal && { target: '_blank', rel: 'noopener noreferrer' })}
                    onMouseEnter={() => dispatchSpriteSpeak(url)}
                    onMouseLeave={() => dispatchSpriteSpeak(url, true)}
                >
                    {linkClaim ? <ClaimHover claim={linkClaim}>{linkText}</ClaimHover> : annotate(linkText, key, claims, used)}
                </a>
            );
        }

        return <span key={key}>{annotate(part, key, claims, used)}</span>;
    });
}

export default function MinimalBioSlider({ bios, claims = [] }: MinimalBioSliderProps) {
    const [level, setLevel] = useState(14);

    return (
        <div className="w-full max-w-2xl mx-auto">
            {/* Minimal Slider Control - Above bio */}
            <div className="flex items-center justify-center gap-4 mb-6">
                <span className="text-xs font-mono text-content-muted">
                    Bio length
                </span>
                <input
                    type="range"
                    min="0"
                    max="19"
                    value={level}
                    onChange={(e) => setLevel(Number(e.target.value))}
                    className="w-32 h-1.5 bg-surface-tertiary rounded-full appearance-none cursor-pointer minimal-slider"
                />
            </div>

            {/* Bio Text */}
            <div className="text-content-body leading-relaxed text-center">
                {renderBio(bios[level], claims)}
            </div>

            <style>{`
                .minimal-slider::-webkit-slider-thumb {
                    -webkit-appearance: none;
                    appearance: none;
                    width: 14px;
                    height: 14px;
                    border-radius: 50%;
                    background: #171717;
                    cursor: pointer;
                }
                .minimal-slider::-moz-range-thumb {
                    width: 14px;
                    height: 14px;
                    border-radius: 50%;
                    background: #171717;
                    cursor: pointer;
                    border: none;
                }
                .dark .minimal-slider::-webkit-slider-thumb {
                    background: #e5e5e5;
                }
                .dark .minimal-slider::-moz-range-thumb {
                    background: #e5e5e5;
                }
            `}</style>
        </div>
    );
}
