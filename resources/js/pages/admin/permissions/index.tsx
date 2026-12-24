import { Head, router, useForm } from '@inertiajs/react';
import { Lock, Pencil, Plus, Search, ShieldCheck, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { DataTable, type Column } from '@/components/data-table';
import { RolePermissionTabs } from '@/components/role-permission-tabs';
import { Badge, Button, ConfirmDialog, EmptyState, Field, Input, Modal, PageHeader, Pagination } from '@/components/ui';
import { useListFilters } from '@/hooks/use-list-filters';
import type { Paginated } from '@/types';

interface Row {
    id: number;
    name: string;
    label: string;
    group: string;
    is_system: boolean;
    roles_count: number;
    can: { update: boolean; delete: boolean };
}

interface Props {
    items: Paginated<Row>;
    filters: { q: string; per_page: number };
    groups: string[];
}

export default function PermissionsIndex({ items, filters, groups }: Props) {
    const { values, set } = useListFilters('/admin/permissions', { q: filters.q, per_page: filters.per_page });
    const [editing, setEditing] = useState<Row | 'new' | null>(null);
    const [target, setTarget] = useState<Row | null>(null);
    const [deleting, setDeleting] = useState(false);
    const form = useForm({ name: '', label: '', group: '' });

    const open = (item: Row | 'new') => {
        form.clearErrors();
        form.transform((data) => data);
        form.setData(item === 'new' ? { name: '', label: '', group: groups[0] ?? '' } : { name: item.name, label: item.label, group: item.group });
        setEditing(item);
    };

    const close = () => setEditing(null);

    const submit = () => {
        const options = { preserveScroll: true, onSuccess: close };

        if (editing === 'new') {
            form.post('/admin/permissions', options);
            return;
        }

        if (editing) {
            form.transform((data) => ({ label: data.label, group: data.group }));
            form.put(`/admin/permissions/${editing.id}`, options);
        }
    };

    const columns: Column<Row>[] = [
        {
            key: 'permission',
            header: 'Izin',
            cell: (item) => (
                <div className="min-w-0">
                    <p className="flex items-center gap-2 font-semibold">
                        {item.label}
                        {item.is_system && (
                            <Badge>
                                <Lock className="size-3" aria-hidden /> Bawaan
                            </Badge>
                        )}
                    </p>
                    <p className="truncate font-mono text-xs text-ink-3">{item.name}</p>
                </div>
            ),
        },
        { key: 'group', header: 'Grup', cell: (item) => <span className="text-ink-2">{item.group}</span> },
        { key: 'roles', header: 'Peran', align: 'right', cell: (item) => <span className="tabular-nums text-ink-2">{item.roles_count}</span> },
        {
            key: 'actions',
            header: <span className="sr-only">Aksi</span>,
            align: 'right',
            cell: (item) => (
                <div className="flex justify-end gap-0.5">
                    {item.can.update && (
                        <button type="button" onClick={() => open(item)} className="btn btn-ghost btn-sm btn-icon" aria-label={`Ubah ${item.label}`} title="Ubah">
                            <Pencil className="size-4" aria-hidden />
                        </button>
                    )}
                    {item.can.delete && !item.is_system && (
                        <button type="button" onClick={() => setTarget(item)} className="btn btn-ghost btn-sm btn-icon text-danger" aria-label={`Hapus ${item.label}`} title="Hapus">
                            <Trash2 className="size-4" aria-hidden />
                        </button>
                    )}
                </div>
            ),
        },
    ];

    const actions = (item: Row) => (
        <div className="flex items-center gap-1">
            {item.can.update && (
                <Button size="sm" onClick={() => open(item)} aria-label={`Ubah ${item.label}`}>
                    <Pencil className="size-4" aria-hidden /> Ubah
                </Button>
            )}
            {item.can.delete && !item.is_system && (
                <Button size="sm" variant="ghost" className="text-danger" onClick={() => setTarget(item)} aria-label={`Hapus ${item.label}`}>
                    <Trash2 className="size-4" aria-hidden /> Hapus
                </Button>
            )}
        </div>
    );

    const empty = (
        <EmptyState
            icon={<ShieldCheck className="size-5" />}
            title={values.q ? 'Tidak ada yang cocok' : 'Belum ada izin kustom'}
            description={values.q ? 'Coba kata kunci lain.' : 'Izin bawaan sudah tersedia. Tambahkan izin khusus bila fitur baru membutuhkannya.'}
            action={!values.q ? <Button variant="primary" onClick={() => open('new')}>Tambah izin</Button> : undefined}
        />
    );

    return (
        <>
            <Head title="Peran dan izin" />
            <PageHeader
                title="Peran dan izin"
                description="Izin adalah kewenangan tunggal. Kelompokkan izin Anda, lalu gabungkan ke peran."
                actions={
                    <Button variant="primary" onClick={() => open('new')}>
                        <Plus className="size-4" aria-hidden /> Tambah izin
                    </Button>
                }
            />
            <RolePermissionTabs />

            <div className="relative mb-5 max-w-sm">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" aria-hidden />
                <input value={values.q} onChange={(e) => set('q', e.target.value)} placeholder="Cari izin…" aria-label="Cari izin" maxLength={100} className="input pl-10" />
            </div>

            <div className="hidden md:block">
                <DataTable caption="Daftar izin" columns={columns} rows={items.data} rowKey={(item) => item.id} empty={empty} />
            </div>

            <div className="space-y-3 md:hidden">
                {items.data.length === 0 ? (
                    empty
                ) : (
                    items.data.map((item) => (
                        <article key={item.id} className="panel p-4">
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                                        {item.label}
                                        {item.is_system && (
                                            <Badge>
                                                <Lock className="size-3" aria-hidden /> Bawaan
                                            </Badge>
                                        )}
                                    </p>
                                    <p className="truncate font-mono text-xs text-ink-3">{item.name}</p>
                                </div>
                                {actions(item)}
                            </div>
                            <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-3 text-xs">
                                <div>
                                    <dt className="text-ink-3">Grup</dt>
                                    <dd className="mt-0.5 font-semibold text-ink-2">{item.group}</dd>
                                </div>
                                <div>
                                    <dt className="text-ink-3">Dipakai peran</dt>
                                    <dd className="mt-0.5 tabular-nums font-semibold text-ink-2">{item.roles_count}</dd>
                                </div>
                            </dl>
                        </article>
                    ))
                )}
            </div>

            <Pagination
                meta={items.meta}
                className="mt-6"
                perPage={values.per_page}
                onPerPageChange={(value) => set('per_page', value, true)}
            />

            <Modal
                open={editing !== null}
                onClose={close}
                title={editing === 'new' ? 'Tambah izin' : 'Ubah izin'}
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
                    <Field label="Nama tampilan" htmlFor="p-label" error={form.errors.label}>
                        <Input id="p-label" value={form.data.label} onChange={(e) => form.setData('label', e.target.value)} maxLength={120} autoFocus invalid={!!form.errors.label} />
                    </Field>
                    <Field label="Kode izin" htmlFor="p-name" error={form.errors.name} hint={editing === 'new' ? 'Format grup.nama dengan huruf kecil, angka, garis bawah, atau tanda hubung. Contoh: laporan.view' : 'Kode izin tidak dapat diubah setelah dibuat.'}>
                        <Input id="p-name" value={form.data.name} onChange={(e) => form.setData('name', e.target.value.toLowerCase())} maxLength={80} disabled={editing !== 'new'} invalid={!!form.errors.name} className="font-mono" />
                    </Field>
                    <Field label="Grup" htmlFor="p-group" error={form.errors.group} hint="Grup dipakai untuk mengelompokkan izin di form peran.">
                        <Input id="p-group" list="permission-groups" value={form.data.group} onChange={(e) => form.setData('group', e.target.value)} maxLength={60} invalid={!!form.errors.group} />
                        <datalist id="permission-groups">
                            {groups.map((group) => (
                                <option key={group} value={group} />
                            ))}
                        </datalist>
                    </Field>
                </form>
            </Modal>

            <ConfirmDialog
                open={target !== null}
                onClose={() => setTarget(null)}
                title="Hapus izin?"
                description={target && `Izin “${target.label}” akan dihapus dan dilepas dari ${target.roles_count} peran. Pengguna yang mengandalkan izin ini kehilangan kewenangannya.`}
                processing={deleting}
                onConfirm={() => target && router.delete(`/admin/permissions/${target.id}`, { preserveScroll: true, onStart: () => setDeleting(true), onFinish: () => (setDeleting(false), setTarget(null)) })}
            />
        </>
    );
}
