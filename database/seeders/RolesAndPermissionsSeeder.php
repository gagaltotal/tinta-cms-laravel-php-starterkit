<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class RolesAndPermissionsSeeder extends Seeder
{
    public function run(): void
    {
        foreach (Permission::catalog() as $group => $items) {
            foreach ($items as $name => $label) {
                Permission::query()->updateOrCreate(['name' => $name], ['label' => $label, 'group' => $group]);
            }
        }

        $all = Permission::names();

        foreach (config('cms.roles') as $name => $definition) {
            $role = Role::query()->firstOrNew(['name' => $name]);
            $isNew = ! $role->exists;

            $role->fill(['label' => $definition['label'], 'description' => $definition['description']]);
            $role->is_system = true;
            $role->save();

            // Seeder aman dijalankan ulang: izin peran yang sudah ada tidak ditimpa
            // (kecuali super admin, yang memang selalu memegang semuanya).
            if ($isNew || $role->isSuperAdmin()) {
                $role->permissions()->sync(
                    Permission::query()->whereIn('name', $this->expand($definition['permissions'], $all))->pluck('id')
                );
            }
        }
    }

    /**
     * @param  array<int, string>  $patterns
     * @param  array<int, string>  $all
     * @return array<int, string>
     */
    private function expand(array $patterns, array $all): array
    {
        $granted = [];

        foreach ($patterns as $pattern) {
            if (str_starts_with($pattern, '!')) {
                $granted = array_diff($granted, [substr($pattern, 1)]);
            } elseif ($pattern === '*') {
                $granted = array_merge($granted, $all);
            } elseif (str_ends_with($pattern, '.*')) {
                $prefix = Str::beforeLast($pattern, '*');
                $granted = array_merge($granted, array_filter($all, fn ($n) => str_starts_with($n, $prefix)));
            } else {
                $granted[] = $pattern;
            }
        }

        return array_values(array_unique($granted));
    }
}
