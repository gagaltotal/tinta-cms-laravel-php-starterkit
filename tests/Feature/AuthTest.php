<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\Concerns\BuildsFixtures;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use BuildsFixtures, RefreshDatabase;

    private const PASSWORD = 'Tinta#Admin2026';

    protected function setUp(): void
    {
        parent::setUp();
        $this->seedRoles();
    }

    private function admin(array $attributes = []): User
    {
        return $this->userWithRole('super-admin', ['password' => Hash::make(self::PASSWORD), ...$attributes]);
    }

    public function test_guests_are_redirected_to_login_for_every_admin_page(): void
    {
        foreach (['/admin', '/admin/posts', '/admin/users', '/admin/media', '/admin/settings', '/admin/profile'] as $path) {
            $this->get($path)->assertRedirect('/login');
        }

        $this->post('/admin/posts', [])->assertRedirect('/login');
        $this->post('/admin/preview', [])->assertRedirect('/login');
    }

    public function test_user_can_log_in_and_log_out(): void
    {
        $user = $this->admin();

        $this->post('/login', ['email' => $user->email, 'password' => self::PASSWORD])->assertRedirect('/admin');
        $this->assertAuthenticatedAs($user);
        $this->assertNotNull($user->fresh()->last_login_at);
        $this->assertDatabaseHas('activity_logs', ['event' => 'auth.login', 'user_id' => $user->id]);

        $this->post('/logout')->assertRedirect('/');
        $this->assertGuest();
    }

    public function test_email_is_case_insensitive_and_trimmed(): void
    {
        $user = $this->admin();

        $this->post('/login', ['email' => '  '.strtoupper($user->email).' ', 'password' => self::PASSWORD])->assertRedirect('/admin');
        $this->assertAuthenticatedAs($user);
    }

    public function test_failed_login_gives_the_same_generic_message_for_unknown_and_wrong_password(): void
    {
        $user = $this->admin();

        $wrongPassword = $this->from('/login')->post('/login', ['email' => $user->email, 'password' => 'Salah#12345678']);
        $unknownEmail = $this->from('/login')->post('/login', ['email' => 'tidak-ada@example.com', 'password' => 'Salah#12345678']);

        $wrongPassword->assertRedirect('/login')->assertSessionHasErrors('email');
        $unknownEmail->assertRedirect('/login')->assertSessionHasErrors('email');
        $this->assertSame(
            session('errors')->get('email'),
            $wrongPassword->baseResponse->getSession()->get('errors')->get('email'),
        );
        $this->assertGuest();
        $this->assertDatabaseHas('activity_logs', ['event' => 'auth.failed']);
    }

    public function test_deactivated_accounts_cannot_log_in_and_lose_existing_sessions(): void
    {
        $inactive = $this->admin(['is_active' => false]);

        $this->from('/login')->post('/login', ['email' => $inactive->email, 'password' => self::PASSWORD])->assertSessionHasErrors('email');
        $this->assertGuest();

        $active = $this->admin();
        $this->actingAs($active)->get('/admin')->assertOk();
        $active->forceFill(['is_active' => false])->save();
        $this->get('/admin')->assertRedirect('/login');
        $this->assertGuest();
    }

    public function test_login_is_rate_limited(): void
    {
        $user = $this->admin();

        for ($i = 0; $i < 5; $i++) {
            $this->from('/login')->post('/login', ['email' => $user->email, 'password' => 'Salah#12345678']);
        }

        $response = $this->from('/login')->post('/login', ['email' => $user->email, 'password' => self::PASSWORD]);

        $response->assertSessionHasErrors('email');
        $this->assertStringContainsString('Terlalu banyak', session('errors')->first('email'));
        $this->assertGuest();
    }

    public function test_reset_link_response_shows_danger_message_for_unknown_email(): void
    {
        Notification::fake();
        $user = $this->admin();

        $known = $this->from('/forgot-password')->post('/forgot-password', ['email' => $user->email]);
        $known->assertSessionHas('status', __('passwords.sent'));

        $unknown = $this->from('/forgot-password')->post('/forgot-password', ['email' => 'hantu@example.com']);
        $unknown->assertSessionHas('status', __('passwords.user'));
        $unknown->assertSessionHas('statusVariant', 'danger');

        Notification::assertSentTo($user, ResetPassword::class);
        Notification::assertCount(1);
    }

    public function test_forgot_password_is_throttled_to_one_request_per_minute(): void
    {
        Notification::fake();
        $user = $this->admin();

        $this->from('/forgot-password')->post('/forgot-password', ['email' => $user->email])
            ->assertSessionHas('status', __('passwords.sent'));

        $second = $this->from('/forgot-password')->post('/forgot-password', ['email' => $user->email]);

        $second->assertSessionHas('status', __('passwords.throttled'));
        $second->assertSessionHas('statusVariant', 'danger');
        Notification::assertCount(1);
    }

    public function test_password_can_be_reset_with_a_valid_token_and_must_meet_policy(): void
    {
        Notification::fake();
        $user = $this->admin();
        $this->post('/forgot-password', ['email' => $user->email]);

        $token = null;
        Notification::assertSentTo($user, ResetPassword::class, function ($notification) use (&$token) {
            $token = $notification->token;

            return true;
        });

        $this->from('/reset-password/'.$token)->post('/reset-password', [
            'token' => $token, 'email' => $user->email, 'password' => 'lemah', 'password_confirmation' => 'lemah',
        ])->assertSessionHasErrors('password');

        $this->post('/reset-password', [
            'token' => $token, 'email' => $user->email, 'password' => 'KataSandi#Baru2026', 'password_confirmation' => 'KataSandi#Baru2026',
        ])->assertRedirect('/login');

        $this->assertTrue(Hash::check('KataSandi#Baru2026', $user->fresh()->password));
    }

    public function test_accounts_flagged_for_password_change_are_confined_to_the_profile(): void
    {
        $user = $this->admin(['must_change_password' => true]);

        $this->actingAs($user)->get('/admin')->assertRedirect('/admin/profile');
        $this->get('/admin/posts')->assertRedirect('/admin/profile');
        $this->get('/admin/profile')->assertOk();

        $this->put('/admin/profile/password', [
            'current_password' => self::PASSWORD,
            'password' => 'KataSandi#Baru2026',
            'password_confirmation' => 'KataSandi#Baru2026',
        ])->assertSessionHasNoErrors();

        $this->assertFalse($user->fresh()->must_change_password);
        $this->get('/admin')->assertOk();
    }

    public function test_changing_email_requires_the_current_password(): void
    {
        $user = $this->admin();

        $this->actingAs($user)->from('/admin/profile')->put('/admin/profile', [
            'name' => 'Nama Baru', 'email' => 'baru@example.com',
        ])->assertSessionHasErrorsIn('profile', 'current_password');

        $this->put('/admin/profile', [
            'name' => 'Nama Baru', 'email' => 'baru@example.com', 'current_password' => self::PASSWORD,
        ])->assertSessionHasNoErrors();

        $this->assertSame('baru@example.com', $user->fresh()->email);
    }

    public function test_profile_update_cannot_escalate_privileges_through_extra_fields(): void
    {
        $author = $this->userWithRole('author', ['password' => Hash::make(self::PASSWORD)]);

        $this->actingAs($author)->put('/admin/profile', [
            'name' => 'Penulis', 'email' => $author->email,
            'is_active' => 0, 'must_change_password' => 1, 'roles' => [1], 'role_id' => 1, 'password' => 'X', 'id' => 999,
        ])->assertSessionHasNoErrors();

        $fresh = $author->fresh();
        $this->assertTrue($fresh->is_active);
        $this->assertFalse($fresh->must_change_password);
        $this->assertSame($author->id, $fresh->id);
        $this->assertFalse($fresh->isSuperAdmin());
        $this->assertTrue(Hash::check(self::PASSWORD, $fresh->password));
    }

    public function test_two_factor_login_requires_the_challenge(): void
    {
        $user = $this->admin();
        $user->forceFill([
            'two_factor_secret' => encrypt('JBSWY3DPEHPK3PXP'),
            'two_factor_recovery_codes' => encrypt(json_encode(['kode-pulih-1'])),
            'two_factor_confirmed_at' => now(),
        ])->save();

        $this->post('/login', ['email' => $user->email, 'password' => self::PASSWORD])->assertRedirect('/two-factor-challenge');
        $this->assertGuest();

        $this->post('/two-factor-challenge', ['recovery_code' => 'kode-pulih-1'])->assertRedirect('/admin');
        $this->assertAuthenticatedAs($user);
    }

    public function test_login_events_are_audited(): void
    {
        $user = $this->admin();
        $this->post('/login', ['email' => $user->email, 'password' => self::PASSWORD]);

        $this->assertSame(1, ActivityLog::query()->where('event', 'auth.login')->count());
        $this->assertNotNull(ActivityLog::query()->where('event', 'auth.login')->first()->user_id);
    }
}
