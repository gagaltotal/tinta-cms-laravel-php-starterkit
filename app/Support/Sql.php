<?php

namespace App\Support;

final class Sql
{
    /**
     * Membuat pola LIKE yang aman: karakter khusus (% _ !) di-escape dengan "!"
     * sehingga input pengguna tidak bisa menjadi wildcard. Pakai bersama
     * "... like ? escape '!'" (jalan di MySQL dan SQLite).
     */
    public static function like(string $term): string
    {
        return '%'.str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $term).'%';
    }
}
