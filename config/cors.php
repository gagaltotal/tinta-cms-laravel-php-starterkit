<?php

/*
|--------------------------------------------------------------------------
| Cross-Origin Resource Sharing (CORS) — API
|--------------------------------------------------------------------------
| Bawaan: menolak semua origin lintas situs. Isi API_ALLOWED_ORIGINS dengan
| daftar origin yang dipisahkan koma (mis. https://aplikasi.example) bila
| API memang perlu dipanggil dari domain lain. Kredensial tidak diizinkan.
*/
$origins = array_values(array_filter(array_map(
    'trim',
    explode(',', (string) env('API_ALLOWED_ORIGINS', '')),
)));

return [
    'paths' => ['api/*'],

    'allowed_methods' => ['GET', 'HEAD', 'OPTIONS'],

    'allowed_origins' => $origins,

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['Accept', 'Content-Type', 'Origin', 'X-Requested-With'],

    'exposed_headers' => [
        'X-RateLimit-Limit',
        'X-RateLimit-Remaining',
        'X-RateLimit-Reset',
        'Retry-After',
    ],

    'max_age' => 600,

    'supports_credentials' => false,
];
