import { useEffect, useRef, useState } from 'react';

// Drag a slider to scrub through a clip (e.g. a GAN interpolation or a slider sweep from a demo
// video), or through a list of frames. Gently ping-pongs on its own until the visitor grabs it.

interface Props {
    src?: string; // mp4 clip
    frames?: string[]; // or a list of images
    start?: number; // seconds
    end?: number; // seconds
    leftLabel?: string;
    rightLabel?: string;
    label?: string;
    aspect?: string; // e.g. "16/9"
    fit?: 'cover' | 'contain';
    background?: string;
}

export default function VideoScrub({ src, frames, start = 0, end, leftLabel, rightLabel, label = 'Drag to morph', aspect = '16/9', fit = 'contain', background = '#111' }: Props) {
    const video = useRef<HTMLVideoElement>(null);
    const [t, setT] = useState(0);
    const [touched, setTouched] = useState(false);
    const [dur, setDur] = useState(end ?? 0);

    useEffect(() => {
        if (touched) return;
        let raf = 0;
        let t0 = performance.now();
        const loop = (now: number) => {
            const p = ((now - t0) / 5000) % 2;
            setT(p < 1 ? easeInOut(p) : easeInOut(2 - p));
            raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        return () => cancelAnimationFrame(raf);
    }, [touched]);

    useEffect(() => {
        const v = video.current;
        if (!v || !dur) return;
        const target = start + t * (dur - start);
        if (Math.abs(v.currentTime - target) > 0.03 && !v.seeking) v.currentTime = target;
    }, [t, dur, start]);

    const idx = frames ? Math.min(frames.length - 1, Math.round(t * (frames.length - 1))) : 0;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ position: 'relative', aspectRatio: aspect, background, borderRadius: 12, overflow: 'hidden' }}>
                {src && (
                    <video
                        ref={video}
                        src={src}
                        muted
                        playsInline
                        preload="auto"
                        onLoadedMetadata={(e) => setDur(end ?? (e.currentTarget.duration || 0))}
                        style={{ width: '100%', height: '100%', objectFit: fit, display: 'block' }}
                    />
                )}
                {frames &&
                    frames.map((f, i) => (
                        <img
                            key={f}
                            src={f}
                            alt=""
                            loading={i === 0 ? 'eager' : 'lazy'}
                            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: fit, opacity: i === idx ? 1 : 0 }}
                        />
                    ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 14, fontWeight: 700 }}>
                {leftLabel && <span style={{ whiteSpace: 'nowrap' }}>{leftLabel}</span>}
                <input
                    type="range"
                    min={0}
                    max={1000}
                    value={Math.round(t * 1000)}
                    aria-label={label}
                    onPointerDown={() => setTouched(true)}
                    onChange={(e) => {
                        setTouched(true);
                        setT(+e.target.value / 1000);
                    }}
                    style={{ flex: 1, accentColor: 'var(--cs-accent, #919e29)' }}
                />
                {rightLabel && <span style={{ whiteSpace: 'nowrap' }}>{rightLabel}</span>}
            </div>
            {!touched && <div style={{ textAlign: 'center', fontFamily: "'Kite One', cursive", color: '#6a675e', fontSize: 15 }}>↑ {label}</div>}
        </div>
    );
}

const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
