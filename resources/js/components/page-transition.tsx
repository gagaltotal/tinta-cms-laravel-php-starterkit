import { usePage } from '@inertiajs/react';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { pathOf } from '@/lib/utils';

/** Transisi halus saat berpindah halaman. Dikunci pada path (tanpa query) agar mengetik di kolom cari tidak memuat ulang komponen. */
export function PageTransition({ children }: { children: ReactNode }) {
    const { url } = usePage();

    return (
        <motion.div key={pathOf(url)} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}>
            {children}
        </motion.div>
    );
}
