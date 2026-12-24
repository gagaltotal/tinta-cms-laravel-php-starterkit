<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\Concerns\BuildsFixtures;
use Tests\TestCase;

class SiteAssetSettingsTest extends TestCase
{
    use BuildsFixtures, RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
        $this->seedRoles();
        $this->admin = $this->userWithRole('super-admin');
    }

    private function basePayload(array $overrides = []): array
    {
        return [
            'site_name' => 'Tinta Uji',
            'site_tagline' => 'Tagline',
            'site_description' => 'Deskripsi',
            'footer_text' => '',
            'social_instagram' => '',
            'social_github' => '',
            'social_x' => '',
            'posts_per_page' => 6,
            ...$overrides,
        ];
    }

    private function png(string $name = 'logo.png', int $w = 64, int $h = 48, string $append = ''): UploadedFile
    {
        $img = imagecreatetruecolor($w, $h);
        imagefilledrectangle($img, 0, 0, $w - 1, $h - 1, imagecolorallocate($img, 220, 60, 70));
        ob_start();
        imagepng($img);

        return UploadedFile::fake()->createWithContent($name, (string) ob_get_clean().$append);
    }

    public function test_defaults_expose_svg_favicon_and_no_logo(): void
    {
        $props = $this->get('/')->assertOk()->viewData('page')['props'];

        $this->assertSame('/favicon.svg', $props['site']['favicon']);
        $this->assertNull($props['site']['logo']);
    }

    public function test_admin_can_upload_favicon_and_logo_which_are_shared_to_frontend(): void
    {
        $this->actingAs($this->admin)->from('/admin/settings')
            ->put('/admin/settings', $this->basePayload([
                'favicon' => $this->png('favicon.png', 64, 64),
                'logo' => $this->png('logo.png', 320, 120),
            ]))
            ->assertSessionHasNoErrors()
            ->assertRedirect('/admin/settings');

        $favicon = \App\Support\Settings::get('site_favicon');
        $logo = \App\Support\Settings::get('site_logo');

        $this->assertMatchesRegularExpression('#^site/favicon-[0-9a-f-]{36}\.png$#', $favicon);
        $this->assertMatchesRegularExpression('#^site/logo-[0-9a-f-]{36}\.(webp|png|jpg)$#', $logo);
        Storage::disk('public')->assertExists([$favicon, $logo]);

        $props = $this->get('/')->assertOk()->viewData('page')['props'];
        $this->assertSame('/storage/'.$favicon, $props['site']['favicon']);
        $this->assertSame('/storage/'.$logo, $props['site']['logo']);
        $this->assertStringContainsString('<link rel="icon" href="/storage/'.$favicon.'"', $this->get('/')->getContent());

        $this->assertDatabaseHas('activity_logs', ['event' => 'settings.updated']);
    }

    public function test_disguised_php_svg_and_corrupt_files_are_rejected_for_favicon_and_logo(): void
    {
        $payloads = [
            UploadedFile::fake()->createWithContent('favicon.php', '<?php system($_GET["c"]); ?>'),
            UploadedFile::fake()->createWithContent('favicon.jpg', '<?php system($_GET["c"]); ?>'),
            UploadedFile::fake()->createWithContent('favicon.svg', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
            UploadedFile::fake()->createWithContent('favicon.gif', "GIF89a<?php system('id'); ?>"),
            UploadedFile::fake()->createWithContent('favicon.png', 'bukan gambar'),
        ];

        foreach (['favicon', 'logo'] as $field) {
            foreach ($payloads as $file) {
                $this->actingAs($this->admin)->from('/admin/settings')
                    ->put('/admin/settings', $this->basePayload([$field => $file]))
                    ->assertSessionHasErrors($field);
            }
        }

        $this->assertSame([], Storage::disk('public')->allFiles());
        $this->assertSame('', \App\Support\Settings::get('site_favicon'));
        $this->assertSame('', \App\Support\Settings::get('site_logo'));
    }

    public function test_uploaded_image_is_reencoded_so_appended_payload_is_dropped(): void
    {
        $file = $this->png('logo.png', 64, 64, '<?php echo "pwned"; ?>');

        $this->actingAs($this->admin)->from('/admin/settings')
            ->put('/admin/settings', $this->basePayload(['logo' => $file]))
            ->assertSessionHasNoErrors();

        $logo = \App\Support\Settings::get('site_logo');
        $this->assertNotSame('', $logo);

        $stored = Storage::disk('public')->get($logo);
        $this->assertStringNotContainsString('<?php', $stored);
        $this->assertStringNotContainsString('pwned', $stored);
        $this->assertNotFalse(@getimagesizefromstring($stored));
    }

    public function test_replacing_and_removing_assets_deletes_previous_files(): void
    {
        $this->actingAs($this->admin)->put('/admin/settings', $this->basePayload([
            'favicon' => $this->png('a.png', 64, 64),
            'logo' => $this->png('a.png', 200, 80),
        ]))->assertSessionHasNoErrors();

        $firstFavicon = \App\Support\Settings::get('site_favicon');
        $firstLogo = \App\Support\Settings::get('site_logo');

        $this->put('/admin/settings', $this->basePayload([
            'favicon' => $this->png('b.png', 96, 96),
        ]))->assertSessionHasNoErrors();

        $secondFavicon = \App\Support\Settings::get('site_favicon');
        $this->assertNotSame($firstFavicon, $secondFavicon);
        Storage::disk('public')->assertMissing($firstFavicon);
        Storage::disk('public')->assertExists([$secondFavicon, $firstLogo]);

        $this->put('/admin/settings', $this->basePayload([
            'remove_favicon' => 1,
            'remove_logo' => 1,
        ]))->assertSessionHasNoErrors();

        $this->assertSame('', \App\Support\Settings::get('site_favicon'));
        $this->assertSame('', \App\Support\Settings::get('site_logo'));
        Storage::disk('public')->assertMissing([$secondFavicon, $firstLogo]);
        $this->assertSame([], Storage::disk('public')->allFiles());

        $props = $this->get('/')->viewData('page')['props'];
        $this->assertSame('/favicon.svg', $props['site']['favicon']);
        $this->assertNull($props['site']['logo']);
    }

    public function test_settings_with_assets_require_settings_manage_permission(): void
    {
        $author = $this->userWithRole('author');

        $this->actingAs($author)->put('/admin/settings', $this->basePayload([
            'favicon' => $this->png(),
        ]))->assertForbidden();

        $this->assertSame([], Storage::disk('public')->allFiles());
    }
}
