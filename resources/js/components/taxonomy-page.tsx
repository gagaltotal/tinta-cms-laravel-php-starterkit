import { Head, router, useForm } from '@inertiajs/react';
import { Folder, Pencil, Plus, Search, Tag as TagIcon, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { DataTable, type Column } from '@/components/data-table';
import { inkVar } from '@/components/post-list';
import { Button, ConfirmDialog, EmptyState, Field, Input, Modal, PageHeader, Pagination, Textarea } from '@/components/ui';
import { useListFilters } from '@/hooks/use-list-filters';
import { cn } from '@/lib/utils';
import type { InkName, Paginated } from '@/types';

export interface TaxonomyItem {
    id: number;
    name: string;
    slug: string;
    description?: string | null;
    ink?: InkName | null;
    color?: InkName;
    posts_count: number;
}

interface Props {
    kind: 'category' | 'tag';
    items: Paginated<TaxonomyItem>;
    filters: { q: string; per_page: number };
    inks?: InkName[];
}

const copy = {
    category: { base: '/admin/categories', title: 'Kategori', noun: 'kategori', desc: 'Kelompokkan tulisan. Warna kategori tampil sebagai penanda di seluruh situs.', Icon: Folder },
    tag: { base: '/admin/tags', title: 'Tag', noun: 'tag', desc: 'Label bebas untuk menautkan tulisan yang berkaitan.', Icon: TagIcon },
} as const;

export function TaxonomyPage({ kind, items, filters, inks = [] }: Props) {
    const c = copy[kind];
    const { values, set } = useListFilters(c.base, { q: filters.q, per_page: filters.per_page });
    const [editing, setEditing] = useState<TaxonomyItem | 'new' | null>(null);
    const [target, setTarget] = useState<TaxonomyItem | null>(null);
    const [deleting, setDeleting] = useState(false);
    const form = useForm({ name: '', slug: '', description: '', ink: '' });

    const open = (item: TaxonomyItem | 'new') => {
        form.clearErrors();
        form.setData(item === 'new' ? { name: '', slug: '', description: '', ink: '' } : { name: item.name, slug: item.slug, description: item.description ?? '', ink: item.ink ?? '' });
        setEditing(item);
    };

    const close = () => setEditing(null);

    const submit = () => {
        const options = { preserveScroll: true, onSuccess: close };
        if (editing === 'new') form.post(c.base, options);
        else if (editing) form.put(`${c.base}/${editing.id}`, options);
    };

    const columns: Column<TaxonomyItem>[] = [
        {
            key: 'name',
            header: 'Nama',
            cell: (item) => (
                <div className="flex min-w-0 items-center gap-3">
                    {kind === 'category' && item.color && <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ backgroundColor: inkVar(item.color) }} />}
                    <div className="min-w-0">
                        <p className="truncate font-semibold">{item.name}</p>
                        {item.description && <p className="truncate text-xs text-ink-3">{item.description}</p>}
                    </div>
                </div>
            ),
        },
        { key: 'slug', header: 'Slug', cell: (item) => <span className="text-ink-2">{item.slug}</span> },
        { key: 'count', header: 'Tulisan', align: 'right', cell: (item) => <span className="tabular-nums text-ink-2">{item.posts_count}</span> },
        {
            key: 'actions',
            header: <span className="sr-only">Aksi</span>,
            align: 'right',
            cell: (item) => (
                <div className="flex justify-end gap-0.5">
                    <button type="button" onClick={() => open(item)} className="btn btn-ghost btn-sm btn-icon" aria-label={`Ubah ${item.name}`} title="Ubah">
                        <Pencil className="size-4" aria-hidden />
                    </button>
                    <button type="button" onClick={() => setTarget(item)} className="btn btn-ghost btn-sm btn-icon text-danger" aria-label={`Hapus ${item.name}`} title="Hapus">
                        <Trash2 className="size-4" aria-hidden />
                    </button>
                </div>
            ),
        },
    ];

    return (
        <>
            <Head title={c.title} />
            <PageHeader
                title={c.title}
                description={c.desc}
                actions={
                    <Button variant="primary" onClick={() => open('new')}>
                        <Plus className="size-4" aria-hidden /> Tambah {c.noun}
                    </Button>
                }
            />

            <div className="relative mb-5 max-w-sm">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" aria-hidden />
                <input value={values.q} onChange={(e) => set('q', e.target.value)} placeholder={`Cari ${c.noun}…`} aria-label={`Cari ${c.noun}`} maxLength={100} className="input pl-10" />
            </div>

            <DataTable
                caption={`Daftar ${c.noun}`}
                columns={columns}
                rows={items.data}
                rowKey={(item) => item.id}
                empty={<EmptyState icon={<c.Icon className="size-5" />} title={values.q ? 'Tidak ada yang cocok' : `Belum ada ${c.noun}`} description={values.q ? 'Coba kata kunci lain.' : `Tambahkan ${c.noun} pertama Anda.`} action={!values.q ? <Button variant="primary" onClick={() => open('new')}>Tambah {c.noun}</Button> : undefined} />}
            />
            <Pagination
                meta={items.meta}
                className="mt-6"
                perPage={values.per_page}
                onPerPageChange={(value) => set('per_page', value, true)}
            />

            <Modal
                open={editing !== null}
                onClose={close}
                title={editing === 'new' ? `Tambah ${c.noun}` : `Ubah ${c.noun}`}
                footer={
                    <>
                        <Button onClick={close}>Batal</Button>
                        <Button variant="primary" onClick={submit} loading={form.processing}>
                            Simpan
                        </Button>
                    </>
                }
            >
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        submit();
                    }}
                    className="space-y-5"
                    noValidate
                >
                    <Field label="Nama" htmlFor="t-name" error={form.errors.name}>
                        <Input id="t-name" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} maxLength={80} autoFocus invalid={!!form.errors.name} />
                    </Field>
                    <Field label="Slug" htmlFor="t-slug" error={form.errors.slug} hint="Kosongkan untuk dibuat otomatis dari nama." optional>
                        <Input id="t-slug" value={form.data.slug} onChange={(e) => form.setData('slug', e.target.value.toLowerCase())} maxLength={100} invalid={!!form.errors.slug} />
                    </Field>
                    {kind === 'category' && (
                        <>
                            <Field label="Deskripsi" htmlFor="t-desc" error={form.errors.description} optional>
                                <Textarea id="t-desc" rows={2} value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} maxLength={300} />
                            </Field>
                            <Field label="Warna tinta" error={form.errors.ink} hint="Dipakai pada penanda kategori dan sampul otomatis.">
                                <div role="radiogroup" aria-label="Warna tinta" className="flex flex-wrap gap-2">
                                    {['', ...inks].map((ink) => {
                                        const active = form.data.ink === ink;
                                        return (
                                            <button
                                                key={ink || 'auto'}
                                                type="button"
                                                role="radio"
                                                aria-checked={active}
                                                onClick={() => form.setData('ink', ink)}
                                                title={ink || 'Otomatis'}
                                                className={cn('flex h-9 items-center justify-center rounded-full border-2 px-3 text-xs font-semibold transition', active ? 'border-ink' : 'border-transparent hover:border-line-strong', ink === '' ? 'bg-sunken' : 'w-9 px-0')}
                                                style={ink ? { backgroundColor: inkVar(ink as InkName) } : undefined}
                                            >
                                                {ink === '' ? 'Otomatis' : <span className="sr-only">{ink}</span>}
                                            </button>
                                        );
                                    })}
                                </div>
                            </Field>
                        </>
                    )}
                </form>
            </Modal>

            <ConfirmDialog
                open={target !== null}
                onClose={() => setTarget(null)}
                title={`Hapus ${c.noun}?`}
                description={target && (kind === 'category' ? `“${target.name}” akan dihapus. ${target.posts_count} tulisan di dalamnya menjadi tanpa kategori.` : `“${target.name}” akan dilepas dari ${target.posts_count} tulisan lalu dihapus.`)}
                processing={deleting}
                onConfirm={() => target && router.delete(`${c.base}/${target.id}`, { preserveScroll: true, onStart: () => setDeleting(true), onFinish: () => (setDeleting(false), setTarget(null)) })}
            />
        </>
    );
}
