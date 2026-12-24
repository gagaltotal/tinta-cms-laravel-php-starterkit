import { Head, Link, router, usePage } from '@inertiajs/react';
import { Pencil, Search, ShieldCheck, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { DataTable, type Column } from '@/components/data-table';
import { Avatar, Badge, btn, ConfirmDialog, EmptyState, PageHeader, Pagination, Select } from '@/components/ui';
import { useListFilters } from '@/hooks/use-list-filters';
import { timeAgo } from '@/lib/utils';
import type { Paginated } from '@/types';

interface Row {
    id: number;
    name: string;
    email: string;
    initials: string;
    is_active: boolean;
    two_factor: boolean;
    roles: { name: string; label: string }[];
    last_login_at: string | null;
    is_self: boolean;
    can: { update: boolean; delete: boolean };
}

interface Props {
    users: Paginated<Row>;
    filters: { q: string; role: number | null; per_page: number };
    roles: { id: number; label: string }[];
}

export default function UsersIndex({ users, filters, roles }: Props) {
    const { auth } = usePage().props;
    const canCreate = auth.user?.permissions.includes('users.create');
    const { values, set } = useListFilters('/admin/users', { q: filters.q, role: filters.role ?? '', per_page: filters.per_page });
    const [target, setTarget] = useState<Row | null>(null);
    const [deleting, setDeleting] = useState(false);

    const columns: Column<Row>[] = [
        {
            key: 'user',
            header: 'Pengguna',
            cell: (user) => (
                <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={user.name} initials={user.initials} />
                    <div className="min-w-0">
                        <p className="flex items-center gap-2 truncate font-semibold">
                            {user.name}
                            {user.is_self && <Badge>Anda</Badge>}
                        </p>
                        <p className="truncate text-xs text-ink-3">{user.email}</p>
                    </div>
                </div>
            ),
        },
        {
            key: 'roles',
            header: 'Peran',
            cell: (user) => (
                <div className="flex flex-wrap gap-1">
                    {user.roles.length ? user.roles.map((role) => <Badge key={role.name} variant={role.name === 'super-admin' ? 'info' : 'neutral'}>{role.label}</Badge>) : <span className="text-ink-3">Tanpa peran</span>}
                </div>
            ),
        },
        { key: 'status', header: 'Status', cell: (user) => <Badge variant={user.is_active ? 'success' : 'danger'}>{user.is_active ? 'Aktif' : 'Nonaktif'}</Badge> },
        {
            key: '2fa',
            header: '2FA',
            cell: (user) => (user.two_factor ? <ShieldCheck className="size-[1.1rem] text-success" aria-label="2FA aktif" /> : <span className="text-ink-3" aria-label="2FA nonaktif">—</span>),
        },
        { key: 'login', header: 'Login terakhir', cell: (user) => <span className="whitespace-nowrap text-ink-2">{user.last_login_at ? timeAgo(user.last_login_at) : 'Belum pernah'}</span> },
        {
            key: 'actions',
            header: <span className="sr-only">Aksi</span>,
            align: 'right',
            cell: (user) => (
                <div className="flex justify-end gap-0.5">
                    {user.can.update && (
                        <Link href={`/admin/users/${user.id}/edit`} className="btn btn-ghost btn-sm btn-icon" aria-label={`Ubah ${user.name}`} title="Ubah">
                            <Pencil className="size-4" aria-hidden />
                        </Link>
                    )}
                    {user.can.delete && (
                        <button type="button" onClick={() => setTarget(user)} className="btn btn-ghost btn-sm btn-icon text-danger" aria-label={`Hapus ${user.name}`} title="Hapus">
                            <Trash2 className="size-4" aria-hidden />
                        </button>
                    )}
                </div>
            ),
        },
    ];

    return (
        <>
            <Head title="Pengguna" />
            <PageHeader title="Pengguna" description="Kelola siapa yang bisa masuk ke dasbor dan apa yang boleh mereka lakukan." actions={canCreate && <Link href="/admin/users/create" className={btn('primary')}>Tambah pengguna</Link>} />

            <div className="mb-5 flex flex-wrap gap-3">
                <div className="relative min-w-56 flex-1 sm:max-w-sm">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" aria-hidden />
                    <input value={values.q} onChange={(e) => set('q', e.target.value)} placeholder="Cari nama atau email…" aria-label="Cari pengguna" maxLength={100} className="input pl-10" />
                </div>
                <Select value={String(values.role)} onChange={(e) => set('role', e.target.value, true)} aria-label="Filter peran" className="w-auto min-w-44">
                    <option value="">Semua peran</option>
                    {roles.map((role) => (
                        <option key={role.id} value={role.id}>
                            {role.label}
                        </option>
                    ))}
                </Select>
            </div>

            <DataTable caption="Daftar pengguna" columns={columns} rows={users.data} rowKey={(user) => user.id} empty={<EmptyState icon={<Users className="size-5" />} title="Tidak ada pengguna yang cocok" description="Ubah kata kunci atau filter peran." />} />
            <Pagination
                meta={users.meta}
                className="mt-6"
                perPage={values.per_page}
                onPerPageChange={(value) => set('per_page', value, true)}
            />

            <ConfirmDialog
                open={target !== null}
                onClose={() => setTarget(null)}
                title="Hapus pengguna?"
                description={target && `Akun ${target.email} akan dihapus. Tulisan yang pernah dibuatnya tetap ada, tetapi tanpa nama penulis.`}
                processing={deleting}
                onConfirm={() => target && router.delete(`/admin/users/${target.id}`, { preserveScroll: true, onStart: () => setDeleting(true), onFinish: () => (setDeleting(false), setTarget(null)) })}
            />
        </>
    );
}
