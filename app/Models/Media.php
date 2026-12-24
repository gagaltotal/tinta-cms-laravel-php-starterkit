<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

#[Fillable(['alt'])]
class Media extends Model
{
    protected $table = 'media';

    protected static function booted(): void
    {
        static::deleting(function (Media $media) {
            Storage::disk($media->disk)->delete(array_filter([$media->path, $media->thumb_path]));
        });
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploader_id');
    }

    // URL relatif terhadap root situs, jadi tetap benar apa pun nilai APP_URL.
    public function getUrlAttribute(): string
    {
        return '/storage/'.$this->path;
    }

    public function getThumbUrlAttribute(): string
    {
        return '/storage/'.($this->thumb_path ?: $this->path);
    }

    public function asArray(): array
    {
        return [
            'id' => $this->id,
            'url' => $this->url,
            'thumb_url' => $this->thumb_url,
            'name' => $this->original_name,
            'alt' => $this->alt,
            'mime' => $this->mime,
            'size' => $this->size,
            'width' => $this->width,
            'height' => $this->height,
            'created_at' => $this->created_at?->toIso8601String(),
            'uploader' => $this->relationLoaded('uploader') ? $this->uploader?->name : null,
        ];
    }
}
