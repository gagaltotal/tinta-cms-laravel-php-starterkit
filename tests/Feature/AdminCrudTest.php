<?php

namespace Tests\Feature;

use App\Enums\PostStatus;
use App\Models\Category;
use App\Models\Media;
use App\Models\Page;
use App\Models\Post;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\Concerns\BuildsFixtures;
use Tests\TestCase;

class AdminCrudTest extends TestCase
{
    use BuildsFixtures, RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seedRoles();
        $this->admin = $this->userWithRole('super-admin');
        $this->actingAs($this->admin);
    }

    public function test_every_admin_page_renders_for_a_super_admin(): void
    {
        $post = $this->makePost([], $this->admin);
        $page = new Page;
        $page->fill(['title' => 'Tentang', 'content' => 'x']);
        $page->status = PostStatus::Published;
        $page->save();

        $paths = [
            '/admin', '/admin/posts', '/admin/posts/create', "/admin/posts/{$post->id}/edit",
            '/admin/pages', '/admin/pages/create', "/admin/pages/{$page->id}/edit",
            '/admin/categories', '/admin/tags', '/admin/media', '/admin/media/list',
            '/admin/users', '/admin/users/create', "/admin/users/{$this->admin->id}/edit",
            '/admin/roles', '/admin/roles/create', '/admin/permissions',
            '/admin/settings', '/admin/activity', '/admin/profile',
        ];

        foreach ($paths as $path) {
            $this->get($path)->assertOk();
        }
    }

    public function test_dashboard_aggregates_stats_and_defers_heavy_props(): void
    {
        $post = $this->makePost([], $this->admin);
        $this->makePost(['title' => 'Draf'], $this->admin, PostStatus::Draft);
        \DB::table('post_views')->insert(['post_id' => $post->id, 'viewed_on' => today()->toDateString(), 'views' => 7]);

        $response = $this->get('/admin')->assertOk();
        $props = $response->viewData('page')['props'];

        $this->assertSame(2, $props['stats']['posts_total']);
        $this->assertSame(1, $props['stats']['posts_draft']);
        $this->assertSame(7, $props['stats']['views_current']);
        $this->assertArrayNotHasKey('chart', $props, 'chart harus deferred');

        $version = $response->viewData('page')['version'] ?? '';
        $deferred = $this->get('/admin', ['X-Inertia' => 'true', 'X-Inertia-Partial-Component' => 'admin/dashboard', 'X-Inertia-Partial-Data' => 'chart,top_posts', 'X-Inertia-Version' => (string) $version])
            ->assertOk()->json('props');

        $this->assertCount(30, $deferred['chart']['current']);
        $this->assertSame(7, array_sum($deferred['chart']['current']));
        $this->assertSame(7, $deferred['top_posts'][0]['views']);
    }

    public function test_posts_crud_roundtrip_with_tags_and_category(): void
    {
        $category = $this->makeCategory('Web');

        $this->post('/admin/posts', [
            'title' => 'Tulisan Pertama', 'content' => "## Halo\n\nIsi dengan **tebal**.", 'excerpt' => 'Ringkas', 'status' => 'published',
            'category_id' => $category->id, 'tags' => ['Laravel', 'laravel', 'React'], 'featured' => 1,
            'meta_title' => 'SEO', 'meta_description' => 'Deskripsi',
        ])->assertRedirect();

        $post = Post::query()->with('tags')->firstOrFail();
        $this->assertSame('tulisan-pertama', $post->slug);
        $this->assertSame(PostStatus::Published, $post->status);
        $this->assertNotNull($post->published_at);
        $this->assertTrue($post->featured);
        $this->assertEqualsCanonicalizing(['Laravel', 'React'], $post->tags->pluck('name')->all());
        $this->assertGreaterThanOrEqual(1, $post->reading_time);

        $this->put("/admin/posts/{$post->id}", [
            'title' => 'Judul Diubah', 'slug' => 'judul-baru', 'content' => 'Baru', 'status' => 'archived', 'tags' => [],
        ])->assertRedirect("/admin/posts/{$post->id}/edit");

        $post->refresh();
        $this->assertSame('judul-baru', $post->slug);
        $this->assertSame(PostStatus::Archived, $post->status);
        $this->assertCount(0, $post->tags);

        $this->delete("/admin/posts/{$post->id}")->assertRedirect('/admin/posts');
        $this->assertModelMissing($post);
    }

    public function test_post_validation_rejects_bad_input(): void
    {
        $this->from('/admin/posts/create')->post('/admin/posts', [
            'title' => '', 'content' => '', 'status' => 'bogus', 'slug' => 'Slug Salah!', 'category_id' => 999, 'cover_id' => 999,
            'tags' => ['<script>'], 'meta_title' => str_repeat('a', 100),
        ])->assertSessionHasErrors(['title', 'content', 'status', 'slug', 'category_id', 'cover_id', 'tags.0', 'meta_title']);

        $first = $this->makePost(['title' => 'Satu']);
        $this->post('/admin/posts', ['title' => 'Dua', 'content' => 'x', 'status' => 'draft', 'slug' => $first->slug])->assertSessionHasErrors('slug');
    }

    public function test_scheduled_posts_use_the_given_date_and_stay_hidden_until_due(): void
    {
        $when = now()->addDays(3)->format('Y-m-d\TH:i');

        $this->post('/admin/posts', ['title' => 'Nanti', 'content' => 'x', 'status' => 'published', 'published_at' => $when])->assertRedirect();

        $post = Post::query()->firstOrFail();
        $this->assertTrue($post->isScheduled());
        $this->get("/blog/{$post->slug}")->assertNotFound();
    }

    public function test_post_list_filters_search_and_sort_are_whitelisted(): void
    {
        $this->makePost(['title' => 'Belajar Laravel'], $this->admin);
        $this->makePost(['title' => 'Memasak nasi'], $this->admin);

        $this->get('/admin/posts?q=laravel')->assertOk()->assertSee('Belajar Laravel')->assertDontSee('Memasak nasi');
        $this->get('/admin/posts?sort=password;DROP TABLE posts&dir=sideways&status[]=x&category[]=1')->assertOk();
        $this->get('/admin/posts?q='.urlencode('%'))->assertOk()->assertDontSee('Belajar Laravel');
        $this->assertSame(2, Post::query()->count());
    }

    public function test_pages_crud_and_reserved_slugs(): void
    {
        $this->post('/admin/pages', ['title' => 'Kontak', 'content' => 'Halo', 'status' => 'published', 'show_in_nav' => 1, 'sort_order' => 3])->assertRedirect();
        $page = Page::query()->firstOrFail();
        $this->assertSame('kontak', $page->slug);
        $this->assertTrue($page->show_in_nav);

        $this->from('/admin/pages/create')->post('/admin/pages', ['title' => 'Admin', 'slug' => 'admin', 'content' => 'x', 'status' => 'draft'])->assertSessionHasErrors('slug');
        $this->post('/admin/pages', ['title' => 'Login', 'content' => 'x', 'status' => 'draft'])->assertRedirect();
        $this->assertSame('login-halaman', Page::query()->where('title', 'Login')->value('slug'), 'slug otomatis menghindari rute sistem');

        $this->get('/kontak')->assertOk();
        $this->delete("/admin/pages/{$page->id}")->assertRedirect('/admin/pages');
        $this->assertModelMissing($page);
    }

    public function test_categories_and_tags_crud(): void
    {
        $this->post('/admin/categories', ['name' => 'Desain', 'ink' => 'magenta', 'description' => 'Tentang desain'])->assertRedirect();
        $category = Category::query()->firstOrFail();
        $this->assertSame('desain', $category->slug);

        $this->from('/admin/categories')->post('/admin/categories', ['name' => 'Desain'])->assertSessionHasErrors('name');
        $this->post('/admin/categories', ['name' => 'Baru', 'ink' => 'hotpink'])->assertSessionHasErrors('ink');

        $this->put("/admin/categories/{$category->id}", ['name' => 'Desain Grafis', 'ink' => 'cyan'])->assertRedirect();
        $this->assertSame('Desain Grafis', $category->fresh()->name);

        $post = $this->makePost(['category_id' => $category->id]);
        $this->delete("/admin/categories/{$category->id}")->assertRedirect();
        $this->assertNull($post->fresh()->category_id, 'tulisan menjadi tanpa kategori');

        $this->post('/admin/tags', ['name' => 'PHP 8.3'])->assertRedirect();
        $tag = Tag::query()->firstOrFail();
        $this->assertSame('php-83', $tag->slug);
        $this->post('/admin/tags', ['name' => '<b>x</b>'])->assertSessionHasErrors('name');
        $this->delete("/admin/tags/{$tag->id}")->assertRedirect();
        $this->assertModelMissing($tag);
    }

    public function test_media_library_upload_list_update_delete(): void
    {
        Storage::fake('public');

        $this->postJson('/admin/media', ['files' => [UploadedFile::fake()->image('a.jpg', 3000, 2000), UploadedFile::fake()->image('b.png', 100, 100)]])
            ->assertCreated()->assertJsonCount(2, 'media');

        $media = Media::query()->orderBy('id')->firstOrFail();
        $this->assertLessThanOrEqual(2200, $media->width);
        $this->assertNotNull($media->thumb_path);
        Storage::disk('public')->assertExists([$media->path, $media->thumb_path]);

        $this->getJson('/admin/media/list')->assertOk()->assertJsonCount(2, 'data')->assertJsonPath('next_page', null);
        $this->patch("/admin/media/{$media->id}", ['alt' => 'Teks alternatif'])->assertSessionHasNoErrors();
        $this->assertSame('Teks alternatif', $media->fresh()->alt);

        $this->delete("/admin/media/{$media->id}")->assertSessionHasNoErrors();
        Storage::disk('public')->assertMissing($media->path);
        $this->assertModelMissing($media);
    }

    public function test_oversized_or_too_many_uploads_are_rejected(): void
    {
        Storage::fake('public');

        $this->postJson('/admin/media', ['files' => [UploadedFile::fake()->image('big.jpg')->size(9000)]])->assertStatus(422);
        $this->postJson('/admin/media', ['files' => array_map(fn ($i) => UploadedFile::fake()->image("{$i}.jpg", 10, 10), range(1, 11))])->assertStatus(422);
        $this->postJson('/admin/media', [])->assertStatus(422);
        $this->assertSame(0, Media::query()->count());
    }

    public function test_users_crud_enforces_password_policy_and_keeps_hash_when_blank(): void
    {
        $role = \App\Models\Role::query()->where('name', 'author')->firstOrFail();

        $this->from('/admin/users/create')->post('/admin/users', [
            'name' => 'Baru', 'email' => 'baru@example.com', 'password' => 'lemah', 'roles' => [$role->id],
        ])->assertSessionHasErrors('password');

        $this->post('/admin/users', [
            'name' => 'Baru', 'email' => 'BARU@Example.com', 'password' => 'KataSandi#Kuat2026', 'roles' => [$role->id], 'is_active' => 1, 'must_change_password' => 1,
        ])->assertRedirect('/admin/users');

        $user = User::query()->where('email', 'baru@example.com')->firstOrFail();
        $this->assertTrue($user->must_change_password);
        $this->assertTrue(Hash::check('KataSandi#Kuat2026', $user->password));
        $hash = $user->password;

        $this->put("/admin/users/{$user->id}", ['name' => 'Nama Lain', 'email' => 'baru@example.com', 'roles' => [$role->id], 'is_active' => 0, 'password' => ''])
            ->assertSessionHasNoErrors();

        $user->refresh();
        $this->assertSame($hash, $user->password);
        $this->assertFalse($user->is_active);

        $this->from('/admin/users/create')->post('/admin/users', ['name' => 'Dobel', 'email' => 'baru@example.com', 'password' => 'KataSandi#Kuat2026'])->assertSessionHasErrors('email');

        $this->delete("/admin/users/{$user->id}")->assertRedirect('/admin/users');
        $this->assertModelMissing($user);
    }

    public function test_deleting_a_user_keeps_their_posts(): void
    {
        $author = $this->userWithRole('author');
        $post = $this->makePost([], $author);

        $this->delete("/admin/users/{$author->id}")->assertRedirect();

        $this->assertNull($post->fresh()->author_id);
    }

    public function test_settings_update_is_validated_and_shared_with_every_page(): void
    {
        $this->from('/admin/settings')->put('/admin/settings', ['site_name' => '', 'posts_per_page' => 500, 'social_x' => 'javascript:alert(1)'])
            ->assertSessionHasErrors(['site_name', 'posts_per_page', 'social_x']);

        $this->put('/admin/settings', [
            'site_name' => 'Jurnal Saya', 'site_tagline' => 'Tagline baru', 'site_description' => 'Deskripsi', 'footer_text' => 'Footer',
            'social_github' => 'https://github.com/contoh', 'posts_per_page' => 5,
        ])->assertSessionHasNoErrors();

        $props = $this->get('/')->viewData('page')['props'];
        $this->assertSame('Jurnal Saya', $props['site']['name']);
        $this->assertSame(['github' => 'https://github.com/contoh'], $props['site']['social']);
    }

    public function test_activity_log_records_admin_actions_and_can_be_filtered(): void
    {
        $this->post('/admin/categories', ['name' => 'Tercatat']);
        $this->post('/admin/posts', ['title' => 'Juga tercatat', 'content' => 'x', 'status' => 'draft']);

        $this->assertDatabaseHas('activity_logs', ['event' => 'category.created', 'user_id' => $this->admin->id]);
        $this->get('/admin/activity?event=post')->assertOk()->assertSee('Juga tercatat')->assertDontSee('Tercatat”');
        $this->get('/admin/activity?event=../../etc')->assertOk();
    }

    public function test_every_inertia_component_has_a_matching_page_file(): void
    {
        $components = [];

        foreach (['app/Http/Controllers', 'app/Providers'] as $dir) {
            foreach (new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator(base_path($dir))) as $file) {
                if ($file->isFile() && $file->getExtension() === 'php') {
                    preg_match_all("/(?:Inertia::render|->render)\\(\\s*'([a-z0-9\\/-]+)'/", file_get_contents($file->getPathname()), $m);
                    $components = [...$components, ...$m[1]];
                }
            }
        }

        $components[] = 'error';
        $this->assertNotEmpty($components);

        foreach (array_unique($components) as $component) {
            $this->assertFileExists(resource_path("js/pages/{$component}.tsx"), "Halaman Inertia hilang: {$component}");
        }
    }
}
