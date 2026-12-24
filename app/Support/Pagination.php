<?php

namespace App\Support;

use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Str;

final class Pagination
{
    /** Pilihan jumlah baris per halaman untuk daftar admin. */
    public const PER_PAGE_OPTIONS = [10, 25, 50, 100];

    /** Jumlah baris per halaman dari kueri; default 10 dan hanya nilai yang diizinkan. */
    public static function perPage(Request $request): int
    {
        $requested = $request->query('per_page');

        if (is_string($requested) || is_int($requested)) {
            $value = (int) $requested;

            if (in_array($value, self::PER_PAGE_OPTIONS, true)) {
                return $value;
            }
        }

        return 10;
    }

    /**
     * Bentuk ringkas untuk frontend: item sudah dipetakan, URL bersifat relatif.
     *
     * @return array{data: array<int, mixed>, meta: array<string, mixed>}
     */
    public static function format(LengthAwarePaginator $paginator, callable $map): array
    {
        $base = request()->getSchemeAndHttpHost();
        $relative = fn (?string $url) => $url ? Str::after($url, $base) : null;
        $current = $paginator->currentPage();

        return [
            'data' => $paginator->getCollection()->map($map)->values()->all(),
            'meta' => [
                'current_page' => $current,
                'last_page' => $paginator->lastPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
                'per_page' => $paginator->perPage(),
                'prev_url' => $relative($paginator->previousPageUrl()),
                'next_url' => $relative($paginator->nextPageUrl()),
                'pages' => array_map(
                    fn (?int $n) => $n === null ? null : ['page' => $n, 'url' => $relative($paginator->url($n)), 'current' => $n === $current],
                    self::window($current, $paginator->lastPage()),
                ),
            ],
        ];
    }

    /** @return array<int, int|null> null = celah "..." */
    private static function window(int $current, int $last): array
    {
        if ($last <= 7) {
            return range(1, $last);
        }

        $pages = collect([1, $current - 1, $current, $current + 1, $last])
            ->filter(fn (int $n) => $n >= 1 && $n <= $last)
            ->unique()
            ->sort()
            ->values();

        $result = [];
        $previous = 0;

        foreach ($pages as $n) {
            if ($n - $previous > 1) {
                $result[] = null;
            }
            $result[] = $n;
            $previous = $n;
        }

        return $result;
    }
}
