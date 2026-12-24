import { cn } from '@/lib/utils';

/** Tanda merek: dua pelat tinta (cyan + magenta) yang bertumpuk, plus nama situs. */
export function LogoMark({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 30 22" className={cn('h-[1.1em] w-auto shrink-0', className)} aria-hidden>
            <circle className="ink-layer" cx="10.5" cy="11" r="9" fill="var(--ink-cyan)" />
            <circle className="ink-layer" cx="19.5" cy="11" r="9" fill="var(--ink-magenta)" />
        </svg>
    );
}

export function Logo({ name = 'Tinta', className, mark = true }: { name?: string; className?: string; mark?: boolean }) {
    return (
        <span className={cn('inline-flex items-center gap-2 text-xl font-extrabold lowercase tracking-[-0.045em]', className)}>
            {mark && <LogoMark />}
            <span>{name}</span>
        </span>
    );
}
