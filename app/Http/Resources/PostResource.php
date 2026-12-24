<?php

namespace App\Http\Resources;

use App\Models\Post;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Bentuk publik tulisan untuk API. Hanya memuat kolom yang memang layak
 * publik — konten mentah, status, meta internal, dan ID relasi tidak ikut.
 *
 * @mixin Post
 */
class PostResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return $this->asCard();
    }
}
