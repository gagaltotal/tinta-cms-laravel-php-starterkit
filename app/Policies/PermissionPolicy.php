<?php

namespace App\Policies;

use App\Models\Permission;
use App\Models\User;

class PermissionPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('roles.manage');
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('roles.manage');
    }

    /** Nama izin tidak bisa diubah saat update; label dan grup tetap bisa disesuaikan. */
    public function update(User $user, Permission $permission): bool
    {
        return $user->hasPermission('roles.manage');
    }

    /** Izin bawaan dari config dipakai kode aplikasi sehingga tidak boleh dihapus. */
    public function delete(User $user, Permission $permission): bool
    {
        return $user->hasPermission('roles.manage') && ! $permission->isSystem();
    }
}
