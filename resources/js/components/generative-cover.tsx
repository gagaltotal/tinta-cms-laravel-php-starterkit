import { useMemo, type ReactNode } from 'react';
import { hashString } from '@/lib/utils';
import type { InkName } from '@/types';

const INKS: InkName[] = ['cyan', 'magenta', 'yellow', 'blue', 'green', 'orange', 'violet'];
const W = 800;
const H = 500;

function mulberry(seed: number) {
    let t = seed >>> 0;
    return () => {
        t += 0x6d2b79f5;
        let r = Math.imul(t ^ (t >>> 15), 1 | t);
        r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
        return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
}

const fillOf = (ink: InkName) => `var(--ink-${ink})`;

interface Art {
    a: ReactNode;
    b: ReactNode;
}

/** Enam komposisi dasar; setiap tulisan mendapat satu komposisi + pasangan tinta yang stabil dari slug-nya. */
function compose(seed: string, preferred?: InkName): Art {
    const r = mulberry(hashString(seed));
    const A = preferred ?? INKS[Math.floor(r() * INKS.length)];
    const B = INKS[(INKS.indexOf(A) + 1 + Math.floor(r() * (INKS.length - 1))) % INKS.length];
    const fa = fillOf(A);
    const fb = fillOf(B);
    const kind = Math.floor(r() * 6);

    switch (kind) {
        case 0: {
            // Orbit: dua cakram besar yang saling menimpa + satu cincin.
            const c1 = { x: 180 + r() * 420, y: 140 + r() * 220, r: 150 + r() * 100 };
            const c2 = { x: 180 + r() * 420, y: 140 + r() * 220, r: 120 + r() * 100 };
            return {
                a: <circle cx={c1.x} cy={c1.y} r={c1.r} fill={fa} />,
                b: (
                    <>
                        <circle cx={c2.x} cy={c2.y} r={c2.r} fill={fb} />
                        <circle cx={c1.x} cy={c1.y} r={c1.r + 36} fill="none" stroke={fb} strokeWidth={3} />
                    </>
                ),
            };
        }
        case 1: {
            // Ubin seperempat lingkaran (Bauhaus / kawung).
            const tiles: { x: number; y: number; rot: number; layer: 'a' | 'b' }[] = [];
            for (let row = 0; row < 5; row++) {
                for (let col = 0; col < 8; col++) {
                    tiles.push({ x: col * 100, y: row * 100, rot: Math.floor(r() * 4) * 90, layer: r() > 0.5 ? 'a' : 'b' });
                }
            }
            const draw = (layer: 'a' | 'b', fill: string) =>
                tiles
                    .filter((t) => t.layer === layer)
                    .map((t, i) => <path key={i} d="M0 0H100A100 100 0 0 1 0 100Z" fill={fill} transform={`translate(${t.x} ${t.y}) rotate(${t.rot} 50 50)`} />);
            return { a: draw('a', fa), b: draw('b', fb) };
        }
        case 2: {
            // Garis diagonal + matahari.
            const lines = Array.from({ length: 16 }, (_, i) => (
                <line key={i} x1={-260 + i * 64} y1={H + 20} x2={140 + i * 64} y2={-20} stroke={fa} strokeWidth={24} />
            ));
            return { a: lines, b: <circle cx={220 + r() * 360} cy={150 + r() * 200} r={130 + r() * 70} fill={fb} /> };
        }
        case 3: {
            // Lengkung konsentris.
            const cx = 200 + r() * 400;
            const band = (odd: number, stroke: string) =>
                Array.from({ length: 8 }, (_, i) => i)
                    .filter((i) => i % 2 === odd)
                    .map((i) => <circle key={i} cx={cx} cy={H + 10} r={50 + i * 46} fill="none" stroke={stroke} strokeWidth={34} />);
            return { a: band(0, fa), b: band(1, fb) };
        }
        case 4: {
            // Gelombang berlapis.
            const wave = (y: number, amp: number, phase: number, fill: string, key: number) => {
                const pts = Array.from({ length: 41 }, (_, i) => `${i * 20},${(y + Math.sin(i / 4 + phase) * amp).toFixed(1)}`);
                return <path key={key} d={`M0 ${H} L${pts.join(' L')} L${W} ${H}Z`} fill={fill} />;
            };
            return {
                a: [wave(150, 34, r() * 6, fa, 0), wave(300, 28, r() * 6, fa, 1)],
                b: [wave(220, 30, r() * 6, fb, 0), wave(380, 24, r() * 6, fb, 1)],
            };
        }
        default: {
            // Halftone: titik membesar menuju satu pusat + satu cakram.
            const fx = 140 + r() * 520;
            const fy = 100 + r() * 300;
            const dots: ReactNode[] = [];
            for (let row = 0; row < 13; row++) {
                for (let col = 0; col < 20; col++) {
                    const x = 20 + col * 40;
                    const y = 20 + row * 40;
                    const radius = Math.max(0, 17 - Math.hypot(x - fx, y - fy) / 22);
                    if (radius > 1) dots.push(<circle key={`${row}-${col}`} cx={x} cy={y} r={radius} fill={fa} />);
                }
            }
            return { a: dots, b: <circle cx={W - fx} cy={H - fy} r={120 + r() * 60} fill={fb} /> };
        }
    }
}

export function GenerativeCover({ seed, ink, className }: { seed: string; ink?: InkName; className?: string }) {
    const art = useMemo(() => compose(seed, ink), [seed, ink]);

    return (
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className={`art block size-full ${className ?? ''}`} aria-hidden focusable="false">
            <g className="layer layer-a">{art.a}</g>
            <g className="layer layer-b">{art.b}</g>
        </svg>
    );
}
