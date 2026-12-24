<?php

namespace App\Support;

use App\Models\Setting;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Cache;

final class Settings
{
    private const CACHE_KEY = 'tinta.settings';

    /** @return array<string, mixed> */
    public static function all(): array
    {
        $stored = Cache::rememberForever(self::CACHE_KEY, fn () => Setting::query()
            ->pluck('value', 'key')
            ->map(fn ($value) => json_decode((string) $value, true))
            ->all());

        return array_replace(config('cms.settings_defaults'), $stored);
    }

    public static function get(string $key, mixed $default = null): mixed
    {
        return self::all()[$key] ?? $default;
    }

    /** @param array<string, mixed> $values hanya kunci yang dikenal yang disimpan */
    public static function save(array $values): void
    {
        $allowed = array_keys(config('cms.settings_defaults'));

        foreach (Arr::only($values, $allowed) as $key => $value) {
            Setting::query()->updateOrCreate(['key' => $key], ['value' => json_encode($value)]);
        }

        Cache::forget(self::CACHE_KEY);
    }
}
