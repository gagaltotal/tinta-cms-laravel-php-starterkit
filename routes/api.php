<?php

use App\Http\Controllers\Api\PostController;
use App\Http\Middleware\Api\ApiSecurityHeaders;
use App\Http\Middleware\Api\ForceJsonResponse;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| REST API baca-saja
|--------------------------------------------------------------------------
| Semua rute API selalu memakai JSON, header keamanan khusus API, dan
| pembatas laju berlapis (per menit + per hari per IP).
*/
Route::middleware([ForceJsonResponse::class, ApiSecurityHeaders::class, 'throttle:api'])
    ->group(function () {
        Route::get('posts', [PostController::class, 'index'])->name('api.posts.index');

        // Alamat API yang tidak dikenal tetap menjawab JSON, bukan halaman HTML.
        Route::fallback(fn () => response()->json(['message' => 'Endpoint tidak ditemukan.'], 404));
    });
