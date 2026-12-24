<?php

namespace App\Http\Controllers\Site;

use App\Http\Controllers\Controller;
use App\Models\Page;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class PageController extends Controller
{
    public function show(string $slug): Response
    {
        $page = Page::query()->published()->where('slug', $slug)->firstOrFail();
        $data = $page->asPublic();

        return Inertia::render('page', [
            'page' => $data,
            'seo' => [
                'title' => $page->meta_title ?: $page->title,
                'description' => $page->meta_description ?: Str::limit(trim(strip_tags($data['html'])), 160),
                'canonical' => url($data['url']),
            ],
        ]);
    }
}
