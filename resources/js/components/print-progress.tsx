import { router } from '@inertiajs/react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';

type Phase = 'idle' | 'loading' | 'done';

/**
 * Penanda kemajuan navigasi: tiga pelat tinta (cyan, magenta, hitam) yang
 * merambat dengan kecepatan berbeda lalu "terdaftar" di ujung kanan.
 */
export function PrintProgress() {
    const [phase, setPhase] = useState<Phase>('idle');

    useEffect(() => {
        let delay: number | undefined;
        let reset: number | undefined;

        const offStart = router.on('start', () => {
            window.clearTimeout(reset);
            delay = window.setTimeout(() => setPhase('loading'), 120);
        });

        const offFinish = router.on('finish', () => {
            window.clearTimeout(delay);
            setPhase((current) => (current === 'loading' ? 'done' : 'idle'));
            reset = window.setTimeout(() => setPhase('idle'), 500);
        });

        return () => {
            offStart();
            offFinish();
            window.clearTimeout(delay);
            window.clearTimeout(reset);
        };
    }, []);

    const plates = [
        { color: 'var(--ink-cyan)', duration: 7 },
        { color: 'var(--ink-magenta)', duration: 4.5 },
        { color: 'var(--ink)', duration: 2.6 },
    ];

    return (
        <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-100 h-0.75">
            {plates.map((plate, index) => (
                <motion.div
                    key={index}
                    className="ink-layer absolute inset-y-0 left-0 w-full origin-left"
                    style={{ backgroundColor: plate.color }}
                    initial={{ scaleX: 0, opacity: 0 }}
                    animate={
                        phase === 'loading'
                            ? { scaleX: 0.88, opacity: 1, transition: { duration: plate.duration, ease: [0.1, 0.6, 0.2, 1] } }
                            : phase === 'done'
                              ? { scaleX: 1, opacity: 0, transition: { scaleX: { duration: 0.25 }, opacity: { duration: 0.3, delay: 0.2 } } }
                              : { scaleX: 0, opacity: 0, transition: { duration: 0 } }
                    }
                />
            ))}
        </div>
    );
}
