<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\PostListRequest;
use App\Http\Resources\PostResource;
use App\Models\Post;
use App\Support\Pagination;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Arr;

class PostController extends Controller
{
    /**
     * Daftar tulisan yang sudah terbit (bukan draf, arsip, atau terjadwal),
     * dengan paginasi gaya { data, meta } yang sama seperti halaman situs.
     */
    public function index(PostListRequest $request): JsonResponse
    {
        $filters = $request->validated();
        $perPage = (int) ($filters['per_page'] ?? config('api.per_page.default', 10));
        $page = (int) ($filters['page'] ?? 1);

        $posts = Post::query()
            ->published()
            ->with(['category', 'author', 'cover'])
            ->search($filters['q'] ?? null)
            ->when(
                $filters['category'] ?? null,
                fn ($query, string $slug) => $query->whereHas(
                    'category',
                    fn ($category) => $category->where('slug', $slug),
                ),
            )
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->paginate($perPage, ['*'], 'page', $page)
            ->appends(array_filter(
                Arr::except($filters, ['page']),
                fn ($value) => $value !== null && $value !== '',
            ));

        return response()->json(
            Pagination::format($posts, fn (Post $post) => (new PostResource($post))->resolve($request)),
        );
    }
}
