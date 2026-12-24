<?php

namespace App\Http\Controllers\Site;

use App\Http\Controllers\Controller;
use App\Models\Post;
use App\Support\Settings;
use Illuminate\Http\Response;

class FeedController extends Controller
{
    public function __invoke(): Response
    {
        $posts = Post::query()->published()->with(['author', 'category'])->latest('published_at')->limit(20)->get();
        $e = fn (?string $v) => htmlspecialchars((string) $v, ENT_XML1 | ENT_QUOTES, 'UTF-8');

        $items = $posts->map(fn (Post $p) => sprintf(
            "<item><title>%s</title><link>%s</link><guid isPermaLink=\"true\">%s</guid><pubDate>%s</pubDate>%s<description>%s</description></item>",
            $e($p->title),
            $e(url(route('blog.show', $p->slug, false))),
            $e(url(route('blog.show', $p->slug, false))),
            $p->published_at->toRfc2822String(),
            $p->category ? '<category>'.$e($p->category->name).'</category>' : '',
            $e($p->excerpt),
        ))->implode('');

        $xml = '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel>'
            .'<title>'.$e(Settings::get('site_name')).'</title>'
            .'<link>'.$e(url('/')).'</link>'
            .'<description>'.$e(Settings::get('site_description')).'</description>'
            .'<language>id</language>'.$items.'</channel></rss>';

        return response($xml, 200, ['Content-Type' => 'application/rss+xml; charset=UTF-8']);
    }
}
