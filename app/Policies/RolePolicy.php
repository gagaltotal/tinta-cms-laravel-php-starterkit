<?php

namespace App\Policies;

use App\Models\Role;
use App\Models\User;

class RolePolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('roles.manage');
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('roles.manage');
    }

    /** Peran super admin selalu memegang semua izin dan tidak bisa diedit. */
    public function update(User $user, Role $role): bool
    {
        return $user->hasPermission('roles.manage') && ! $role->isSuperAdmin();
    }

    public function delete(User $user, Role $role): bool
    {
        return $user->hasPermission('roles.manage') && ! $role->is_system;
    }
}
