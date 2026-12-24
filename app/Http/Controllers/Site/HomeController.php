<?php

namespace App\Http\Controllers\Site;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Post;
use App\Support\Settings;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function __invoke(): Response
    {
        $published = fn () => Post::query()->published()->with(['category', 'author', 'cover']);

        $featured = $published()->where('featured', true)->latest('published_at')->first()
            ?? $published()->latest('published_at')->first();

        $latest = $published()
            ->when($featured, fn ($q) => $q->whereKeyNot($featured->getKey()))
            ->latest('published_at')
            ->limit(6)
            ->get();

        $categories = Category::query()
            ->withCount(['posts' => fn ($q) => $q->published()])
            ->get()
            ->filter(fn (Category $c) => $c->posts_count > 0)
            ->sortByDesc('posts_count')
            ->take(8)
            ->values();

        return Inertia::render('home', [
            'featured' => $featured?->asCard(),
            'latest' => $latest->map(fn (Post $p) => $p->asCard())->all(),
            'categories' => $categories->map(fn (Category $c) => $c->asPublic())->all(),
            'seo' => [
                'description' => Settings::get('site_description'),
                'canonical' => url('/'),
            ],
        ]);
    }
}
