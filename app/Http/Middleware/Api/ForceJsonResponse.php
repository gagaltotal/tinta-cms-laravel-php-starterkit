<?php

namespace App\Http\Middleware\Api;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Semua permintaan API dipaksa meminta JSON sehingga galat validasi,
 * 404, 429, dan 500 selalu berbentuk JSON — tidak pernah mengalihkan
 * ke halaman HTML atau login.
 */
class ForceJsonResponse
{
    public function handle(Request $request, Closure $next): Response
    {
        $request->headers->set('Accept', 'application/json');

        return $next($request);
    }
}
