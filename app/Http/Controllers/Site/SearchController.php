<?php

namespace App\Http\Controllers\Site;

use App\Http\Controllers\Controller;
use App\Models\Post;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class SearchController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $term = $this->text($request, 'q');

        if (mb_strlen($term) < 2) {
            return response()->json(['results' => []]);
        }

        $results = Post::query()
            ->published()
            ->with('category')
            ->search($term)
            ->latest('published_at')
            ->limit(8)
            ->get()
            ->map(fn (Post $p) => [
                'title' => $p->title,
                'url' => route('blog.show', $p->slug, false),
                'excerpt' => Str::limit((string) $p->excerpt, 110),
                'category' => $p->category?->name,
                'published_at' => $p->published_at?->toIso8601String(),
            ])
            ->all();

        return response()->json(['results' => $results]);
    }
}
