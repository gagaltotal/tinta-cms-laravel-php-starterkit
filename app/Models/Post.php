<?php

namespace App\Models;

use App\Enums\PostStatus;
use App\Models\Concerns\HasUniqueSlug;
use App\Support\Markdown;
use App\Support\Sql;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Cache;

/*
 * status, featured, author_id, published_at, views_count TIDAK mass-assignable:
 * diatur eksplisit oleh controller setelah pengecekan izin (anti parameter tampering).
 */
#[Fillable(['title', 'slug', 'excerpt', 'content', 'category_id', 'cover_id', 'meta_title', 'meta_description'])]
class Post extends Model
{
    use HasUniqueSlug;

    protected function casts(): array
    {
        return [
            'status' => PostStatus::class,
            'featured' => 'boolean',
            'published_at' => 'datetime',
            'reading_time' => 'integer',
            'views_count' => 'integer',
        ];
    }

    protected static function booted(): void
    {
        static::saving(function (Post $post) {
            if (! $post->exists || $post->isDirty('content')) {
                $post->reading_time = static::estimateReadingTime((string) $post->content);
            }
        });
    }

    public static function estimateReadingTime(string $markdown): int
    {
        $words = preg_match_all('/[\pL\pN\']+/u', strip_tags($markdown));

        return max(1, (int) ceil(($words ?: 0) / 200));
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function cover(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'cover_id');
    }

    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(Tag::class);
    }

    public function views(): HasMany
    {
        return $this->hasMany(PostView::class);
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query
            ->where('posts.status', PostStatus::Published->value)
            ->where('posts.published_at', '<=', now());
    }

    public function scopeSearch(Builder $query, ?string $term): Builder
    {
        $term = trim((string) $term);

        if ($term === '') {
            return $query;
        }

        $like = Sql::like(mb_substr($term, 0, 100));

        return $query->where(fn (Builder $q) => $q
            ->whereRaw("posts.title like ? escape '!'", [$like])
            ->orWhereRaw("posts.excerpt like ? escape '!'", [$like])
            ->orWhereRaw("posts.content like ? escape '!'", [$like]));
    }

    /** Penulis tanpa izin "kelola semua" hanya melihat tulisannya sendiri. */
    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        return $user->hasPermission('posts.manage_all')
            ? $query
            : $query->where('posts.author_id', $user->getKey());
    }

    public function isScheduled(): bool
    {
        return $this->status === PostStatus::Published && $this->published_at?->isFuture() === true;
    }

    public function renderHtml(): string
    {
        $key = sprintf('post.html.%d.%d.%d', $this->getKey(), $this->updated_at?->timestamp ?? 0, Markdown::VERSION);

        return Cache::remember($key, now()->addDay(), fn () => Markdown::toHtml($this->content));
    }

    public function asCard(): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'slug' => $this->slug,
            'url' => route('blog.show', $this->slug, false),
            'excerpt' => $this->excerpt,
            'cover' => $this->cover?->thumb_url,
            'category' => $this->category ? [
                'name' => $this->category->name,
                'slug' => $this->category->slug,
                'ink' => $this->category->inkColor(),
                'url' => route('blog.category', $this->category->slug, false),
            ] : null,
            'author' => $this->author?->name,
            'published_at' => $this->published_at?->toIso8601String(),
            'reading_time' => $this->reading_time,
        ];
    }

    public function asDetail(): array
    {
        return [
            ...$this->asCard(),
            'cover_full' => $this->cover?->url,
            'cover_alt' => $this->cover?->alt,
            'html' => $this->renderHtml(),
            'views_count' => $this->views_count,
            'updated_at' => $this->updated_at?->toIso8601String(),
            'author_bio' => $this->author?->bio,
            'tags' => $this->tags->map(fn (Tag $t) => $t->asPublic())->values()->all(),
        ];
    }
}
