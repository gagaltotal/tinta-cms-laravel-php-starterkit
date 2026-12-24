<?php

namespace App\Policies;

use App\Models\Role;
use App\Models\User;

class UserPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('users.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('users.create');
    }

    /** Hanya super admin yang boleh menyentuh akun super admin (anti eskalasi hak akses). */
    public function update(User $user, User $target): bool
    {
        return $user->hasPermission('users.update')
            && (! $target->isSuperAdmin() || $user->isSuperAdmin());
    }

    public function delete(User $user, User $target): bool
    {
        return $user->hasPermission('users.delete')
            && $user->isNot($target)
            && (! $target->isSuperAdmin() || $user->isSuperAdmin());
    }

    /**
     * Pengguna hanya boleh memberikan peran yang izinnya tidak melebihi izin miliknya,
     * dan peran super admin hanya bisa diberikan oleh super admin.
     */
    public static function canAssign(User $actor, Role $role): bool
    {
        if ($actor->isSuperAdmin()) {
            return true;
        }

        if ($role->isSuperAdmin()) {
            return false;
        }

        $role->loadMissing('permissions');

        return $role->permissions->pluck('name')->diff($actor->permissionNames())->isEmpty();
    }
}
