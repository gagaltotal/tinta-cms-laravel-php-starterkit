<?php

namespace App\Providers;

use App\Models\Permission;
use App\Models\User;
use App\Support\ActivityLogger;
use Illuminate\Auth\Events\Failed;
use Illuminate\Auth\Events\Lockout;
use Illuminate\Auth\Events\Login;
use Illuminate\Auth\Events\Logout;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Notifications\Messages\MailMessage;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Laravel\Fortify\Events\TwoFactorAuthenticationConfirmed;
use Laravel\Fortify\Events\TwoFactorAuthenticationDisabled;
use Laravel\Fortify\Fortify;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Date::use(CarbonImmutable::class);

        // Perintah destruktif (migrate:fresh, db:wipe, ...) diblokir di produksi.
        DB::prohibitDestructiveCommands($this->app->isProduction());

        // Mode ketat membantu mendeteksi N+1 dan atribut hilang saat pengembangan.
        Model::shouldBeStrict((bool) config('cms.strict_models'));

        if (config('cms.force_https')) {
            URL::forceHttps();
        }

        // Bila situs dilayani lewat HTTPS, cookie sesi otomatis ditandai Secure
        // (tidak pernah dikirim lewat koneksi tak terenkripsi), kecuali diatur manual.
        if (config('session.secure') === null && str_starts_with((string) config('app.url'), 'https://')) {
            config(['session.secure' => true]);
        }

        Password::defaults(function () {
            $rule = Password::min(12)->letters()->mixedCase()->numbers()->symbols();

            return $this->app->isProduction() ? $rule->uncompromised() : $rule;
        });

        $this->registerGates();
        $this->registerRateLimiters();
        $this->registerAuditListeners();

        ResetPassword::toMailUsing(function (object $notifiable, string $token) {
            $email = $notifiable->getEmailForPasswordReset();
            $url = url(route('password.reset', [
                'token' => $token,
                'email' => $email,
            ], false));

            return (new MailMessage)
                ->subject(config('app.name').' — Atur ulang kata sandi')
                ->view(['html' => 'mail.reset-password', 'text' => 'mail.reset-password-text'], [
                    'url' => $url,
                    'name' => $notifiable->name ?? null,
                    'email' => $email,
                    'expire' => (int) config('auth.passwords.users.expire', 10),
                    'appName' => config('app.name'),
                ])
                ->tag('password-reset');
        });
    }

    /** Setiap izin di config/cms.php dan izin kustom otomatis menjadi Gate bernama sama. */
    private function registerGates(): void
    {
        foreach (Permission::names() as $permission) {
            Gate::define($permission, fn (User $user) => $user->hasPermission($permission));
        }
    }

    private function registerRateLimiters(): void
    {
        $byIp = fn (Request $request) => $request->ip();
        $byUser = fn (Request $request) => $request->user()?->getKey() ?: $request->ip();

        // Semua rute autentikasi: membatasi password spraying dari satu IP ke banyak email.
        RateLimiter::for('auth', fn (Request $request) => Limit::perMinute(40)->by($request->ip()));

        // Permintaan tautan atur ulang kata sandi: maksimal 1 kali per menit per email+IP.
        RateLimiter::for('forgot-password', function (Request $request) {
            $email = Str::lower(trim((string) $request->input(Fortify::email())));

            return Limit::perMinute(1)
                ->by($email.'|'.$request->ip())
                ->response(fn (Request $request, array $headers) => back()
                    ->withInput($request->only(Fortify::email()))
                    ->with('status', __('passwords.throttled'))
                    ->with('statusVariant', 'danger')
                    ->withHeaders($headers));
        });

        RateLimiter::for('two-factor', fn (Request $request) => Limit::perMinute(5)->by($request->session()->get('login.id', $request->ip())));
        RateLimiter::for('public', fn (Request $request) => Limit::perMinute(180)->by($byIp($request)));
        RateLimiter::for('search', fn (Request $request) => Limit::perMinute(40)->by($byIp($request)));
        RateLimiter::for('admin', fn (Request $request) => Limit::perMinute(300)->by($byUser($request)));
        RateLimiter::for('uploads', fn (Request $request) => Limit::perMinute(30)->by($byUser($request)));
        RateLimiter::for('preview', fn (Request $request) => Limit::perMinute(90)->by($byUser($request)));

        // API publik: dua lapis batas per IP (per menit dan per hari) dengan jawaban JSON.
        $apiLimitResponse = fn (Request $request, array $headers) => response()->json([
            'message' => 'Terlalu banyak permintaan. Silakan coba lagi nanti.',
        ], 429, $headers);

        RateLimiter::for('api', fn (Request $request) => [
            Limit::perMinute((int) config('api.rate_limit.per_minute', 60))
                ->by($byIp($request))
                ->response($apiLimitResponse),
            Limit::perDay((int) config('api.rate_limit.per_day', 5000))
                ->by($byIp($request))
                ->response($apiLimitResponse),
        ]);
    }

    /** Peristiwa autentikasi dicatat ke log aktivitas. */
    private function registerAuditListeners(): void
    {
        Event::listen(Login::class, function (Login $event) {
            $event->user->forceFill([
                'last_login_at' => now(),
                'last_login_ip' => request()->ip(),
            ])->saveQuietly();

            ActivityLogger::log('auth.login', 'Berhasil masuk.', $event->user, actor: $event->user);
        });

        Event::listen(Failed::class, function (Failed $event) {
            $email = Str::limit((string) ($event->credentials['email'] ?? ''), 120, '');
            ActivityLogger::log('auth.failed', 'Percobaan masuk gagal untuk '.$email, properties: ['email' => $email]);
        });

        Event::listen(Lockout::class, fn (Lockout $event) => ActivityLogger::log('auth.lockout', 'Terlalu banyak percobaan masuk dari satu alamat.'));
        Event::listen(Logout::class, fn (Logout $event) => $event->user && ActivityLogger::log('auth.logout', 'Keluar dari akun.', $event->user, actor: $event->user));
        Event::listen(PasswordReset::class, fn (PasswordReset $event) => ActivityLogger::log('auth.password_reset', 'Kata sandi diatur ulang lewat email.', $event->user, actor: $event->user));
        Event::listen(TwoFactorAuthenticationConfirmed::class, fn ($event) => ActivityLogger::log('auth.2fa_enabled', 'Autentikasi dua langkah diaktifkan.', $event->user, actor: $event->user));
        Event::listen(TwoFactorAuthenticationDisabled::class, fn ($event) => ActivityLogger::log('auth.2fa_disabled', 'Autentikasi dua langkah dinonaktifkan.', $event->user, actor: $event->user));
    }
}
