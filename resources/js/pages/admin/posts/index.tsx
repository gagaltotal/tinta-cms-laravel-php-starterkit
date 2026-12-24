import { Head, Link, router, usePage } from '@inertiajs/react';
import { Eye, Newspaper, Pencil, Search, Star, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { DataTable, type Column } from '@/components/data-table';
import { StatusBadge } from '@/components/status-badge';
import { btn, ConfirmDialog, EmptyState, PageHeader, Pagination, Select } from '@/components/ui';
import { useListFilters } from '@/hooks/use-list-filters';
import { cn, formatNumber, formatShortDate } from '@/lib/utils';
import type { Paginated } from '@/types';

interface Row {
    id: number;
    title: string;
    slug: string;
    status: string;
    status_label: string;
    scheduled: boolean;
    featured: boolean;
    category: string | null;
    author: string | null;
    views: number;
    published_at: string | null;
    updated_at: string | null;
    view_url: string | null;
    can: { update: boolean; delete: boolean };
}

interface Props {
    posts: Paginated<Row>;
    filters: { q: string; status: string | null; category: number | null; sort: string; dir: string; per_page: number };
    counts: Record<string, number>;
    categories: { id: number; name: string }[];
}

const tabs = [
    { value: '', label: 'Semua', key: 'all' },
    { value: 'published', label: 'Terbit', key: 'published' },
    { value: 'draft', label: 'Draf', key: 'draft' },
    { value: 'archived', label: 'Arsip', key: 'archived' },
];

export default function PostsIndex({ posts, filters, counts, categories }: Props) {
    const { auth } = usePage().props;
    const canCreate = auth.user?.permissions.includes('posts.create');
    const { values, set, sortBy } = useListFilters('/admin/posts', { q: filters.q, status: filters.status ?? '', category: filters.category ?? '', sort: filters.sort, dir: filters.dir, per_page: filters.per_page });
    const [target, setTarget] = useState<Row | null>(null);
    const [deleting, setDeleting] = useState(false);

    const columns: Column<Row>[] = [
        {
            key: 'title',
            header: 'Judul',
            sort: 'title',
            className: 'max-w-[22rem]',
            cell: (post) => (
                <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                        {post.can.update ? (
                            <Link href={`/admin/posts/${post.id}/edit`} className="truncate font-semibold hover:underline">
                                {post.title}
                            </Link>
                        ) : (
                            <span className="truncate font-semibold">{post.title}</span>
                        )}
                        {post.featured && <Star className="size-3.5 shrink-0 fill-yellow-ink text-yellow-ink" aria-label="Tulisan unggulan" />}
                    </div>
                    <p className="truncate text-xs text-ink-3">/blog/{post.slug}</p>
                </div>
            ),
        },
        { key: 'status', header: 'Status', sort: 'status', cell: (post) => <StatusBadge status={post.status} label={post.status_label} scheduled={post.scheduled} /> },
        { key: 'category', header: 'Kategori', cell: (post) => <span className="text-ink-2">{post.category ?? '—'}</span> },
        { key: 'author', header: 'Penulis', cell: (post) => <span className="text-ink-2">{post.author ?? '—'}</span> },
        { key: 'views', header: 'Dibaca', sort: 'views_count', align: 'right', cell: (post) => <span className="tabular-nums text-ink-2">{formatNumber(post.views)}</span> },
        { key: 'updated', header: 'Diubah', sort: 'updated_at', cell: (post) => <span className="whitespace-nowrap text-ink-2">{formatShortDate(post.updated_at)}</span> },
        {
            key: 'actions',
            header: <span className="sr-only">Aksi</span>,
            align: 'right',
            cell: (post) => (
                <div className="flex justify-end gap-0.5">
                    {post.view_url && (
                        <a href={post.view_url} target="_blank" rel="noopener" className="btn btn-ghost btn-sm btn-icon" aria-label={`Lihat ${post.title}`} title="Lihat di situs">
                            <Eye className="size-4" aria-hidden />
                        </a>
                    )}
                    {post.can.update && (
                        <Link href={`/admin/posts/${post.id}/edit`} className="btn btn-ghost btn-sm btn-icon" aria-label={`Ubah ${post.title}`} title="Ubah">
                            <Pencil className="size-4" aria-hidden />
                        </Link>
                    )}
                    {post.can.delete && (
                        <button type="button" onClick={() => setTarget(post)} className="btn btn-ghost btn-sm btn-icon text-danger" aria-label={`Hapus ${post.title}`} title="Hapus">
                            <Trash2 className="size-4" aria-hidden />
                        </button>
                    )}
                </div>
            ),
        },
    ];

    const filtered = Boolean(values.q || values.status || values.category);

    return (
        <>
            <Head title="Tulisan" />
            <PageHeader
                title="Tulisan"
                description="Tulis, jadwalkan, dan kelola seluruh artikel."
                actions={
                    canCreate && (
                        <Link href="/admin/posts/create" className={btn('primary')}>
                            Tulis baru
                        </Link>
                    )
                }
            />

            <div className="mb-5 flex flex-wrap items-center gap-x-1 gap-y-3 border-b border-line">
                {tabs.map((tab) => {
                    const active = (values.status || '') === tab.value;
                    return (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => set('status', tab.value, true)}
                            aria-pressed={active}
                            className={cn('-mb-px border-b-2 px-3.5 pb-3 pt-1 text-sm font-semibold transition-colors', active ? 'border-accent text-ink' : 'border-transparent text-ink-3 hover:text-ink')}
                        >
                            {tab.label} <span className="ml-1 text-xs tabular-nums text-ink-3">{counts[tab.key] ?? 0}</span>
                        </button>
                    );
                })}
            </div>

            <div className="mb-5 flex flex-wrap gap-3">
                <div className="relative min-w-56 flex-1 sm:max-w-sm">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" aria-hidden />
                    <input value={values.q} onChange={(e) => set('q', e.target.value)} placeholder="Cari judul atau isi…" aria-label="Cari tulisan" maxLength={100} className="input pl-10" />
                </div>
                <Select value={String(values.category)} onChange={(e) => set('category', e.target.value, true)} aria-label="Filter kategori" className="w-auto min-w-44">
                    <option value="">Semua kategori</option>
                    {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                            {c.name}
                        </option>
                    ))}
                </Select>
            </div>

            <DataTable
                caption="Daftar tulisan"
                columns={columns}
                rows={posts.data}
                rowKey={(post) => post.id}
                sort={values.sort}
                dir={values.dir}
                onSort={sortBy}
                empty={
                    <EmptyState
                        icon={<Newspaper className="size-5" />}
                        title={filtered ? 'Tidak ada tulisan yang cocok' : 'Belum ada tulisan'}
                        description={filtered ? 'Ubah atau hapus filter untuk melihat tulisan lain.' : 'Mulai dengan menulis artikel pertama Anda.'}
                        action={!filtered && canCreate ? <Link href="/admin/posts/create" className={btn('primary')}>Tulis artikel pertama</Link> : undefined}
                    />
                }
            />
            <Pagination
                meta={posts.meta}
                className="mt-6"
                perPage={values.per_page}
                onPerPageChange={(value) => set('per_page', value, true)}
            />

            <ConfirmDialog
                open={target !== null}
                onClose={() => setTarget(null)}
                title="Hapus tulisan?"
                description={target && `“${target.title}” akan dihapus permanen beserta data pembacanya. Tindakan ini tidak bisa dibatalkan.`}
                processing={deleting}
                onConfirm={() => target && router.delete(`/admin/posts/${target.id}`, { preserveScroll: true, onStart: () => setDeleting(true), onFinish: () => (setDeleting(false), setTarget(null)) })}
            />
        </>
    );
}
