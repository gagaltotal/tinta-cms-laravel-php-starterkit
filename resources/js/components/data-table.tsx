import { ArrowDown, ArrowUp } from 'lucide-react';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface Column<T> {
    key: string;
    header: ReactNode;
    cell: (row: T) => ReactNode;
    /** Nama kolom untuk pengurutan di server; kosong = tidak bisa diurutkan. */
    sort?: string;
    align?: 'right';
    className?: string;
}

interface Props<T> {
    columns: Column<T>[];
    rows: T[];
    rowKey: (row: T) => string | number;
    sort?: string | null;
    dir?: string | null;
    onSort?: (key: string) => void;
    empty?: ReactNode;
    caption?: string;
}

export function DataTable<T>({ columns, rows, rowKey, sort, dir, onSort, empty, caption }: Props<T>) {
    if (rows.length === 0 && empty) return <>{empty}</>;

    const actions = columns.filter((column) => column.key === 'actions');
    const dataColumns = columns.filter((column) => column.key !== 'actions');

    return (
        <div className="panel overflow-hidden">
            <div className="scrollbar-thin hidden overflow-x-auto md:block">
                <table className="w-full min-w-170 border-collapse">
                    {caption && <caption className="sr-only">{caption}</caption>}
                    <thead>
                        <tr className="border-b border-line bg-sunken/60">
                            {columns.map((column) => {
                                const active = column.sort && sort === column.sort;
                                return (
                                    <th key={column.key} scope="col" aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : undefined} className={cn('th', column.align === 'right' && 'text-right', column.className)}>
                                        {column.sort && onSort ? (
                                            <button type="button" onClick={() => onSort(column.sort!)} className={cn('inline-flex items-center gap-1 rounded transition-colors hover:text-ink', active && 'text-ink')}>
                                                {column.header}
                                                {active && (dir === 'asc' ? <ArrowUp className="size-3" aria-hidden /> : <ArrowDown className="size-3" aria-hidden />)}
                                            </button>
                                        ) : (
                                            column.header
                                        )}
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row, index) => (
                            <motion.tr
                                key={rowKey(row)}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 0.25, delay: Math.min(index, 8) * 0.02 }}
                                className="border-b border-line transition-colors last:border-0 hover:bg-sunken/50"
                            >
                                {columns.map((column) => (
                                    <td key={column.key} className={cn('td', column.align === 'right' && 'text-right', column.className)}>
                                        {column.cell(row)}
                                    </td>
                                ))}
                            </motion.tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <ul className="divide-y divide-line md:hidden">
                {rows.map((row) => (
                    <li key={rowKey(row)} className="space-y-3 p-4">
                        <dl className="space-y-2.5">
                            {dataColumns.map((column) => {
                                const label = typeof column.header === 'string' ? column.header : null;
                                return (
                                    <div key={column.key} className={cn('grid items-start gap-3', label ? 'grid-cols-[5.5rem_minmax(0,1fr)]' : 'grid-cols-1')}>
                                        {label && <dt className="pt-0.5 text-xs font-semibold text-ink-3">{label}</dt>}
                                        <dd className="min-w-0 wrap-break-word text-sm">{column.cell(row)}</dd>
                                    </div>
                                );
                            })}
                        </dl>
                        {actions.length > 0 && (
                            <div className="flex justify-end gap-1 border-t border-line pt-3">
                                {actions.map((column) => (
                                    <div key={column.key}>{column.cell(row)}</div>
                                ))}
                            </div>
                        )}
                    </li>
                ))}
            </ul>
        </div>
    );
}
