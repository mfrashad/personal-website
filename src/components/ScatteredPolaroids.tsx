import { useEffect, useState, useRef } from 'react';
import DraggablePolaroid from './DraggablePolaroid';

// Import polaroid images (WebP optimized)
// Only import enabled polaroid images
import contentImg from '@assets/polaroids/content.webp';
import coding2Img from '@assets/polaroids/coding2.webp';
import judgingImg from '@assets/polaroids/judging.webp';
import ontvImg from '@assets/polaroids/ontv.webp';
import polaroidImg from '@assets/polaroids/polaroid.webp';
import profileImg from '@assets/polaroids/profile.webp';
import readingImg from '@assets/polaroids/reading.webp';
import selfieImg from '@assets/polaroids/selfie.webp';
import speakingImg from '@assets/polaroids/speaking.webp';
import speaking4Img from '@assets/polaroids/speaking4.webp';
import talkImg from '@assets/polaroids/talk.webp';

// Placeholder for disabled polaroids (not downloaded)
const DISABLED = { src: '' };

interface PolaroidData {
    src: string;
    srcVar?: string;
    alt: string;
    caption: string;
    /** Hero polaroids (no anchor): page position, X at REFERENCE_WIDTH. */
    initialX?: number;
    initialY?: number;
    /**
     * CSS selector of the section (or row) this polaroid belongs to. It follows that element,
     * so sections can be reordered or change height without touching the numbers here.
     */
    anchor?: string;
    /** Which page margin it sits in, beside the content column. */
    side?: 'left' | 'right';
    /** Pixels from the anchor's top edge. Negative = above it (used for full-width rows). */
    offsetY?: number;
    /** Preferred pixels between the content column and the polaroid. Shrinks on narrow screens. */
    gap?: number;
    rotation: number;
    zIndex: number;
    enabled?: boolean;
    hoverMessage?: string;
    href?: string;
}

// Define polaroid positions scattered across the page
const polaroidsConfig: PolaroidData[] = [
    {
        src: profileImg.src,
        srcVar: 'profileImg.src',
        alt: 'Profile',
        caption: 'That\'s me!',
        initialX: 55,
        initialY: 227,
        rotation: -5,
        zIndex: 100,
        enabled: true,
        hoverMessage: 'Check out my achievements!',
        href: '/achievements'
    },
    {
        src: selfieImg.src,
        srcVar: 'selfieImg.src',
        alt: 'Selfie',
        caption: 'Hello there!',
        initialX: 177,
        initialY: 567,
        rotation: 7,
        zIndex: 101,
        enabled: true,
        hoverMessage: 'Learn more about me!',
        href: '/about'
    },
    {
        src: contentImg.src,
        srcVar: 'contentImg.src',
        alt: 'Shooting interview',
        caption: 'Shooting interview',
        anchor: '#media-mentions',
        side: 'left',
        offsetY: -60,
        gap: 84,
        rotation: -4,
        zIndex: 102,
        enabled: true
    },
    {
        src: polaroidImg.src,
        srcVar: 'polaroidImg.src',
        alt: 'Polaroid moment',
        caption: 'In podcast',
        anchor: '#media-mentions',
        side: 'left',
        offsetY: 200,
        gap: 72,
        rotation: 6,
        zIndex: 103,
        enabled: true
    },
    {
        src: judgingImg.src,
        srcVar: 'judgingImg.src',
        alt: 'Judging hackathon',
        caption: 'Judging competition',
        anchor: '#stats',
        side: 'left',
        offsetY: -20,
        gap: 70,
        rotation: -3,
        zIndex: 104,
        enabled: true
    },
    {
        src: speakingImg.src,
        srcVar: 'speakingImg.src',
        alt: 'Speaking at conference',
        caption: 'Speaking at a conference',
        anchor: '#speaking',
        side: 'right',
        offsetY: -100,
        gap: 84,
        rotation: 5,
        zIndex: 105,
        enabled: true
    },
    {
        src: DISABLED.src,
        srcVar: 'speaking2Img.src',
        alt: 'Speaking',
        caption: 'On stage',
        initialX: 100,
        initialY: 2400,
        rotation: -6,
        zIndex: 106,
        enabled: false
    },
    {
        src: talkImg.src,
        srcVar: 'talkImg.src',
        alt: 'Giving a talk',
        caption: 'Tech talk',
        anchor: '#speaking',
        side: 'left',
        offsetY: -160,
        gap: 98,
        rotation: 4,
        zIndex: 107,
        enabled: true
    },
    {
        src: DISABLED.src,
        srcVar: 'speaking3Img.src',
        alt: 'Conference talk',
        caption: 'Tech conference',
        initialX: 100,
        initialY: 2800,
        rotation: -4,
        zIndex: 108,
        enabled: false
    },
    {
        src: DISABLED.src,
        srcVar: 'writingImg.src',
        alt: 'Writing',
        caption: 'Sharing my thoughts',
        initialX: 68,
        initialY: 3687,
        rotation: 7,
        zIndex: 109,
        enabled: false
    },
    {
        src: DISABLED.src,
        srcVar: 'codeImg.src',
        alt: 'Coding',
        caption: 'Writing code',
        initialX: 100,
        initialY: 4400,
        rotation: -5,
        zIndex: 110,
        enabled: false
    },
    {
        src: coding2Img.src,
        srcVar: 'coding2Img.src',
        alt: 'Coding session',
        caption: 'Building projects',
        anchor: '#projects .slider-wrapper',
        side: 'left',
        offsetY: -290,
        gap: 72,
        rotation: 6,
        zIndex: 111,
        enabled: true
    },
    {
        src: DISABLED.src,
        srcVar: 'coding3Img.src',
        alt: 'Coding time',
        caption: 'Hacking away',
        initialX: 100,
        initialY: 4600,
        rotation: -3,
        zIndex: 112,
        enabled: false
    },
    {
        src: DISABLED.src,
        srcVar: 'skydivingImg.src',
        alt: 'Skydiving',
        caption: 'First skydive!',
        initialX: 233,
        initialY: 6183,
        rotation: 4,
        zIndex: 113,
        enabled: false
    },
    {
        src: DISABLED.src,
        srcVar: 'surfingImg.src',
        alt: 'Surfing',
        caption: 'Learning to surf',
        initialX: 1544,
        initialY: 6201,
        rotation: -6,
        zIndex: 114,
        enabled: false
    },
    {
        src: DISABLED.src,
        srcVar: 'snowboardingImg.src',
        alt: 'Snowboarding',
        caption: 'Winter adventures',
        initialX: 101,
        initialY: 6313,
        rotation: 5,
        zIndex: 115,
        enabled: false
    },
    {
        src: DISABLED.src,
        srcVar: 'divingImg.src',
        alt: 'Diving',
        caption: 'Underwater exploration',
        initialX: 1389,
        initialY: 6228,
        rotation: -4,
        zIndex: 116,
        enabled: false
    },
    {
        src: DISABLED.src,
        srcVar: 'camelImg.src',
        alt: 'Camel riding',
        caption: 'Desert adventures',
        initialX: -30,
        initialY: 6220,
        rotation: 7,
        zIndex: 117,
        enabled: false
    },
    {
        src: readingImg.src,
        srcVar: 'readingImg.src',
        alt: 'Reading',
        caption: 'i love reading :)',
        anchor: '#hobbies .skill-scroll-container',
        side: 'right',
        offsetY: -290,
        gap: 60,
        rotation: -5,
        zIndex: 118,
        enabled: true
    },
    {
        src: DISABLED.src,
        srcVar: 'cookingImg.src',
        alt: 'Cooking',
        caption: 'Culinary adventures',
        initialX: 100,
        initialY: 6900,
        rotation: 6,
        zIndex: 119,
        enabled: false
    },
    {
        src: speaking4Img.src,
        srcVar: 'speaking4Img.src',
        alt: 'Presenting',
        caption: 'Sharing knowledge',
        anchor: '#speaking',
        side: 'left',
        offsetY: 115,
        gap: 92,
        rotation: -4,
        zIndex: 120,
        enabled: true
    },
    {
        src: ontvImg.src,
        srcVar: 'ontvImg.src',
        alt: 'On TV',
        caption: 'TV appearance',
        anchor: '#media-mentions',
        side: 'right',
        offsetY: 0,
        gap: 84,
        rotation: 5,
        zIndex: 121,
        enabled: true
    }
];

const CONTENT_WIDTH = 1024; // max-w-screen-lg, see Grid.astro
const POLAROID_WIDTH = 200;
const MIN_GAP = 28; // leaves room for the rotated corners
const EDGE_INSET = 20;
const MIN_VISIBLE = 72; // hide a polaroid when less than this would show

/** Layout position, ignoring transforms (sections animate in with translateY). */
const pageTop = (el: HTMLElement) => {
    let top = 0;
    for (let node: HTMLElement | null = el; node; node = node.offsetParent as HTMLElement | null) top += node.offsetTop;
    return top;
};

export default function ScatteredPolaroids() {
    const [screenWidth, setScreenWidth] = useState(0);
    const [isSaving, setIsSaving] = useState(false);
    const [isDev, setIsDev] = useState(false);
    const [showDevPanel, setShowDevPanel] = useState(false);
    const [enabledPolaroids, setEnabledPolaroids] = useState<Map<number, boolean>>(new Map());
    // Dragged polaroids, already converted back to config values (dev save)
    const draggedPlacements = useRef<Map<number, Partial<PolaroidData>>>(new Map());
    const defaultPolaroidStackPositions = new Map<number, { x: number; y: number }>([
        [0, { x: 788, y: 206 }],
        [1, { x: 450, y: 72 }],
    ]);
    const [stackPositions, setStackPositions] = useState<Map<number, { x: number; y: number }>>(defaultPolaroidStackPositions);
    const stackPositionsRef = useRef(stackPositions);
    stackPositionsRef.current = stackPositions;

    // Reference viewport width that positions were designed for
    const REFERENCE_WIDTH = 1692;

    // Page-space top of each anchor element, measured from the live layout
    const [anchorTops, setAnchorTops] = useState<Record<string, number>>({});

    const heroScale = screenWidth / REFERENCE_WIDTH;

    /** Final page position, or null when it isn't measured yet or the margin is too narrow for it. */
    const resolvePosition = (p: PolaroidData): { x: number; y: number } | null => {
        if (!p.anchor) return { x: (p.initialX ?? 100) * heroScale, y: p.initialY ?? 0 };
        const top = anchorTops[p.anchor];
        if (top === undefined) return null;
        const margin = (screenWidth - CONTENT_WIDTH) / 2;
        // Never touch the content: on narrow screens the polaroid slides off the page edge instead
        const preferred = p.gap ?? MIN_GAP;
        const gap = Math.min(preferred, Math.max(MIN_GAP, margin - POLAROID_WIDTH - EDGE_INSET));
        if (margin - gap < MIN_VISIBLE) return null;
        const x = p.side === 'right' ? margin + CONTENT_WIDTH + gap : margin - gap - POLAROID_WIDTH;
        return { x, y: top + (p.offsetY ?? 0) };
    };

    useEffect(() => {
        // Set initial width
        setScreenWidth(document.documentElement.clientWidth);

        // Check if we're in development
        setIsDev(window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

        // Load saved stack positions
        const saved = localStorage.getItem('polaroidStackPositions');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                const map = new Map<number, { x: number; y: number }>();
                Object.entries(parsed).forEach(([k, v]) => map.set(Number(k), v as { x: number; y: number }));
                setStackPositions(map);
            } catch {}
        }

        // Update on resize
        const handleResize = () => setScreenWidth(document.documentElement.clientWidth);
        window.addEventListener('resize', handleResize);

        // Listen for save-stack-positions event from decorations
        const handleSaveStack = () => {
            const obj: Record<string, { x: number; y: number }> = {};
            stackPositionsRef.current.forEach((v, k) => { obj[k] = v; });
            localStorage.setItem('polaroidStackPositions', JSON.stringify(obj));
        };

        window.addEventListener('save-stack-positions', handleSaveStack);

        return () => {
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('save-stack-positions', handleSaveStack);
        };
    }, []);

    // Keep anchored polaroids beside their section whenever the page layout changes
    // (bio length, late images, fonts, resizing)
    useEffect(() => {
        const selectors = [...new Set(polaroidsConfig.flatMap((p) => (p.anchor ? [p.anchor] : [])))];
        const measure = () => {
            const next: Record<string, number> = {};
            for (const selector of selectors) {
                const el = document.querySelector<HTMLElement>(selector);
                if (el) next[selector] = pageTop(el);
            }
            setAnchorTops((prev) => (selectors.every((k) => prev[k] === next[k]) ? prev : next));
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(document.body);
        // Sections can trade height without the body changing size
        selectors.forEach((selector) => {
            const section = document.querySelector(selector)?.closest('[id]');
            if (section) observer.observe(section);
        });
        return () => observer.disconnect();
    }, []);

    // Initialize enabled state from config
    useEffect(() => {
        const initialEnabled = new Map<number, boolean>();
        polaroidsConfig.forEach((config, index) => {
            initialEnabled.set(index, config.enabled !== false);
        });
        setEnabledPolaroids(initialEnabled);
    }, []);

    // Use polaroidsConfig directly
    const polaroids = polaroidsConfig;

    // Handle position changes
    const handlePositionChange = (index: number, x: number, y: number) => {
        const { anchor } = polaroidsConfig[index];
        if (!anchor) {
            draggedPlacements.current.set(index, { initialX: Math.round(x / heroScale), initialY: Math.round(y) });
            return;
        }
        const margin = (screenWidth - CONTENT_WIDTH) / 2;
        const side = x + POLAROID_WIDTH / 2 < screenWidth / 2 ? 'left' : 'right';
        const gap = side === 'left' ? margin - POLAROID_WIDTH - x : x - margin - CONTENT_WIDTH;
        draggedPlacements.current.set(index, {
            side,
            gap: Math.max(MIN_GAP, Math.round(gap)),
            offsetY: Math.round(y - (anchorTops[anchor] ?? 0))
        });
    };

    // Toggle polaroid visibility
    const togglePolaroid = (index: number) => {
        setEnabledPolaroids(prev => {
            const next = new Map(prev);
            next.set(index, !prev.get(index));
            return next;
        });
    };

    // Save positions to file
    const savePositions = async () => {
        setIsSaving(true);
        try {
            // Convert current positions to config format
            const updatedConfig = polaroidsConfig.map(({ src, ...config }, index) => ({
                ...config,
                ...draggedPlacements.current.get(index),
                enabled: enabledPolaroids.get(index) !== false
            }));

            const response = await fetch('/api/save-polaroids', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatedConfig)
            });

            const responseText = await response.text();

            if (response.ok) {
                alert('Polaroid positions saved! The file has been updated.');
            } else {
                let errorMsg = 'Unknown error';
                try {
                    const error = JSON.parse(responseText);
                    errorMsg = error.error || error.message || responseText;
                } catch {
                    errorMsg = responseText;
                }
                alert('Error saving: ' + errorMsg);
            }
        } catch (error) {
            console.error('Save error:', error);
            alert('Error saving positions: ' + error);
        } finally {
            setIsSaving(false);
        }
    };

    // Don't render until we have screen width
    if (screenWidth === 0) return null;

    // Default stack center for items without a saved position
    const defaultStackX = screenWidth / 2 - 100;
    const defaultStackY = 150;

    return (
        <>
            {polaroids.map((polaroid, index) => {
                const isEnabled = enabledPolaroids.get(index) !== false;
                if (!isEnabled) return null;

                const position = resolvePosition(polaroid);
                if (!position) return null;

                // Only hero polaroids fly in; the rest just sit beside their section
                const isHeroArea = !polaroid.anchor;
                const savedStack = stackPositions.get(index);
                const itemStackX = savedStack?.x ?? defaultStackX;
                const itemStackY = savedStack?.y ?? defaultStackY;

                return (
                    <DraggablePolaroid
                        key={index}
                        src={polaroid.src}
                        alt={polaroid.alt}
                        caption={polaroid.caption}
                        initialX={position.x}
                        initialY={position.y}
                        rotation={polaroid.rotation}
                        zIndex={polaroid.zIndex}
                        hoverMessage={polaroid.hoverMessage}
                        href={polaroid.href}
                        onPositionChange={(x, y) => handlePositionChange(index, x, y)}
                        {...(isHeroArea ? {
                            stackX: itemStackX,
                            stackY: itemStackY,
                            onStackPositionChange: (x: number, y: number) => {
                                setStackPositions(prev => {
                                    const next = new Map(prev);
                                    next.set(index, { x, y });
                                    return next;
                                });
                            },
                            animationDelay: 0.35 + index * 0.08,
                        } : {})}
                    />
                );
            })}

            {/* Dev Tools - only in development */}
            {isDev && (
                <>
                    {/* Toggle Dev Panel Button */}
                    <button
                        onClick={() => setShowDevPanel(!showDevPanel)}
                        className="fixed top-20 left-4 z-[1000] bg-pink-600 hover:bg-pink-700 text-white px-4 py-2 rounded-lg shadow-lg font-medium transition-colors"
                        style={{ pointerEvents: 'auto' }}
                    >
                        {showDevPanel ? '✖️ Close Polaroid Panel' : '📸 Polaroid Settings'}
                    </button>

                    {/* Dev Panel */}
                    {showDevPanel && (
                        <div
                            className="fixed top-36 left-4 z-[1000] bg-white rounded-lg shadow-2xl p-4 max-h-[60vh] overflow-y-auto w-80"
                            style={{ pointerEvents: 'auto' }}
                        >
                            <h3 className="font-bold text-lg mb-3 text-gray-800">Polaroid Controls</h3>
                            <div className="space-y-2 mb-4">
                                {polaroidsConfig.map((config, index) => (
                                    <label
                                        key={index}
                                        className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={enabledPolaroids.get(index) !== false}
                                            onChange={() => togglePolaroid(index)}
                                            className="w-4 h-4"
                                        />
                                        <img
                                            src={config.src}
                                            alt={config.alt}
                                            className="w-8 h-8 object-cover rounded"
                                        />
                                        <div className="flex flex-col">
                                            <span className="text-sm text-gray-700">{config.caption}</span>
                                            <span className="text-xs text-gray-400">{config.alt}</span>
                                        </div>
                                    </label>
                                ))}
                            </div>
                            <div className="text-xs text-gray-500 mb-2">
                                Drag polaroids to position them, then click save.
                            </div>
                        </div>
                    )}

                    {/* Save button */}
                    <button
                        onClick={savePositions}
                        disabled={isSaving}
                        className="fixed top-20 right-4 z-[1000] bg-pink-600 hover:bg-pink-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg shadow-lg font-medium transition-colors"
                        style={{ pointerEvents: 'auto' }}
                    >
                        {isSaving ? 'Saving...' : '💾 Save Polaroid Positions'}
                    </button>
                </>
            )}
        </>
    );
}
