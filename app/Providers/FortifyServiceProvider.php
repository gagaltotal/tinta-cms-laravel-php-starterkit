<?php

namespace App\Providers;

use App\Actions\Fortify\ResetUserPassword;
use App\Http\Responses\PasswordResetLinkFailedResponse;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Laravel\Fortify\Contracts\FailedPasswordResetLinkRequestResponse;
use Laravel\Fortify\Fortify;

class FortifyServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(FailedPasswordResetLinkRequestResponse::class, PasswordResetLinkFailedResponse::class);
    }

    public function boot(): void
    {
        Fortify::resetUserPasswordsUsing(ResetUserPassword::class);
        Fortify::authenticateUsing(fn (Request $request) => $this->authenticate($request));

        Fortify::loginView(fn (Request $request) => Inertia::render('auth/login', [
            'status' => $request->session()->get('status'),
            'canResetPassword' => true,
            'demoAccounts' => $this->demoAccounts(),
        ]));

        Fortify::requestPasswordResetLinkView(fn (Request $request) => Inertia::render('auth/forgot-password', [
            'status' => $request->session()->get('status'),
            'statusVariant' => $request->session()->get('statusVariant', 'success'),
        ]));

        Fortify::resetPasswordView(fn (Request $request) => Inertia::render('auth/reset-password', [
            'email' => $request->query('email'),
            'token' => $request->route('token'),
            'passwordRules' => Password::defaults()->toPasswordRulesString(),
        ]));

        Fortify::twoFactorChallengeView(fn () => Inertia::render('auth/two-factor-challenge'));
        Fortify::confirmPasswordView(fn () => Inertia::render('auth/confirm-password'));
    }

    /**
     * Fortify memanggil callback ini dua kali per percobaan masuk, jadi hasilnya
     * disimpan per request agar bcrypt hanya dihitung sekali.
     */
    private function authenticate(Request $request): ?User
    {
        if ($request->attributes->has('tinta.login')) {
            return $request->attributes->get('tinta.login') ?: null;
        }

        $email = Str::lower(trim((string) $request->input('email')));
        $user = $email === '' ? null : User::query()->where('email', $email)->first();

        // Hash::check selalu dijalankan (pada hash palsu bila akun tidak ada) agar waktu
        // respons tidak membocorkan apakah sebuah email terdaftar.
        $valid = Hash::check((string) $request->input('password'), $user?->password ?? $this->dummyHash());

        $result = ($user && $valid && $user->is_active) ? $user : null;
        $request->attributes->set('tinta.login', $result ?: false);

        return $result;
    }

    private function dummyHash(): string
    {
        return Cache::rememberForever(
            'tinta.dummy-hash.'.config('hashing.driver'),
            fn () => Hash::make(Str::random(40)),
        );
    }

    /** Akun contoh di halaman login — hanya di lingkungan lokal dengan data demo. */
    private function demoAccounts(): ?array
    {
        if (! app()->environment('local') || ! config('cms.seed_demo')) {
            return null;
        }

        $password = config('cms.demo_password');
        $accounts = [];

        if ((config('cms.admin.password') ?: $password) === $password) {
            $accounts[] = ['role' => 'Super admin', 'email' => config('cms.admin.email'), 'password' => $password];
        }

        return [
            ...$accounts,
            ['role' => 'Editor', 'email' => 'editor@example.com', 'password' => $password],
            ['role' => 'Penulis', 'email' => 'penulis@example.com', 'password' => $password],
        ];
    }
}
