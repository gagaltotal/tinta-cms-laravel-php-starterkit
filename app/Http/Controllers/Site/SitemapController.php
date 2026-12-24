<?php

namespace App\Http\Controllers\Site;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Page;
use App\Models\Post;
use Illuminate\Http\Response;

class SitemapController extends Controller
{
    public function __invoke(): Response
    {
        $e = fn (string $v) => htmlspecialchars($v, ENT_XML1 | ENT_QUOTES, 'UTF-8');
        $entry = fn (string $path, ?string $date = null) => '<url><loc>'.$e(url($path)).'</loc>'.($date ? '<lastmod>'.$date.'</lastmod>' : '').'</url>';

        $urls = [$entry('/'), $entry('/blog')];

        foreach (Category::query()->get(['slug']) as $category) {
            $urls[] = $entry(route('blog.category', $category->slug, false));
        }

        foreach (Post::query()->published()->get(['slug', 'updated_at']) as $post) {
            $urls[] = $entry(route('blog.show', $post->slug, false), $post->updated_at?->toDateString());
        }

        foreach (Page::query()->published()->get(['slug', 'updated_at']) as $page) {
            $urls[] = $entry(route('page.show', $page->slug, false), $page->updated_at?->toDateString());
        }

        $xml = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
            .implode('', $urls).'</urlset>';

        return response($xml, 200, ['Content-Type' => 'application/xml; charset=UTF-8']);
    }
}
