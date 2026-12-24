import { router } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';

type Value = string | number | null | undefined;

/**
 * Filter daftar yang digerakkan server: setiap perubahan memicu kunjungan Inertia
 * (dengan jeda untuk ketikan) tanpa memuat ulang komponen atau menggulung ke atas.
 */
export function useListFilters<T extends Record<string, Value>>(path: string, initial: T, debounce = 300) {
    const latest = useRef(initial);
    const timer = useRef<number | undefined>(undefined);
    const [values, setValues] = useState<T>(initial);

    useEffect(() => () => window.clearTimeout(timer.current), []);

    const visit = useCallback(
        (next: T) => {
            const query = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== null && v !== undefined && v !== ''));
            router.get(path, query, { preserveState: true, preserveScroll: true, replace: true });
        },
        [path],
    );

    const set = useCallback(
        (key: keyof T, value: Value, immediate = false) => {
            const next = { ...latest.current, [key]: value } as T;
            latest.current = next;
            setValues(next);
            window.clearTimeout(timer.current);

            if (immediate) visit(next);
            else timer.current = window.setTimeout(() => visit(next), debounce);
        },
        [visit, debounce],
    );

    /** Urutkan berdasarkan kolom; klik berulang membalik arah. */
    const sortBy = useCallback(
        (key: string) => {
            const dir = latest.current.sort === key && latest.current.dir === 'asc' ? 'desc' : 'asc';
            const next = { ...latest.current, sort: key, dir } as T;
            latest.current = next;
            setValues(next);
            visit(next);
        },
        [visit],
    );

    return { values, set, sortBy };
}
