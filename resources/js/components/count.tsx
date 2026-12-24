import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { useEffect } from 'react';
import { formatNumber } from '@/lib/utils';

/** Angka yang menghitung naik dari nol saat tampil (momen pembuka dasbor). */
export function Count({ value, className }: { value: number; className?: string }) {
    const motionValue = useMotionValue(0);
    const text = useTransform(motionValue, (v) => formatNumber(Math.round(v)));

    useEffect(() => {
        const controls = animate(motionValue, value, { duration: 1.1, ease: [0.16, 1, 0.3, 1] });
        return () => controls.stop();
    }, [value, motionValue]);

    return <motion.span className={className}>{text}</motion.span>;
}
