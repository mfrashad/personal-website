import { useEffect, useRef, useState } from 'react';

// A tiny line-following robot: a row of IR sensors reads a white line, a PD controller steers.
// Tune Kp / Kd / speed and watch it wobble, hug the line, or fly off the track.

type Pt = { x: number; y: number };

const W = 760;
const H = 440;

function buildTrack(): Pt[] {
    // Closed loop: rounded rectangle with an S-bend on the bottom straight.
    const pts: Pt[] = [];
    const cx = W / 2;
    const cy = H / 2;
    const rx = 300;
    const ry = 160;
    for (let i = 0; i < 360; i++) {
        const t = (i / 360) * Math.PI * 2;
        // superellipse for long straights
        const c = Math.cos(t);
        const s = Math.sin(t);
        let x = cx + rx * Math.sign(c) * Math.pow(Math.abs(c), 0.45);
        let y = cy + ry * Math.sign(s) * Math.pow(Math.abs(s), 0.45);
        const wgt = Math.max(0, (s - 0.35) / 0.65);
        y += 30 * wgt * wgt * Math.sin((x - cx) / 50); // S-bends fade in along the bottom straight
        pts.push({ x, y });
    }
    return pts;
}

function distToTrack(p: Pt, track: Pt[]): number {
    let best = Infinity;
    for (let i = 0; i < track.length; i++) {
        const a = track[i];
        const b = track[(i + 1) % track.length];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
        const d = Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
        if (d < best) best = d;
    }
    return best;
}

const LINE = 12; // line half-width-ish (px)
const SENSORS = [-2, -1, 0, 1, 2];
const SPACING = 9;

export default function PidLineFollower() {
    const canvas = useRef<HTMLCanvasElement>(null);
    const graph = useRef<HTMLCanvasElement>(null);
    const [kp, setKp] = useState(0.55);
    const [kd, setKd] = useState(2.2);
    const [speed, setSpeed] = useState(2.2);
    const [status, setStatus] = useState('On the line');
    const params = useRef({ kp, kd, speed });
    params.current = { kp, kd, speed };
    const resetRef = useRef<() => void>(() => {});

    useEffect(() => {
        const cv = canvas.current!;
        const g = graph.current!;
        const ctx = cv.getContext('2d')!;
        const gtx = g.getContext('2d')!;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        cv.width = W * dpr;
        cv.height = H * dpr;
        ctx.scale(dpr, dpr);
        g.width = W * dpr;
        g.height = 70 * dpr;
        gtx.scale(dpr, dpr);
        const track = buildTrack();
        const bg = document.createElement('canvas');
        bg.width = W * dpr;
        bg.height = H * dpr;
        const b = bg.getContext('2d')!;
        b.scale(dpr, dpr);
        b.fillStyle = '#2f6b4f';
        b.fillRect(0, 0, W, H);
        b.strokeStyle = 'rgba(255,255,255,.06)';
        for (let x = 0; x < W; x += 40) { b.beginPath(); b.moveTo(x, 0); b.lineTo(x, H); b.stroke(); }
        for (let y = 0; y < H; y += 40) { b.beginPath(); b.moveTo(0, y); b.lineTo(W, y); b.stroke(); }
        b.strokeStyle = '#f7f5ea';
        b.lineWidth = LINE * 2;
        b.lineJoin = 'round';
        b.beginPath();
        track.forEach((p, i) => (i ? b.lineTo(p.x, p.y) : b.moveTo(p.x, p.y)));
        b.closePath();
        b.stroke();

        let robot = { x: track[0].x, y: track[0].y, a: Math.PI / 2 };
        let lastErr = 0;
        let trail: Pt[] = [];
        let errs: number[] = [];
        let off = 0;
        let raf = 0;
        let visible = true;

        const reset = () => {
            const p0 = track[0];
            const p1 = track[3];
            robot = { x: p0.x, y: p0.y, a: Math.atan2(p1.y - p0.y, p1.x - p0.x) };
            lastErr = 0;
            trail = [];
            errs = [];
            off = 0;
            setStatus('On the line');
        };
        resetRef.current = reset;
        reset();

        const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
        io.observe(cv);

        const step = () => {
            raf = requestAnimationFrame(step);
            if (!visible) return;
            const { kp, kd, speed } = params.current;
            for (let sub = 0; sub < 2; sub++) {
                // Sensor bar sits ahead of the robot, perpendicular to heading.
                const fx = robot.x + Math.cos(robot.a) * 16;
                const fy = robot.y + Math.sin(robot.a) * 16;
                const nx = -Math.sin(robot.a);
                const ny = Math.cos(robot.a);
                let sum = 0;
                let n = 0;
                const readings = SENSORS.map((k) => {
                    const p = { x: fx + nx * k * SPACING, y: fy + ny * k * SPACING };
                    const on = distToTrack(p, track) < LINE;
                    if (on) { sum += k; n++; }
                    return on;
                });
                let err: number;
                if (n) { err = sum / n; off = 0; } else { err = lastErr > 0 ? 3 : -3; off++; }
                const dErr = err - lastErr;
                lastErr = err;
                const turn = kp * err + kd * dErr;
                robot.a += Math.max(-0.35, Math.min(0.35, turn * 0.06));
                robot.x += Math.cos(robot.a) * speed * 0.5;
                robot.y += Math.sin(robot.a) * speed * 0.5;
                (robot as any).readings = readings;
                errs.push(err);
                if (errs.length > 380) errs.shift();
            }
            trail.push({ x: robot.x, y: robot.y });
            if (trail.length > 160) trail.shift();
            if (off > 40 || robot.x < -20 || robot.x > W + 20 || robot.y < -20 || robot.y > H + 20) {
                setStatus('Lost the line! Resetting…');
                off = 0;
                setTimeout(reset, 700);
            }

            ctx.drawImage(bg, 0, 0, W, H);
            ctx.strokeStyle = 'rgba(255, 190, 60, .9)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            trail.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
            ctx.stroke();

            ctx.save();
            ctx.translate(robot.x, robot.y);
            ctx.rotate(robot.a);
            ctx.fillStyle = '#1e1e1e';
            ctx.fillRect(-14, -12, 28, 24);
            ctx.fillStyle = '#c0392b';
            ctx.fillRect(-10, -8, 14, 16);
            ctx.fillStyle = '#888';
            ctx.fillRect(-12, -16, 12, 4);
            ctx.fillRect(-12, 12, 12, 4);
            const rd: boolean[] = (robot as any).readings || [];
            SENSORS.forEach((k, i) => {
                ctx.fillStyle = rd[i] ? '#ffd43b' : '#555';
                ctx.beginPath();
                ctx.arc(16, k * SPACING, 3.2, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.restore();

            gtx.clearRect(0, 0, W, 70);
            gtx.fillStyle = '#faf7ea';
            gtx.fillRect(0, 0, W, 70);
            gtx.strokeStyle = '#ddd6bd';
            gtx.beginPath();
            gtx.moveTo(0, 35);
            gtx.lineTo(W, 35);
            gtx.stroke();
            gtx.strokeStyle = '#c0392b';
            gtx.lineWidth = 2;
            gtx.beginPath();
            errs.forEach((e, i) => {
                const x = (i / 380) * W;
                const y = 35 - e * 10;
                i ? gtx.lineTo(x, y) : gtx.moveTo(x, y);
            });
            gtx.stroke();
            gtx.fillStyle = '#6a675e';
            gtx.font = '12px Manrope, sans-serif';
            gtx.fillText('error (which sensor sees the line)', 8, 14);
        };
        raf = requestAnimationFrame(step);
        return () => {
            cancelAnimationFrame(raf);
            io.disconnect();
        };
    }, []);

    const slider = (label: string, v: number, set: (n: number) => void, min: number, max: number, stepv: number, help: string) => (
        <label style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: '1 1 180px', fontSize: 14, fontWeight: 700 }}>
            <span>
                {label} <span style={{ fontFamily: 'ui-monospace, monospace', color: '#c0392b' }}>{v.toFixed(2)}</span>
            </span>
            <input type="range" min={min} max={max} step={stepv} value={v} onChange={(e) => set(+e.target.value)} />
            <span style={{ fontWeight: 400, fontSize: 12, color: '#6a675e' }}>{help}</span>
        </label>
    );

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <canvas ref={canvas} style={{ width: '100%', aspectRatio: `${W}/${H}`, borderRadius: 12, display: 'block' }} />
            <canvas ref={graph} style={{ width: '100%', aspectRatio: `${W}/70`, borderRadius: 8, display: 'block' }} />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'flex-start' }}>
                {slider('Kp', kp, setKp, 0, 2, 0.05, 'Proportional: how hard it turns toward the line')}
                {slider('Kd', kd, setKd, 0, 6, 0.1, 'Derivative: damps the wobble')}
                {slider('Speed', speed, setSpeed, 0.5, 5, 0.1, 'Faster = harder to hold the line')}
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', fontSize: 14 }}>
                <button type="button" onClick={() => resetRef.current()} style={btn}>Reset robot</button>
                <button type="button" onClick={() => { setKp(0.55); setKd(2.2); setSpeed(2.2); }} style={btn}>Tuned</button>
                <button type="button" onClick={() => { setKp(1.6); setKd(0); setSpeed(2.6); }} style={btn}>P only (wobbly)</button>
                <button type="button" onClick={() => { setKp(0.12); setKd(0.5); setSpeed(3.4); }} style={btn}>Too gentle</button>
                <span style={{ marginLeft: 'auto', fontWeight: 700 }}>{status}</span>
            </div>
        </div>
    );
}

const btn: React.CSSProperties = {
    padding: '8px 14px',
    borderRadius: 999,
    border: '1.5px solid rgba(0,0,0,.15)',
    background: '#fff',
    fontWeight: 700,
    cursor: 'pointer',
    fontFamily: 'inherit',
};
