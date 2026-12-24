<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Vite;
use Symfony\Component\HttpFoundation\Response;

/**
 * Header keamanan untuk setiap respons. Inti pertahanannya adalah
 * Content-Security-Policy berbasis nonce: skrip hanya jalan bila berasal dari
 * origin sendiri atau memiliki nonce acak per request. Artinya, seandainya
 * ada celah XSS yang menyuntikkan <script>, peramban tetap menolak
 * mengeksekusinya.
 */
class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        $nonce = Vite::useCspNonce();

        /** @var Response $response */
        $response = $next($request);

        $h = $response->headers;
        $h->set('Content-Security-Policy', $this->policy($request, $nonce));
        $h->set('X-Content-Type-Options', 'nosniff');
        $h->set('X-Frame-Options', 'DENY');
        $h->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        $h->set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()');
        $h->set('Cross-Origin-Opener-Policy', 'same-origin');
        $h->set('Cross-Origin-Resource-Policy', 'same-origin');
        $h->set('X-Permitted-Cross-Domain-Policies', 'none');

        if ($request->isSecure() && app()->isProduction()) {
            $h->set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        }

        if (! headers_sent()) {
            header_remove('X-Powered-By');
        }

        return $response;
    }

    private function policy(Request $request, string $nonce): string
    {
        $self = "'self'";

        $d = [
            'default-src' => [$self],
            'script-src' => [$self, "'nonce-{$nonce}'"],
            'style-src' => [$self, "'nonce-{$nonce}'"],
            'img-src' => [$self, 'data:', 'blob:'],
            'font-src' => [$self],
            'connect-src' => [$self],
            'media-src' => [$self],
            'manifest-src' => [$self],
            'worker-src' => [$self, 'blob:'],
            'object-src' => ["'none'"],
            'base-uri' => [$self],
            'form-action' => [$self],
            'frame-ancestors' => ["'none'"],
        ];

        // Mode pengembangan: izinkan server Vite (HMR) dan style inline yang disuntik Vite.
        // Hanya di APP_ENV=local, agar berkas public/hot yang tertinggal di server tidak melemahkan CSP.
        if (app()->environment('local') && Vite::isRunningHot() && is_file($hot = public_path('hot'))) {
            $origin = rtrim((string) file_get_contents($hot));
            $ws = preg_replace('/^http/', 'ws', $origin);

            $d['script-src'][] = $origin;
            $d['style-src'] = [$self, $origin, "'unsafe-inline'"];
            $d['img-src'][] = $origin;
            $d['font-src'][] = $origin;
            $d['connect-src'] = [...$d['connect-src'], $origin, $ws];
        }

        foreach (config('cms.csp.extra', []) as $directive => $sources) {
            $d[$directive] = array_values(array_unique([...($d[$directive] ?? []), ...$sources]));
        }

        $policy = collect($d)->map(fn (array $s, string $name) => $name.' '.implode(' ', $s))->implode('; ');

        return $request->isSecure() && app()->isProduction()
            ? $policy.'; upgrade-insecure-requests'
            : $policy;
    }
}
