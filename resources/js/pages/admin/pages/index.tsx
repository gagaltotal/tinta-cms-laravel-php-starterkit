import { Head, Link, router, usePage } from '@inertiajs/react';
import { Eye, FileText, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { DataTable, type Column } from '@/components/data-table';
import { StatusBadge } from '@/components/status-badge';
import { Badge, btn, ConfirmDialog, EmptyState, PageHeader, Pagination } from '@/components/ui';
import { useListFilters } from '@/hooks/use-list-filters';
import { formatShortDate } from '@/lib/utils';
import type { Paginated } from '@/types';

interface Row {
    id: number;
    title: string;
    slug: string;
    status: string;
    status_label: string;
    show_in_nav: boolean;
    updated_at: string | null;
    view_url: string | null;
    can: { update: boolean; delete: boolean };
}

interface Props {
    pages: Paginated<Row>;
    filters: { per_page: number };
}

export default function PagesIndex({ pages, filters }: Props) {
    const { auth } = usePage().props;
    const canCreate = auth.user?.permissions.includes('pages.create');
    const { values, set } = useListFilters('/admin/pages', { per_page: filters.per_page });
    const [target, setTarget] = useState<Row | null>(null);
    const [deleting, setDeleting] = useState(false);

    const columns: Column<Row>[] = [
        {
            key: 'title',
            header: 'Judul',
            cell: (page) => (
                <div className="min-w-0">
                    {page.can.update ? (
                        <Link href={`/admin/pages/${page.id}/edit`} className="font-semibold hover:underline">
                            {page.title}
                        </Link>
                    ) : (
                        <span className="font-semibold">{page.title}</span>
                    )}
                    <p className="text-xs text-ink-3">/{page.slug}</p>
                </div>
            ),
        },
        { key: 'status', header: 'Status', cell: (page) => <StatusBadge status={page.status} label={page.status_label} /> },
        { key: 'nav', header: 'Menu situs', cell: (page) => (page.show_in_nav ? <Badge variant="info">Ditampilkan</Badge> : <span className="text-ink-3">—</span>) },
        { key: 'updated', header: 'Diubah', cell: (page) => <span className="whitespace-nowrap text-ink-2">{formatShortDate(page.updated_at)}</span> },
        {
            key: 'actions',
            header: <span className="sr-only">Aksi</span>,
            align: 'right',
            cell: (page) => (
                <div className="flex justify-end gap-0.5">
                    {page.view_url && (
                        <a href={page.view_url} target="_blank" rel="noopener" className="btn btn-ghost btn-sm btn-icon" aria-label={`Lihat ${page.title}`} title="Lihat di situs">
                            <Eye className="size-4" aria-hidden />
                        </a>
                    )}
                    {page.can.update && (
                        <Link href={`/admin/pages/${page.id}/edit`} className="btn btn-ghost btn-sm btn-icon" aria-label={`Ubah ${page.title}`} title="Ubah">
                            <Pencil className="size-4" aria-hidden />
                        </Link>
                    )}
                    {page.can.delete && (
                        <button type="button" onClick={() => setTarget(page)} className="btn btn-ghost btn-sm btn-icon text-danger" aria-label={`Hapus ${page.title}`} title="Hapus">
                            <Trash2 className="size-4" aria-hidden />
                        </button>
                    )}
                </div>
            ),
        },
    ];

    return (
        <>
            <Head title="Halaman" />
            <PageHeader
                title="Halaman"
                description="Halaman statis seperti Tentang atau Privasi. Yang ditandai “menu situs” muncul di header dan footer."
                actions={canCreate && <Link href="/admin/pages/create" className={btn('primary')}>Halaman baru</Link>}
            />
            <DataTable
                caption="Daftar halaman"
                columns={columns}
                rows={pages.data}
                rowKey={(page) => page.id}
                empty={<EmptyState icon={<FileText className="size-5" />} title="Belum ada halaman" description="Buat halaman statis pertama, misalnya “Tentang”." action={canCreate ? <Link href="/admin/pages/create" className={btn('primary')}>Buat halaman</Link> : undefined} />}
            />
            <Pagination
                meta={pages.meta}
                className="mt-6"
                perPage={values.per_page}
                onPerPageChange={(value) => set('per_page', value, true)}
            />
            <ConfirmDialog
                open={target !== null}
                onClose={() => setTarget(null)}
                title="Hapus halaman?"
                description={target && `“${target.title}” akan dihapus permanen dan tautannya tidak lagi bisa dibuka.`}
                processing={deleting}
                onConfirm={() => target && router.delete(`/admin/pages/${target.id}`, { preserveScroll: true, onStart: () => setDeleting(true), onFinish: () => (setDeleting(false), setTarget(null)) })}
            />
        </>
    );
}
