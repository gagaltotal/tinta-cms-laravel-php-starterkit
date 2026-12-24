import { useEffect, useState, type ElementType } from 'react';
import { cn } from '@/lib/utils';

interface Props {
    children: string;
    as?: ElementType;
    className?: string;
    /** false = pelat tetap sedikit bergeser (dipakai pada halaman galat). */
    settle?: boolean;
}

/**
 * Teks yang "didaftarkan" seperti pelat cetak: awalnya pelat cyan dan magenta
 * bergeser dari posisinya, lalu menyatu di bawah pelat hitam. Saat disentuh
 * kursor, pelat kembali bergeser sedikit. Semua gerak ada di CSS (.registered).
 */
export function RegisteredText({ children, as: Tag = 'span', className, settle = true }: Props) {
    const [state, setState] = useState<'pending' | 'done' | 'off'>('pending');

    useEffect(() => {
        const timer = window.setTimeout(() => setState(settle ? 'done' : 'off'), 140);
        return () => window.clearTimeout(timer);
    }, [settle]);

    return (
        <Tag className={cn('registered', className)} data-state={state}>
            <span aria-hidden className="plate plate-a">
                {children}
            </span>
            <span aria-hidden className="plate plate-b">
                {children}
            </span>
            <span className="plate-key">{children}</span>
        </Tag>
    );
}
