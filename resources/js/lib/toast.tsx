import { router, usePage } from '@inertiajs/react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { FlashToast } from '@/types';

interface ToastItem extends FlashToast {
    id: number;
}

interface ToastContextValue {
    toast: (message: string, type?: FlashToast['type']) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const icons = {
    success: <CheckCircle2 className="size-5 text-success" aria-hidden />,
    error: <XCircle className="size-5 text-danger" aria-hidden />,
    warning: <AlertTriangle className="size-5 text-warning" aria-hidden />,
    info: <Info className="size-5 text-info" aria-hidden />,
};

export function ToastProvider({ children }: { children: ReactNode }) {
    const [items, setItems] = useState<ToastItem[]>([]);
    const counter = useRef(0);
    const recent = useRef(new Map<string, number>());

    const dismiss = useCallback((id: number) => setItems((list) => list.filter((t) => t.id !== id)), []);

    const toast = useCallback(
        (message: string, type: FlashToast['type'] = 'success') => {
            // Cegah toast ganda (mis. event flash dan props halaman menyala bersamaan).
            const key = `${type}:${message}`;
            const now = Date.now();
            if (now - (recent.current.get(key) ?? 0) < 800) return;
            recent.current.set(key, now);

            const id = ++counter.current;
            setItems((list) => [...list.slice(-3), { id, type, message }]);
            window.setTimeout(() => dismiss(id), type === 'error' ? 7000 : 4500);
        },
        [dismiss],
    );

    const value = useMemo(() => ({ toast }), [toast]);

    return (
        <ToastContext.Provider value={value}>
            {children}
            <div className="pointer-events-none fixed inset-x-0 bottom-0 z-90 flex flex-col items-center gap-2 p-4 sm:items-end sm:p-6" aria-live="polite">
                <AnimatePresence initial={false}>
                    {items.map((item) => (
                        <motion.div
                            key={item.id}
                            layout
                            initial={{ opacity: 0, y: 24, scale: 0.96 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            role={item.type === 'error' ? 'alert' : 'status'}
                            className="panel pointer-events-auto flex w-full max-w-sm items-start gap-3 px-4 py-3 shadow-[4px_4px_0_0_var(--line-strong)]"
                        >
                            <span className="mt-0.5 shrink-0">{icons[item.type]}</span>
                            <p className="flex-1 text-sm font-medium leading-snug">{item.message}</p>
                            <button type="button" onClick={() => dismiss(item.id)} className="-mr-1 rounded p-1 text-ink-3 hover:text-ink" aria-label="Tutup pemberitahuan">
                                <X className="size-4" aria-hidden />
                            </button>
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>
        </ToastContext.Provider>
    );
}

export function useToast(): ToastContextValue {
    const context = useContext(ToastContext);
    if (!context) throw new Error('useToast harus dipakai di dalam ToastProvider');
    return context;
}

/** Tampilkan data flash dari server (Inertia::flash('toast', ...)). Dipasang sekali di setiap layout. */
export function FlashToasts() {
    const { toast } = useToast();
    const page = usePage();

    useEffect(() => router.on('flash', (event) => {
        const flashed = event.detail.flash?.toast;
        if (flashed) toast(flashed.message, flashed.type);
    }), [toast]);

    useEffect(() => {
        const flashed = page.flash?.toast;
        if (flashed) toast(flashed.message, flashed.type);
    }, [page.flash, toast]);

    return null;
}
