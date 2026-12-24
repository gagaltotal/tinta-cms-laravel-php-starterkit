<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Support\Markdown;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\Concerns\BuildsFixtures;
use Tests\TestCase;

class SecurityTest extends TestCase
{
    use BuildsFixtures, RefreshDatabase;

    public function test_security_headers_are_sent_with_a_fresh_nonce_per_request(): void
    {
        $first = $this->get('/');
        $second = $this->get('/');

        foreach (['X-Content-Type-Options' => 'nosniff', 'X-Frame-Options' => 'DENY', 'Referrer-Policy' => 'strict-origin-when-cross-origin'] as $header => $value) {
            $first->assertHeader($header, $value);
        }

        $csp = $first->headers->get('Content-Security-Policy');
        $this->assertStringContainsString("default-src 'self'", $csp);
        $this->assertStringContainsString("object-src 'none'", $csp);
        $this->assertStringContainsString("frame-ancestors 'none'", $csp);
        $this->assertStringNotContainsString("'unsafe-inline'", $csp);
        $this->assertStringNotContainsString("'unsafe-eval'", $csp);

        preg_match("/'nonce-([^']+)'/", $csp, $a);
        preg_match("/'nonce-([^']+)'/", $second->headers->get('Content-Security-Policy'), $b);
        $this->assertNotEmpty($a[1]);
        $this->assertNotSame($a[1], $b[1]);
    }

    public function test_admin_and_login_pages_are_not_cacheable(): void
    {
        $this->seedRoles();
        $admin = $this->userWithRole('super-admin');

        $this->assertStringContainsString('no-store', $this->get('/login')->headers->get('Cache-Control'));
        $this->assertStringContainsString('no-store', $this->actingAs($admin)->get('/admin')->assertOk()->headers->get('Cache-Control'));
    }

    public function test_markdown_strips_scripts_event_handlers_and_unsafe_links(): void
    {
        $html = Markdown::toHtml(<<<'MD'
Halo <script>alert(1)</script> dunia

<img src=x onerror=alert(1)>

<iframe src="https://evil.example"></iframe>

[klik](javascript:alert(1)) dan [aman](https://example.com/halaman)

![gambar](javascript:alert(2))

<a href="javascript:alert(3)" onclick="alert(4)">raw</a>

[data](data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==)
MD);

        $this->assertStringNotContainsString('<script', $html);
        $this->assertStringNotContainsString('<iframe', $html);
        $this->assertStringNotContainsString('onerror', $html);
        $this->assertStringNotContainsString('onclick', $html);
        $this->assertStringNotContainsString('javascript:', $html);
        $this->assertStringNotContainsString('data:text/html', $html);
        $this->assertStringContainsString('href="https://example.com/halaman"', $html);
        $this->assertStringContainsString('noopener', $html);
    }

    public function test_markdown_headings_get_namespaced_ids(): void
    {
        $html = Markdown::toHtml("## Pengantar\n\nIsi");

        $this->assertStringContainsString('id="bagian-pengantar"', $html);
    }

    public function test_post_content_cannot_inject_html_into_the_page_props(): void
    {
        $post = $this->makePost(['content' => "<script>alert(1)</script>\n\nAman"]);

        $this->get("/blog/{$post->slug}")->assertOk()->assertDontSee('<script>alert(1)</script>', false);
    }

    public function test_upload_rejects_disguised_php_and_svg_files(): void
    {
        Storage::fake('public');
        $this->seedRoles();
        $editor = $this->userWithRole('editor');

        $payloads = [
            UploadedFile::fake()->createWithContent('shell.jpg', '<?php system($_GET["c"]); ?>'),
            UploadedFile::fake()->createWithContent('shell.php', '<?php system($_GET["c"]); ?>'),
            UploadedFile::fake()->createWithContent('x.svg', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
            UploadedFile::fake()->createWithContent('poly.jpg', "GIF89a<?php system('id'); ?>"),
        ];

        foreach ($payloads as $file) {
            $this->actingAs($editor)->postJson('/admin/media', ['files' => [$file]])->assertStatus(422);
        }

        $this->assertSame(0, Media::query()->count());
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_valid_image_is_reencoded_and_embedded_payloads_are_dropped(): void
    {
        Storage::fake('public');
        $this->seedRoles();
        $editor = $this->userWithRole('editor');

        $png = $this->pngBytes().'<?php echo "pwned"; ?>';
        $file = UploadedFile::fake()->createWithContent('Foto Liburan (final).png', $png);

        $this->actingAs($editor)->postJson('/admin/media', ['files' => [$file]])->assertCreated();

        $media = Media::query()->firstOrFail();
        $this->assertMatchesRegularExpression('#^media/\d{4}/\d{2}/[0-9a-f-]{36}\.(webp|png|jpg)$#', $media->path);
        $this->assertStringNotContainsString('Foto', $media->path);

        $stored = Storage::disk('public')->get($media->path);
        $this->assertStringNotContainsString('<?php', $stored);
        $this->assertStringNotContainsString('pwned', $stored);
        $this->assertNotFalse(@getimagesizefromstring($stored));
    }

    public function test_upload_requires_permission(): void
    {
        $this->seedRoles();
        $user = $this->userWithPermissions(['dashboard.view']);

        $this->actingAs($user)->postJson('/admin/media', ['files' => [UploadedFile::fake()->image('a.png')]])->assertForbidden();
    }

    private function pngBytes(): string
    {
        $img = imagecreatetruecolor(64, 48);
        imagefilledrectangle($img, 0, 0, 63, 47, imagecolorallocate($img, 200, 40, 90));
        ob_start();
        imagepng($img);

        return (string) ob_get_clean();
    }
}
