<?php

namespace Tests\Feature;

use App\Enums\PostStatus;
use App\Models\Page;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\BuildsFixtures;
use Tests\TestCase;

class PublicSiteTest extends TestCase
{
    use BuildsFixtures, RefreshDatabase;

    public function test_home_page_renders_with_published_posts_only(): void
    {
        $this->makePost(['title' => 'Terbit']);
        $this->makePost(['title' => 'Draf rahasia'], status: PostStatus::Draft);

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('home')
                ->where('featured.title', 'Terbit')
                ->has('latest', 0)
                ->has('site.name'));
    }

    public function test_blog_index_hides_drafts_scheduled_and_archived(): void
    {
        $this->makePost(['title' => 'Tampil']);
        $this->makePost(['title' => 'Draf'], status: PostStatus::Draft);
        $this->makePost(['title' => 'Arsip'], status: PostStatus::Archived);
        $this->makePost(['title' => 'Terjadwal', 'published_at' => now()->addDay()]);

        $this->get('/blog')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('blog/index')
                ->has('posts.data', 1)
                ->where('posts.data.0.title', 'Tampil'));
    }

    public function test_unpublished_post_returns_404(): void
    {
        $draft = $this->makePost(['title' => 'Draf'], status: PostStatus::Draft);
        $future = $this->makePost(['title' => 'Nanti', 'published_at' => now()->addDay()]);

        $this->get("/blog/{$draft->slug}")->assertNotFound();
        $this->get("/blog/{$future->slug}")->assertNotFound();
    }

    public function test_post_page_renders_and_counts_one_view_per_session(): void
    {
        $post = $this->makePost(['title' => 'Dibaca']);
        $headers = ['User-Agent' => 'Mozilla/5.0 (X11; Linux x86_64) Firefox/130.0'];

        $this->withHeaders($headers)->get("/blog/{$post->slug}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('blog/show')->where('post.title', 'Dibaca')->has('related'));

        $this->withHeaders($headers)->get("/blog/{$post->slug}")->assertOk();

        $this->assertSame(1, $post->fresh()->views_count);
    }

    public function test_bots_are_not_counted_as_views(): void
    {
        $post = $this->makePost();

        $this->withHeaders(['User-Agent' => 'Googlebot/2.1 (+http://www.google.com/bot.html)'])->get("/blog/{$post->slug}")->assertOk();

        $this->assertSame(0, $post->fresh()->views_count);
    }

    public function test_slug_route_rejects_path_traversal_and_markup(): void
    {
        $this->get('/blog/..%2f..%2f.env')->assertNotFound();
        $this->get('/blog/%3Cscript%3Ealert(1)%3C%2Fscript%3E')->assertNotFound();
        $this->get('/blog/Slug_Salah')->assertNotFound();
        $this->get('/kategori/%00')->assertNotFound();
    }

    public function test_category_page_filters_posts(): void
    {
        $category = $this->makeCategory('Web');
        $this->makePost(['title' => 'Di web', 'category_id' => $category->id]);
        $this->makePost(['title' => 'Di luar']);

        $this->get("/kategori/{$category->slug}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('blog/index')
                ->where('archive.name', 'Web')
                ->has('posts.data', 1)
                ->where('posts.data.0.title', 'Di web'));
    }

    public function test_search_handles_hostile_input_without_errors(): void
    {
        $this->makePost(['title' => 'Belajar Laravel']);

        $this->getJson('/cari?q=laravel')->assertOk()->assertJsonCount(1, 'results');
        $this->getJson("/cari?q=".urlencode("' OR 1=1 --"))->assertOk()->assertJsonCount(0, 'results');
        $this->getJson('/cari?q='.urlencode('100%_'))->assertOk()->assertJsonCount(0, 'results');
        $this->getJson('/cari?q[]=x&q[]=y')->assertOk()->assertJsonCount(0, 'results');
        $this->get('/blog?q[]=x&page[]=2')->assertOk();
        $this->get('/blog?q='.urlencode(str_repeat('a', 5000)))->assertOk();
    }

    public function test_feed_sitemap_and_robots(): void
    {
        $post = $this->makePost(['title' => 'Masuk <feed> & sitemap']);

        $this->get('/feed.xml')->assertOk()->assertHeader('Content-Type', 'application/rss+xml; charset=UTF-8')
            ->assertSee('Masuk &lt;feed&gt; &amp; sitemap', false);
        $this->get('/sitemap.xml')->assertOk()->assertSee("/blog/{$post->slug}", false);
        $this->get('/robots.txt')->assertOk()->assertSee('Disallow: /admin');
    }

    public function test_static_pages_resolve_and_do_not_shadow_system_routes(): void
    {
        $page = new Page;
        $page->fill(['title' => 'Tentang', 'content' => 'Halo **dunia**.']);
        $page->status = PostStatus::Published;
        $page->save();

        $this->get('/tentang')->assertOk()->assertInertia(fn (Assert $p) => $p->component('page')->where('page.title', 'Tentang'));
        $this->get('/halaman-tidak-ada')->assertNotFound();
        $this->get('/login')->assertOk()->assertInertia(fn (Assert $p) => $p->component('auth/login'));
        $this->get('/admin')->assertRedirect('/login');
    }

    public function test_draft_page_is_hidden(): void
    {
        $page = new Page;
        $page->fill(['title' => 'Rahasia', 'content' => 'x']);
        $page->status = PostStatus::Draft;
        $page->save();

        $this->get('/rahasia')->assertNotFound();
    }
}
