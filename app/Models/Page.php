<?php

namespace App\Models;

use App\Enums\PostStatus;
use App\Models\Concerns\HasUniqueSlug;
use App\Support\Markdown;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Cache;

#[Fillable(['title', 'slug', 'content', 'show_in_nav', 'sort_order', 'meta_title', 'meta_description'])]
class Page extends Model
{
    use HasUniqueSlug;

    protected function casts(): array
    {
        return [
            'status' => PostStatus::class,
            'show_in_nav' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    protected static function reservedSlugs(): array
    {
        return config('cms.reserved_slugs');
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('pages.status', PostStatus::Published->value);
    }

    public function renderHtml(): string
    {
        $key = sprintf('page.html.%d.%d.%d', $this->getKey(), $this->updated_at?->timestamp ?? 0, Markdown::VERSION);

        return Cache::remember($key, now()->addDay(), fn () => Markdown::toHtml($this->content));
    }

    public function asPublic(): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'slug' => $this->slug,
            'url' => route('page.show', $this->slug, false),
            'html' => $this->renderHtml(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
