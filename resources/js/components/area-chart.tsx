import { motion } from 'motion/react';
import { useState, type PointerEvent } from 'react';
import { formatNumber } from '@/lib/utils';

interface Series {
    name: string;
    values: number[];
    ink: 'cyan' | 'magenta';
}

interface Props {
    labels: string[];
    series: Series[];
    height?: number;
}

const W = 720;
const PAD = { top: 14, right: 12, bottom: 30, left: 44 };

const dayFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' });
const label = (iso: string) => dayFmt.format(new Date(`${iso}T00:00:00`));

function niceMax(value: number): number {
    if (value <= 4) return 4;
    const exp = Math.pow(10, Math.floor(Math.log10(value)));
    const frac = value / exp;
    return (frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10) * exp;
}

/** Kurva halus (Catmull-Rom → Bézier) melalui titik-titik. */
function smooth(points: [number, number][]): string {
    if (points.length < 2) return '';
    let d = `M${points[0][0]},${points[0][1]}`;
    for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[i - 1] ?? points[i];
        const p1 = points[i];
        const p2 = points[i + 1];
        const p3 = points[i + 2] ?? p2;
        const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
        const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
        d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1]}`;
    }
    return d;
}

/** Grafik area dua deret yang saling menimpa seperti dua pelat tinta (multiply). */
export function AreaChart({ labels, series, height = 260 }: Props) {
    const [hover, setHover] = useState<number | null>(null);
    const H = height;
    const innerW = W - PAD.left - PAD.right;
    const innerH = H - PAD.top - PAD.bottom;
    const max = niceMax(Math.max(1, ...series.flatMap((s) => s.values)));
    const n = labels.length;

    const x = (i: number) => PAD.left + (n <= 1 ? 0 : (i / (n - 1)) * innerW);
    const y = (v: number) => PAD.top + innerH - (v / max) * innerH;
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f));
    const xLabels = [0, Math.floor((n - 1) / 4), Math.floor((n - 1) / 2), Math.floor(((n - 1) * 3) / 4), n - 1];

    const onMove = (event: PointerEvent<SVGSVGElement>) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const px = ((event.clientX - rect.left) / rect.width) * W;
        const index = Math.round(((px - PAD.left) / innerW) * (n - 1));
        setHover(Math.min(n - 1, Math.max(0, index)));
    };

    const total = (s: Series) => s.values.reduce((a, b) => a + b, 0);

    return (
        <div className="relative">
            <svg
                viewBox={`0 0 ${W} ${H}`}
                className="block h-auto w-full touch-none overflow-visible"
                role="img"
                aria-label={`Grafik pembaca per hari. ${series.map((s) => `${s.name}: ${formatNumber(total(s))}`).join('; ')}`}
                onPointerMove={onMove}
                onPointerLeave={() => setHover(null)}
            >
                {ticks.map((tick) => (
                    <g key={tick}>
                        <line x1={PAD.left} x2={W - PAD.right} y1={y(tick)} y2={y(tick)} stroke="var(--line)" strokeDasharray={tick === 0 ? undefined : '3 5'} />
                        <text x={PAD.left - 10} y={y(tick) + 4} textAnchor="end" fontSize="11" fill="var(--ink-3)" className="tabular-nums">
                            {formatNumber(tick)}
                        </text>
                    </g>
                ))}
                {xLabels.map((i, k) => (
                    <text key={`${i}-${k}`} x={x(i)} y={H - 8} textAnchor={k === 0 ? 'start' : k === xLabels.length - 1 ? 'end' : 'middle'} fontSize="11" fill="var(--ink-3)">
                        {label(labels[i])}
                    </text>
                ))}

                {series.map((s, index) => {
                    const pts = s.values.map((v, i) => [x(i), y(v)] as [number, number]);
                    const line = smooth(pts);
                    const color = `var(--ink-${s.ink})`;
                    return (
                        <g key={s.name} className="ink-layer">
                            <motion.path
                                d={`${line} L${x(n - 1)},${y(0)} L${x(0)},${y(0)} Z`}
                                fill={color}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 0.38 }}
                                transition={{ duration: 0.8, delay: 0.5 + index * 0.15 }}
                            />
                            <motion.path
                                d={line}
                                fill="none"
                                stroke={color}
                                strokeWidth={2.5}
                                strokeLinecap="round"
                                initial={{ pathLength: 0 }}
                                animate={{ pathLength: 1 }}
                                transition={{ duration: 1.3, delay: index * 0.15, ease: [0.16, 1, 0.3, 1] }}
                            />
                        </g>
                    );
                })}

                {hover !== null && (
                    <g aria-hidden>
                        <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={y(0)} stroke="var(--ink)" strokeWidth={1} />
                        {series.map((s) => (
                            <circle key={s.name} cx={x(hover)} cy={y(s.values[hover])} r={4.5} fill="var(--panel)" stroke={`var(--ink-${s.ink})`} strokeWidth={2.5} />
                        ))}
                    </g>
                )}
            </svg>

            {hover !== null && (
                <div
                    className="panel pointer-events-none absolute top-2 z-10 min-w-36 -translate-x-1/2 px-3 py-2 text-xs shadow-[3px_3px_0_0_var(--line-strong)]"
                    style={{ left: `${Math.min(88, Math.max(12, (x(hover) / W) * 100))}%` }}
                >
                    <p className="mb-1 font-bold">{label(labels[hover])}</p>
                    {series.map((s) => (
                        <p key={s.name} className="flex items-center justify-between gap-4 tabular-nums">
                            <span className="inline-flex items-center gap-1.5 text-ink-2">
                                <span className="size-2 rounded-full" style={{ backgroundColor: `var(--ink-${s.ink})` }} />
                                {s.name}
                            </span>
                            <strong>{formatNumber(s.values[hover])}</strong>
                        </p>
                    ))}
                </div>
            )}
        </div>
    );
}
