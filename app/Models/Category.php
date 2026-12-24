<?php

namespace App\Models;

use App\Models\Concerns\HasUniqueSlug;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name', 'slug', 'description', 'ink'])]
class Category extends Model
{
    use HasUniqueSlug;

    public function slugSource(): string
    {
        return 'name';
    }

    public function posts(): HasMany
    {
        return $this->hasMany(Post::class);
    }

    /** Warna tinta: pilihan admin, atau diturunkan dari slug agar stabil. */
    public function inkColor(): string
    {
        $inks = config('cms.inks');

        return $this->ink && in_array($this->ink, $inks, true)
            ? $this->ink
            : $inks[crc32((string) $this->slug) % count($inks)];
    }

    public function asPublic(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'description' => $this->description,
            'ink' => $this->inkColor(),
            'url' => route('blog.category', $this->slug, false),
            'posts_count' => $this->posts_count ?? null,
        ];
    }
}
