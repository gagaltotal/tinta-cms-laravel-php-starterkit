<?php

namespace App\Http\Middleware\Api;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Header tambahan untuk respons API: tidak boleh disimpan cache
 * (mencegah data basi/terbuka di cache bersama) dan tidak diindeks mesin pencari.
 * Header keamanan umum (nosniff, CSP, X-Frame-Options) dipasang global oleh
 * SecurityHeaders.
 */
class ApiSecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        /** @var Response $response */
        $response = $next($request);

        $response->headers->set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
        $response->headers->set('Pragma', 'no-cache');
        $response->headers->set('X-Robots-Tag', 'noindex, nofollow');

        return $response;
    }
}
