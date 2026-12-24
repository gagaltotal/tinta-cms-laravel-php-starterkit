<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use RuntimeException;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $email = Str::lower(trim((string) config('cms.admin.email')));

        if (User::query()->where('email', $email)->exists()) {
            $this->command?->info("Akun admin {$email} sudah ada — dilewati.");

            return;
        }

        $password = (string) config('cms.admin.password');
        $generated = $password === '';

        if ($generated) {
            $password = Str::password(20);
        }

        if (app()->isProduction() && $password === config('cms.demo_password')) {
            throw new RuntimeException('ADMIN_PASSWORD masih memakai kata sandi contoh. Ganti dengan kata sandi Anda sendiri sebelum menjalankan seeder di produksi.');
        }

        Validator::make(['password' => $password], ['password' => [Password::defaults()]])->validate();

        $user = new User;
        $user->fill(['name' => config('cms.admin.name'), 'email' => $email, 'password' => $password]);
        $user->email_verified_at = now();
        $user->must_change_password = app()->isProduction();
        $user->save();
        $user->roles()->attach(Role::query()->where('name', config('cms.super_admin_role'))->value('id'));

        $this->command?->info("Akun super admin dibuat: {$email}");

        if ($generated) {
            $this->command?->warn("Kata sandi acak (hanya ditampilkan sekali): {$password}");
        } elseif (! app()->isProduction()) {
            $this->command?->line("Kata sandi: {$password}");
        }
    }
}
