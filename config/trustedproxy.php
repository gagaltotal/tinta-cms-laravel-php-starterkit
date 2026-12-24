<?php

return [
    /*
    | Daftar IP proksi/load balancer tepercaya (pisahkan koma) atau "*".
    | Tanpa ini, header X-Forwarded-* dari klien diabaikan sehingga IP
    | pengunjung tidak bisa dipalsukan.
    */
    'proxies' => env('TRUSTED_PROXIES') ?: null,
];
