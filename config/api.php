<?php

/*
|--------------------------------------------------------------------------
| REST API (baca-saja)
|--------------------------------------------------------------------------
| Pengaturan ketat untuk API publik: ukuran halaman dibatasi, nomor halaman
| tidak boleh tak terhingga, dan setiap IP memiliki batas laju berlapis.
*/
return [
    'per_page' => [
        'default' => 10,
        'options' => [10, 25, 50],
        'max' => 50,
    ],

    // Batas atas nomor halaman agar offset raksasa tidak membebani database.
    'max_page' => 1000,

    // Panjang maksimal kata kunci pencarian.
    'max_query_length' => 100,

    'rate_limit' => [
        'per_minute' => max(1, (int) env('API_RATE_LIMIT_PER_MINUTE', 60)),
        'per_day' => max(1, (int) env('API_RATE_LIMIT_PER_DAY', 5000)),
    ],
];
