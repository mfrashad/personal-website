// Hand-drawn SVG path helpers for the case-study pages.
// Deterministic (seeded) so a page renders the same wobble on every build.

export type Pt = [number, number];

export function rng(seed: number | string) {
    let h = typeof seed === 'number' ? seed : 0;
    if (typeof seed === 'string') {
        for (let i = 0; i < seed.length; i++) h = (Math.imul(31, h) + seed.charCodeAt(i)) | 0;
    }
    let s = h >>> 0 || 1;
    return () => {
        s ^= s << 13;
        s ^= s >>> 17;
        s ^= s << 5;
        return ((s >>> 0) % 100000) / 100000;
    };
}

const f = (n: number) => Math.round(n * 10) / 10;

/** A slightly bowed line from a to b, drawn as a quadratic curve. */
export function roughLine(a: Pt, b: Pt, r: () => number, wobble = 1.2): string {
    const j = () => (r() - 0.5) * wobble * 2;
    const mx = (a[0] + b[0]) / 2 + j() * 1.5;
    const my = (a[1] + b[1]) / 2 + j() * 1.5;
    return `M${f(a[0] + j())} ${f(a[1] + j())} Q${f(mx)} ${f(my)} ${f(b[0] + j())} ${f(b[1] + j())}`;
}

/** Two overlapping passes of a rectangle, like a pen going round twice. */
export function roughRect(x: number, y: number, w: number, h: number, r: () => number, wobble = 1.2, passes = 2): string {
    const out: string[] = [];
    for (let p = 0; p < passes; p++) {
        const o = p === 0 ? 0 : wobble * 0.8;
        out.push(roughLine([x - o, y], [x + w + o, y], r, wobble));
        out.push(roughLine([x + w, y - o], [x + w, y + h + o], r, wobble));
        out.push(roughLine([x + w + o, y + h], [x - o, y + h], r, wobble));
        out.push(roughLine([x, y + h + o], [x, y - o], r, wobble));
    }
    return out.join(' ');
}

/** A wobbly ellipse drawn with a slight overshoot at the end. */
export function roughEllipse(cx: number, cy: number, rx: number, ry: number, r: () => number, wobble = 1.5): string {
    const steps = 18;
    const start = r() * Math.PI * 2;
    const pts: Pt[] = [];
    for (let i = 0; i <= steps + 2; i++) {
        const t = start + (i / steps) * Math.PI * 2;
        const k = 1 + (r() - 0.5) * 0.06;
        pts.push([cx + Math.cos(t) * rx * k + (r() - 0.5) * wobble, cy + Math.sin(t) * ry * k + (r() - 0.5) * wobble]);
    }
    return smooth(pts);
}

/** Catmull-Rom → cubic Bézier through points. */
export function smooth(pts: Pt[]): string {
    if (pts.length < 2) return '';
    let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
    for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i - 1] || pts[i];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[i + 2] || p2;
        const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
        const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
        d += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
    }
    return d;
}

/**
 * A curved hand-drawn arrow from a to b. `bend` pushes the midpoint sideways
 * (fraction of the length, sign picks the side). Returns the shaft and head.
 */
export function roughArrow(a: Pt, b: Pt, r: () => number, bend = 0.2, head = 14): { shaft: string; head: string } {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const c: Pt = [a[0] + dx / 2 + nx * len * bend, a[1] + dy / 2 + ny * len * bend];
    const pts: Pt[] = [];
    for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        const x = (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0];
        const y = (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1];
        const w = i === 0 || i === 8 ? 0 : (r() - 0.5) * 1.4;
        pts.push([x + w, y + w]);
    }
    // Head direction = tangent at the end.
    const tx = b[0] - c[0];
    const ty = b[1] - c[1];
    const tl = Math.hypot(tx, ty) || 1;
    const ux = tx / tl;
    const uy = ty / tl;
    const spread = 0.5 + r() * 0.15;
    const h1: Pt = [b[0] - head * (ux * Math.cos(spread) - uy * Math.sin(spread)), b[1] - head * (uy * Math.cos(spread) + ux * Math.sin(spread))];
    const h2: Pt = [b[0] - head * (ux * Math.cos(-spread) - uy * Math.sin(-spread)), b[1] - head * (uy * Math.cos(-spread) + ux * Math.sin(-spread))];
    return {
        shaft: smooth(pts),
        head: `M${f(h1[0])} ${f(h1[1])} L${f(b[0])} ${f(b[1])} L${f(h2[0])} ${f(h2[1])}`,
    };
}

/** Scribbly underline under a word, as a path in a 100 x 12 box. */
export function scribbleUnderline(r: () => number): string {
    const pts: Pt[] = [];
    for (let i = 0; i <= 6; i++) pts.push([2 + i * 16, 6 + (r() - 0.5) * 4]);
    const back: Pt[] = [];
    for (let i = 6; i >= 1; i--) back.push([4 + i * 15, 9 + (r() - 0.5) * 3]);
    return smooth([...pts, ...back]);
}
