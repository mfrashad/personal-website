import { useState } from 'react';

interface MediaMention {
    title: string;
    publication: string;
    date: string;
    url: string;
    type: 'article'| 'newspaper'| 'radio' | 'tv' |'podcast' | 'video' | 'interview';
    image?: string;
}

interface MediaMentionListProps {
    mentions: MediaMention[];
}

// Each logo links to the piece it stands for: `pub` matches a mention's publication; `href` overrides it.
const mediaLogos: { name: string; logo: string; pub?: string; href?: string }[] = [
    { name: 'Kosmo', logo: '/media/logo/Kosmo!_logo_2020.webp', pub: 'Kosmo' },
    { name: 'WargaBiz', logo: '/media/logo/wargabiz.webp', pub: 'WargaBiz' },
    { name: 'BERNAMA', logo: '/media/logo/bernama.webp', pub: 'BERNAMA' },
    { name: 'The Borneo Post', logo: '/media/logo/borneopost.webp', pub: 'The Borneo Post' },
    { name: 'Era FM', logo: '/media/logo/erafm.webp', pub: 'Era.fm Radio' },
    { name: 'Sin Chew', logo: '/media/logo/sinchew.webp', href: '/media/sinchew.jpg' },
    { name: 'The Star', logo: '/media/logo/thestar.webp', pub: 'The Star' },
    { name: 'TV1', logo: '/media/logo/tv1.webp', href: '/speaking/rtm-tv1-interview-2025' },
    { name: 'UTP', logo: '/media/logo/utp.webp', pub: 'UTP' },
];

// Left off the homepage list (still on /mentions).
const HOME_HIDDEN = ['Hankyoreh'];

export default function MediaMentionList({ mentions }: MediaMentionListProps) {
    const [hoveredMention, setHoveredMention] = useState<string | null>(null);
    const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

    // Duplicate logos for seamless infinite scroll
    const duplicatedLogos = [...mediaLogos, ...mediaLogos];
    const logoHref = (media: (typeof mediaLogos)[number]) => {
        if (media.href) return media.href;
        const url = mentions.find((m) => m.publication === media.pub)?.url;
        return url && url !== '#' ? url : '/mentions';
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const handleMouseEnter = (mentionUrl: string) => {
        const mention = mentions.find(m => m.url === mentionUrl);
        if (!mention?.image) return;
        setHoveredMention(mentionUrl);
    };

    const handleMouseMove = (event: React.MouseEvent) => {
        setMousePosition({ x: event.clientX, y: event.clientY });
    };

    const handleMouseLeave = () => {
        setHoveredMention(null);
    };

    return (
        <div className="relative">
            {/* List: the 8 latest, minus the ones kept for /mentions only */}
            <ul className="space-y-1 font-mono text-xs mb-8">
                {mentions.filter((m) => !HOME_HIDDEN.includes(m.publication)).slice(0, 8).map((mention, index) => (
                    <li
                        key={index}
                        className={`border-b border-neutral-200 hover:bg-neutral-50 transition-all duration-200 ${
                            hoveredMention && hoveredMention !== mention.url ? 'opacity-20' : ''
                        }`}
                    >
                        <a
                            href={mention.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block py-2 px-2 group"
                            onMouseEnter={() => handleMouseEnter(mention.url)}
                            onMouseMove={handleMouseMove}
                            onMouseLeave={handleMouseLeave}
                        >
                            <div className="flex items-center justify-between gap-4">
                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                    <div className="font-semibold text-neutral-900 group-hover:text-blue-600 transition-colors shrink-0">
                                        {mention.publication}
                                    </div>
                                    <div className="text-neutral-500 truncate">
                                        {mention.title}
                                    </div>
                                </div>
                                <div className="text-neutral-400 flex-shrink-0">
                                    {formatDate(mention.date)}
                                </div>
                            </div>
                        </a>
                    </li>
                ))}
            </ul>

            {/* Moving banner, packed tight so nearly every logo is on screen at once */}
            <div className="relative overflow-hidden py-8 border-t border-neutral-200 mb-8">
                {/* Gradient overlays for smooth edges */}
                <div className="absolute left-0 top-0 w-10 h-full bg-gradient-to-r from-white to-transparent z-10"></div>
                <div className="absolute right-0 top-0 w-10 h-full bg-gradient-to-l from-white to-transparent z-10"></div>

                {/* Scrolling track: two copies of the logos, moved left by exactly one copy */}
                <div className="flex w-max items-center animate-infinite-scroll hover:[animation-play-state:paused]">
                    {duplicatedLogos.map((media, index) => (
                        <a
                            key={`${media.name}-${index}`}
                            href={logoHref(media)}
                            target={logoHref(media).startsWith('http') ? '_blank' : undefined}
                            rel="noopener noreferrer"
                            aria-label={`${media.name} coverage`}
                            aria-hidden={index >= mediaLogos.length ? true : undefined}
                            tabIndex={index >= mediaLogos.length ? -1 : undefined}
                            className="flex-shrink-0 px-4 flex items-center justify-center"
                        >
                            <img
                                src={media.logo}
                                alt={media.name}
                                className="h-8 md:h-10 w-auto max-w-[120px] object-contain opacity-70 hover:opacity-100 transition-opacity duration-300 grayscale hover:grayscale-0"
                                onError={(e) => {
                                    const target = e.target as HTMLImageElement;
                                    target.style.display = 'none';
                                    const textDiv = document.createElement('div');
                                    textDiv.className = 'text-gray-500 font-semibold text-sm text-center px-4 py-2 border border-gray-300 rounded';
                                    textDiv.textContent = media.name;
                                    target.parentElement?.appendChild(textDiv);
                                }}
                            />
                        </a>
                    ))}
                </div>
            </div>

            {/* View All Button */}
            <div className="text-center mb-8">
                <a
                    href="/mentions"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 transition-colors font-medium text-sm"
                >
                    <span>View all mentions</span>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M6 3L11 8L6 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                </a>
            </div>

            {/* Image Preview on Hover */}
            {hoveredMention && (
                (() => {
                    const mention = mentions.find(m => m.url === hoveredMention);
                    if (!mention?.image) return null;

                    const coverDistance = 32;

                    return (
                        <div
                            className="fixed z-50 pointer-events-none"
                            style={{
                                left: `${mousePosition.x + coverDistance}px`,
                                top: `${mousePosition.y - 200 - coverDistance}px`,
                            }}
                        >
                            <img
                                src={mention.image}
                                alt={mention.title}
                                className="w-80 h-auto rounded-lg shadow-2xl border-2 border-white"
                            />
                        </div>
                    );
                })()
            )}
        </div>
    );
}
