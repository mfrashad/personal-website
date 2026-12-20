import type { Transition } from 'framer-motion';

/**
 * Where a hero decoration should start so it can fly in from outside the
 * screen. The item moves outward from the viewport centre, through its own
 * centre, until it is fully past the nearest edge.
 *
 * x, y are the item's top-left in page coordinates; w, h its rough size.
 * Returns the offset from the final position, or null when the item isn't on
 * the first screen (it just sits in place, nobody would see it fly).
 */
export function flyInOffset(x: number, y: number, w: number, h: number) {
    if (typeof window === 'undefined') return null;
    const W = window.innerWidth;
    const H = window.innerHeight;
    const left = x;
    const top = y - window.scrollY;
    if (left + w < 0 || left > W || top + h < 0 || top > H) return null;

    const cx = left + w / 2;
    const cy = top + h / 2;
    let ux = cx - W / 2;
    let uy = cy - H / 2;
    const len = Math.hypot(ux, uy) || 1;
    ux /= len;
    uy /= len;

    const margin = 60;
    const tx = ux > 0.01 ? (W - left + margin) / ux : ux < -0.01 ? (left + w + margin) / -ux : Infinity;
    const ty = uy > 0.01 ? (H - top + margin) / uy : uy < -0.01 ? (top + h + margin) / -uy : Infinity;
    const t = Math.min(tx, ty);
    if (!Number.isFinite(t) || t <= 0) return null;

    return { x: ux * t, y: uy * t, spin: ux >= 0 ? 12 : -12 };
}

/** Entry motion: quick start, long soft landing, no bounce. */
export const FLY_IN_TRANSITION: Transition = { type: 'tween', duration: 1.1, ease: [0.16, 1, 0.3, 1] };
