import { Head } from '@inertiajs/react';
import { Activity, Search } from 'lucide-react';
import { DataTable, type Column } from '@/components/data-table';
import { Badge, EmptyState, PageHeader, Pagination, Select } from '@/components/ui';
import { useListFilters } from '@/hooks/use-list-filters';
import { formatDateTime } from '@/lib/utils';
import type { Paginated } from '@/types';

interface Row {
    id: number;
    event: string;
    description: string;
    user: string | null;
    ip: string | null;
    agent: string;
    created_at: string | null;
}

const groupLabels: Record<string, string> = {
    auth: 'Autentikasi',
    post: 'Tulisan',
    page: 'Halaman',
    category: 'Kategori',
    tag: 'Tag',
    media: 'Media',
    user: 'Pengguna',
    role: 'Peran',
    settings: 'Pengaturan',
};

export default function ActivityPage({ logs, filters, groups }: { logs: Paginated<Row>; filters: { q: string; event: string | null; per_page: number }; groups: string[] }) {
    const { values, set } = useListFilters('/admin/activity', { q: filters.q, event: filters.event ?? '', per_page: filters.per_page });

    const columns: Column<Row>[] = [
        { key: 'time', header: 'Waktu', cell: (log) => <span className="whitespace-nowrap tabular-nums text-ink-2">{formatDateTime(log.created_at)}</span> },
        { key: 'user', header: 'Pengguna', cell: (log) => <span className="font-semibold">{log.user ?? 'Sistem / tamu'}</span> },
        {
            key: 'desc',
            header: 'Aktivitas',
            className: 'max-w-md',
            cell: (log) => (
                <div className="flex min-w-0 items-center gap-2.5">
                    <Badge variant={log.event.startsWith('auth.failed') || log.event.startsWith('auth.lockout') ? 'danger' : 'neutral'}>{groupLabels[log.event.split('.')[0]] ?? log.event}</Badge>
                    <span className="min-w-0 truncate" title={log.description}>
                        {log.description}
                    </span>
                </div>
            ),
        },
        { key: 'ip', header: 'Alamat IP', cell: (log) => <span className="tabular-nums text-ink-3" title={log.agent}>{log.ip ?? '—'}</span> },
    ];

    return (
        <>
            <Head title="Log aktivitas" />
            <PageHeader title="Log aktivitas" description="Catatan masuk/keluar, percobaan gagal, dan perubahan penting. Berguna untuk audit keamanan." />

            <div className="mb-5 flex flex-wrap gap-3">
                <div className="relative min-w-56 flex-1 sm:max-w-sm">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" aria-hidden />
                    <input value={values.q} onChange={(e) => set('q', e.target.value)} placeholder="Cari aktivitas…" aria-label="Cari aktivitas" maxLength={100} className="input pl-10" />
                </div>
                <Select value={String(values.event)} onChange={(e) => set('event', e.target.value, true)} aria-label="Filter jenis" className="w-auto min-w-44">
                    <option value="">Semua jenis</option>
                    {groups.map((g) => (
                        <option key={g} value={g}>
                            {groupLabels[g] ?? g}
                        </option>
                    ))}
                </Select>
            </div>

            <DataTable caption="Log aktivitas" columns={columns} rows={logs.data} rowKey={(log) => log.id} empty={<EmptyState icon={<Activity className="size-5" />} title="Belum ada aktivitas" description="Catatan akan muncul begitu ada yang masuk atau mengubah konten." />} />
            <Pagination
                meta={logs.meta}
                className="mt-6"
                perPage={values.per_page}
                onPerPageChange={(value) => set('per_page', value, true)}
            />
        </>
    );
}
