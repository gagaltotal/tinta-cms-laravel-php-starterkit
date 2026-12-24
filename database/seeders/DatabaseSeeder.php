<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            RolesAndPermissionsSeeder::class,
            AdminUserSeeder::class,
        ]);

        // Data demo tidak pernah dibuat di produksi.
        if (config('cms.seed_demo') && ! app()->isProduction()) {
            $this->call(DemoContentSeeder::class);
        }
    }
}
