<?php

namespace Tests\Feature;

use App\Enums\PostStatus;
use App\Models\Post;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\BuildsFixtures;
use Tests\TestCase;

class ApiPostListTest extends TestCase
{
    use BuildsFixtures, RefreshDatabase;

    public function test_posts_endpoint_returns_paginated_envelope_and_safe_fields(): void
    {
        $category = $this->makeCategory('Teknologi');
        $post = $this->makePost(['title' => 'Tulisan terbit', 'category_id' => $category->id]);

        $response = $this->getJson('/api/posts')->assertOk();

        $response->assertJsonStructure([
            'data' => [['id', 'title', 'slug', 'url', 'excerpt', 'cover', 'category', 'author', 'published_at', 'reading_time']],
            'meta' => ['current_page', 'last_page', 'total', 'from', 'to', 'per_page', 'prev_url', 'next_url', 'pages'],
        ]);

        $response->assertJsonPath('meta.total', 1)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('data.0.title', 'Tulisan terbit')
            ->assertJsonPath('data.0.id', $post->id);

        // Kolom internal dan isi mentah tidak ikut dikirim.
        $data = $response->json('data.0');
        $this->assertArrayNotHasKey('content', $data);
        $this->assertArrayNotHasKey('status', $data);
        $this->assertArrayNotHasKey('status_label', $data);
        $this->assertArrayNotHasKey('author_id', $data);
        $this->assertArrayNotHasKey('views_count', $data);
    }

    public function test_only_published_posts_are_exposed(): void
    {
        $this->makePost(['title' => 'Terbit']);
        $this->makePost(['title' => 'Draf'], status: PostStatus::Draft);
        $this->makePost(['title' => 'Arsip'], status: PostStatus::Archived);
        $this->makePost(['title' => 'Terjadwal', 'published_at' => now()->addDay()]);

        $this->getJson('/api/posts')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.title', 'Terbit');
    }

    public function test_pagination_uses_page_and_whitelisted_per_page(): void
    {
        foreach (range(1, 15) as $i) {
            $this->makePost(['title' => "Tulisan {$i}", 'published_at' => now()->subMinutes($i)]);
        }

        $first = $this->getJson('/api/posts?per_page=10')->assertOk();
        $this->assertCount(10, $first->json('data'));
        $first->assertJsonPath('meta.last_page', 2)
            ->assertJsonPath('meta.current_page', 1);

        $second = $this->getJson('/api/posts?per_page=10&page=2')->assertOk();
        $this->assertCount(5, $second->json('data'));
        $second->assertJsonPath('meta.current_page', 2)
            ->assertJsonPath('meta.from', 11)
            ->assertJsonPath('meta.to', 15);

        // per_page di luar daftar resmi ditolak.
        $this->getJson('/api/posts?per_page=999')->assertStatus(422)->assertJsonValidationErrors('per_page');
        $this->getJson('/api/posts?per_page=10.5')->assertStatus(422);
        $this->getJson('/api/posts?page=0')->assertStatus(422)->assertJsonValidationErrors('page');
        $this->getJson('/api/posts?page=999999')->assertStatus(422)->assertJsonValidationErrors('page');
    }

    public function test_search_and_category_filters_work(): void
    {
        $tech = $this->makeCategory('Teknologi');
        $this->makePost(['title' => 'Belajar Laravel', 'category_id' => $tech->id]);
        $this->makePost(['title' => 'Resep masakan']);

        $this->getJson('/api/posts?q=Laravel')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.title', 'Belajar Laravel');

        $this->getJson('/api/posts?category=teknologi')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.title', 'Belajar Laravel');

        // Karakter wildcard LIKE tidak boleh memengaruhi hasil pencarian.
        $this->getJson('/api/posts?q=%25')->assertOk()->assertJsonPath('meta.total', 0);
    }

    public function test_unknown_and_malformed_parameters_are_rejected(): void
    {
        $this->makePost();

        $this->getJson('/api/posts?unknown=1')
            ->assertStatus(422)
            ->assertJsonValidationErrors('unknown');

        $this->getJson('/api/posts?q[]=a&q[]=b')->assertStatus(422);
        $this->getJson('/api/posts?category=../etc/passwd')->assertStatus(422)->assertJsonValidationErrors('category');
        $this->getJson('/api/posts?q='.str_repeat('a', 101))->assertStatus(422)->assertJsonValidationErrors('q');
        $this->getJson('/api/posts?q='.rawurlencode("a\x00b"))->assertStatus(422);
    }

    public function test_validation_errors_are_json_even_without_accept_header(): void
    {
        $response = $this->get('/api/posts?per_page=999');

        $response->assertStatus(422)
            ->assertHeader('Content-Type', 'application/json');

        $this->assertIsArray($response->json('errors'));
    }

    public function test_api_responses_are_not_cached_and_carry_security_headers(): void
    {
        $this->makePost();

        $response = $this->getJson('/api/posts')->assertOk();

        $this->assertStringContainsString('no-store', $response->headers->get('Cache-Control'));
        $this->assertStringContainsString('private', $response->headers->get('Cache-Control'));
        $response->assertHeader('X-Robots-Tag', 'noindex, nofollow');
        $response->assertHeader('X-Content-Type-Options', 'nosniff');
        $response->assertHeader('X-Frame-Options', 'DENY');

        // Tanpa sesi: API tidak menanam cookie apa pun.
        $this->assertSame([], $response->headers->getCookies());
    }

    public function test_unknown_api_endpoint_and_wrong_method_return_json_errors(): void
    {
        $this->getJson('/api/tidak-ada')
            ->assertNotFound()
            ->assertJsonStructure(['message']);

        $this->get('/api/tidak-ada')
            ->assertNotFound()
            ->assertHeader('Content-Type', 'application/json');

        $this->postJson('/api/posts')
            ->assertStatus(405)
            ->assertJsonStructure(['message']);
    }

    public function test_cors_denies_unknown_origins_and_allows_configured_ones(): void
    {
        $this->makePost();

        $denied = $this->withHeaders(['Origin' => 'https://evil.example'])->getJson('/api/posts')->assertOk();
        $this->assertFalse($denied->headers->has('Access-Control-Allow-Origin'));

        config(['cors.allowed_origins' => ['https://aplikasi.example']]);

        $allowed = $this->withHeaders(['Origin' => 'https://aplikasi.example'])->getJson('/api/posts')->assertOk();
        $allowed->assertHeader('Access-Control-Allow-Origin', 'https://aplikasi.example');
    }

    public function test_rate_limit_returns_json_429_with_retry_after(): void
    {
        config(['api.rate_limit.per_minute' => 2]);
        $this->makePost();

        $this->getJson('/api/posts')->assertOk();
        $this->getJson('/api/posts')->assertOk();

        $this->getJson('/api/posts')
            ->assertStatus(429)
            ->assertHeader('Retry-After')
            ->assertJsonPath('message', 'Terlalu banyak permintaan. Silakan coba lagi nanti.');
    }
}
