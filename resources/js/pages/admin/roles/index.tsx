import { Head, Link, router } from '@inertiajs/react';
import { Lock, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { DataTable, type Column } from '@/components/data-table';
import { RolePermissionTabs } from '@/components/role-permission-tabs';
import { Badge, btn, ConfirmDialog, PageHeader, Pagination } from '@/components/ui';
import { useListFilters } from '@/hooks/use-list-filters';
import type { Paginated } from '@/types';

interface Row {
    id: number;
    name: string;
    label: string;
    description: string | null;
    is_system: boolean;
    is_super: boolean;
    users_count: number;
    permissions_count: number;
    can: { update: boolean; delete: boolean };
}

interface Props {
    roles: Paginated<Row>;
    filters: { per_page: number };
    total_permissions: number;
}

export default function RolesIndex({ roles, filters, total_permissions }: Props) {
    const { values, set } = useListFilters('/admin/roles', { per_page: filters.per_page });
    const [target, setTarget] = useState<Row | null>(null);
    const [deleting, setDeleting] = useState(false);

    const columns: Column<Row>[] = [
        {
            key: 'role',
            header: 'Peran',
            cell: (role) => (
                <div className="min-w-0">
                    <p className="flex items-center gap-2 font-semibold">
                        {role.label}
                        {role.is_system && <Badge><Lock className="size-3" aria-hidden /> Bawaan</Badge>}
                    </p>
                    <p className="text-xs text-ink-3">{role.description ?? role.name}</p>
                </div>
            ),
        },
        { key: 'users', header: 'Pengguna', align: 'right', cell: (role) => <span className="tabular-nums text-ink-2">{role.users_count}</span> },
        {
            key: 'perms',
            header: 'Izin',
            cell: (role) => (
                <div className="flex min-w-36 items-center gap-3">
                    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-sunken">
                        <div className="h-full rounded-full bg-ink" style={{ width: `${(role.permissions_count / total_permissions) * 100}%` }} />
                    </div>
                    <span className="text-xs tabular-nums text-ink-2">
                        {role.permissions_count}/{total_permissions}
                    </span>
                </div>
            ),
        },
        {
            key: 'actions',
            header: <span className="sr-only">Aksi</span>,
            align: 'right',
            cell: (role) => (
                <div className="flex justify-end gap-0.5">
                    {role.can.update ? (
                        <Link href={`/admin/roles/${role.id}/edit`} className="btn btn-ghost btn-sm btn-icon" aria-label={`Ubah ${role.label}`} title="Ubah">
                            <Pencil className="size-4" aria-hidden />
                        </Link>
                    ) : (
                        role.is_super && <span className="px-2 text-xs text-ink-3">Tidak bisa diubah</span>
                    )}
                    {role.can.delete && (
                        <button type="button" onClick={() => setTarget(role)} className="btn btn-ghost btn-sm btn-icon text-danger" aria-label={`Hapus ${role.label}`} title="Hapus">
                            <Trash2 className="size-4" aria-hidden />
                        </button>
                    )}
                </div>
            ),
        },
    ];

    return (
        <>
            <Head title="Peran dan izin" />
            <PageHeader title="Peran dan izin" description="Peran adalah kumpulan izin yang bisa diberikan ke banyak pengguna. Super admin selalu memegang semua izin." actions={<Link href="/admin/roles/create" className={btn('primary')}>Peran baru</Link>} />
            <RolePermissionTabs />
            <DataTable caption="Daftar peran" columns={columns} rows={roles.data} rowKey={(role) => role.id} />
            <Pagination
                meta={roles.meta}
                className="mt-6"
                perPage={values.per_page}
                onPerPageChange={(value) => set('per_page', value, true)}
            />
            <ConfirmDialog
                open={target !== null}
                onClose={() => setTarget(null)}
                title="Hapus peran?"
                description={target && `Peran “${target.label}” akan dihapus dan dilepas dari ${target.users_count} pengguna. Mereka kehilangan izin yang berasal dari peran ini.`}
                processing={deleting}
                onConfirm={() => target && router.delete(`/admin/roles/${target.id}`, { preserveScroll: true, onStart: () => setDeleting(true), onFinish: () => (setDeleting(false), setTarget(null)) })}
            />
        </>
    );
}
