<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

/** Akun yang ditandai "wajib ganti kata sandi" hanya bisa membuka halaman profil sampai kata sandi diganti. */
class EnsurePasswordIsChanged
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user?->must_change_password && ! $request->routeIs('admin.profile.*', 'logout', 'password.*', 'two-factor.*')) {
            Inertia::flash('toast', ['type' => 'warning', 'message' => 'Ganti kata sandi Anda terlebih dahulu sebelum melanjutkan.']);

            return redirect()->route('admin.profile.edit');
        }

        return $next($request);
    }
}
