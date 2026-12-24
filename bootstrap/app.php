<?php

use App\Http\Middleware\EnsureAccountIsActive;
use App\Http\Middleware\EnsurePasswordIsChanged;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\NoStore;
use App\Http\Middleware\SecurityHeaders;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Inertia\ExceptionResponse;
use Inertia\Inertia;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Di luar lokal/test, hanya host dari APP_URL yang diterima (anti Host header injection).
        $middleware->trustHosts(subdomains: false);
        $middleware->redirectUsersTo('/admin');

        $middleware->append(SecurityHeaders::class);
        $middleware->web(append: [HandleInertiaRequests::class]);

        $middleware->alias([
            'active' => EnsureAccountIsActive::class,
            'no-store' => NoStore::class,
            'password.changed' => EnsurePasswordIsChanged::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Membuka URL halaman dengan metode salah (GET ke rute POST) tampil sebagai 404, bukan
        // membocorkan metode apa yang didukung sebuah alamat.
        $exceptions->map(fn (MethodNotAllowedHttpException $e) => request()->isMethodSafe() ? new NotFoundHttpException('', $e) : $e);

        // Alamat API selalu dijawab JSON, apa pun header Accept yang dikirim.
        $exceptions->shouldRenderJsonWhen(
            fn ($request) => $request->is('api/*') || $request->expectsJson(),
        );

        // Satu callback saja: Handler::respondUsing() menimpa callback sebelumnya.
        Inertia::handleExceptionsUsing(function (ExceptionResponse $response) {
            $status = $response->statusCode();

            // Galat di wilayah API tidak pernah dirender sebagai halaman Inertia.
            if ($response->request->is('api/*') || $response->request->expectsJson()) {
                return null;
            }

            // Token CSRF kedaluwarsa: kembali ke halaman sebelumnya dengan pesan ramah.
            if ($status === 419) {
                Inertia::flash('toast', ['type' => 'error', 'message' => 'Sesi halaman sudah kedaluwarsa. Silakan coba lagi.']);

                return back();
            }

            if (! in_array($status, [403, 404, 429, 500, 503], true)) {
                return null;
            }

            // Saat debug, biarkan halaman error Laravel menampilkan detail galat server.
            if ($status === 500 && config('app.debug')) {
                return null;
            }

            return $response->render('error', ['status' => $status])->withSharedData();
        });
    })->create();
