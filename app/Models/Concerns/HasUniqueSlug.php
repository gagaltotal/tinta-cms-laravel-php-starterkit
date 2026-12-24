<?php

namespace App\Models\Concerns;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

/**
 * Membuat slug unik dari kolom sumber (slugSource()) bila slug kosong.
 */
trait HasUniqueSlug
{
    protected static function bootHasUniqueSlug(): void
    {
        static::saving(function (Model $model) {
            $source = $model->slugSource();

            if (blank($model->slug) && filled($model->{$source})) {
                $model->slug = static::makeUniqueSlug((string) $model->{$source}, $model->getKey());
            }
        });
    }

    public function slugSource(): string
    {
        return 'title';
    }

    /** @return array<int, string> */
    protected static function reservedSlugs(): array
    {
        return [];
    }

    public static function makeUniqueSlug(string $text, int|string|null $ignoreId = null): string
    {
        $base = Str::limit(Str::slug($text), 80, '') ?: 'tanpa-judul';

        if (in_array($base, static::reservedSlugs(), true)) {
            $base .= '-halaman';
        }

        $slug = $base;
        $i = 2;

        while (static::query()
            ->where('slug', $slug)
            ->when($ignoreId, fn ($q) => $q->whereKeyNot($ignoreId))
            ->exists()) {
            $slug = $base.'-'.$i++;
        }

        return $slug;
    }
}
