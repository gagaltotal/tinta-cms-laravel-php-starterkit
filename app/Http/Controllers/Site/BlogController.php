<?php

namespace App\Http\Controllers\Site;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Post;
use App\Models\Tag;
use App\Support\Pagination;
use App\Support\Settings;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class BlogController extends Controller
{
    public function index(Request $request): Response
    {
        return $this->listing($request);
    }

    public function category(Request $request, string $slug): Response
    {
        return $this->listing($request, category: Category::query()->where('slug', $slug)->firstOrFail());
    }

    public function tag(Request $request, string $slug): Response
    {
        return $this->listing($request, tag: Tag::query()->where('slug', $slug)->firstOrFail());
    }

    public function show(Request $request, string $slug): Response
    {
        $post = Post::query()
            ->published()
            ->where('slug', $slug)
            ->with(['category', 'author', 'cover', 'tags'])
            ->firstOrFail();

        $this->countView($request, $post);

        $related = Post::query()->published()->with(['category', 'author', 'cover'])
            ->whereKeyNot($post->getKey())
            ->when($post->category_id, fn ($q) => $q->where('category_id', $post->category_id))
            ->latest('published_at')
            ->limit(3)
            ->get();

        if ($related->count() < 3) {
            $related = $related->concat(
                Post::query()->published()->with(['category', 'author', 'cover'])
                    ->whereKeyNot($post->getKey())
                    ->whereNotIn('id', $related->modelKeys())
                    ->latest('published_at')
                    ->limit(3 - $related->count())
                    ->get()
            );
        }

        $detail = $post->asDetail();

        return Inertia::render('blog/show', [
            'post' => $detail,
            'related' => $related->map(fn (Post $p) => $p->asCard())->values()->all(),
            'seo' => [
                'title' => $post->meta_title ?: $post->title,
                'description' => $post->meta_description ?: ($post->excerpt ?: Str::limit(trim(strip_tags($detail['html'])), 160)),
                'image' => $post->cover?->url,
                'type' => 'article',
                'canonical' => url($detail['url']),
            ],
        ]);
    }

    private function listing(Request $request, ?Category $category = null, ?Tag $tag = null): Response
    {
        $term = $this->text($request, 'q');

        $posts = Post::query()
            ->published()
            ->with(['category', 'author', 'cover'])
            ->search($term)
            ->when($category, fn ($q) => $q->where('category_id', $category->getKey()))
            ->when($tag, fn ($q) => $q->whereHas('tags', fn ($t) => $t->whereKey($tag->getKey())))
            ->latest('published_at')
            ->latest('id')
            ->paginate((int) Settings::get('posts_per_page', 9))
            ->withQueryString();

        $categories = Category::query()
            ->withCount(['posts' => fn ($q) => $q->published()])
            ->orderBy('name')
            ->get()
            ->filter(fn (Category $c) => $c->posts_count > 0)
            ->values();

        $archive = match (true) {
            $category !== null => ['type' => 'category', 'name' => $category->name, 'description' => $category->description, 'ink' => $category->inkColor()],
            $tag !== null => ['type' => 'tag', 'name' => $tag->name, 'description' => null, 'ink' => null],
            default => null,
        };

        $title = $archive ? ($archive['type'] === 'tag' ? '#'.$archive['name'] : $archive['name']) : 'Semua tulisan';

        return Inertia::render('blog/index', [
            'posts' => Pagination::format($posts, fn (Post $p) => $p->asCard()),
            'categories' => $categories->map(fn (Category $c) => $c->asPublic())->all(),
            'archive' => $archive,
            'filters' => ['q' => $term],
            'seo' => [
                'title' => $title,
                'description' => $archive['description'] ?? Settings::get('site_description'),
                'canonical' => url($request->path()),
                'noindex' => $term !== '',
            ],
        ]);
    }

    /**
     * Hitung pembaca unik per sesi. Bot/pratinjau tautan tidak dihitung,
     * dan penambahan dilakukan atomik di level database.
     */
    private function countView(Request $request, Post $post): void
    {
        $agent = (string) $request->userAgent();

        if ($agent === '' || preg_match('/bot|crawl|spider|slurp|preview|facebookexternalhit|headless/i', $agent)) {
            return;
        }

        $seen = (array) $request->session()->get('viewed_posts', []);

        if (in_array($post->getKey(), $seen, true)) {
            return;
        }

        $request->session()->put('viewed_posts', [...array_slice($seen, -49), $post->getKey()]);

        DB::table('post_views')->upsert(
            [['post_id' => $post->getKey(), 'viewed_on' => today()->toDateString(), 'views' => 1]],
            ['post_id', 'viewed_on'],
            ['views' => DB::raw('views + 1')],
        );

        Post::query()->whereKey($post->getKey())->increment('views_count');
    }
}
