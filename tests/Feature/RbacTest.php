<?php

namespace Tests\Feature;

use App\Enums\PostStatus;
use App\Models\Permission;
use App\Models\Post;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\BuildsFixtures;
use Tests\TestCase;

class RbacTest extends TestCase
{
    use BuildsFixtures, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seedRoles();
    }

    private function payload(array $overrides = []): array
    {
        return ['title' => 'Judul uji', 'content' => 'Isi uji.', 'status' => 'draft', ...$overrides];
    }

    public function test_author_cannot_reach_management_areas(): void
    {
        $author = $this->userWithRole('author');

        foreach (['/admin/users', '/admin/roles', '/admin/settings', '/admin/activity', '/admin/categories', '/admin/tags', '/admin/pages'] as $path) {
            $this->actingAs($author)->get($path)->assertForbidden();
        }

        foreach (['/admin', '/admin/posts', '/admin/posts/create', '/admin/media', '/admin/profile'] as $path) {
            $this->actingAs($author)->get($path)->assertOk();
        }
    }

    public function test_user_without_dashboard_permission_is_sent_to_profile(): void
    {
        $user = $this->userWithPermissions(['posts.view']);

        $this->actingAs($user)->get('/admin')->assertRedirect('/admin/profile');
    }

    public function test_author_only_sees_and_touches_their_own_posts(): void
    {
        $author = $this->userWithRole('author');
        $other = $this->userWithRole('author');
        $mine = $this->makePost(['title' => 'Milik saya'], $author);
        $theirs = $this->makePost(['title' => 'Milik orang'], $other);

        $this->actingAs($author)->get('/admin/posts')->assertOk()->assertSee('Milik saya')->assertDontSee('Milik orang');
        $this->get("/admin/posts/{$mine->id}/edit")->assertOk();

        // IDOR: mengganti ID di URL tidak memberi akses.
        $this->get("/admin/posts/{$theirs->id}/edit")->assertForbidden();
        $this->put("/admin/posts/{$theirs->id}", $this->payload())->assertForbidden();
        $this->delete("/admin/posts/{$theirs->id}")->assertForbidden();
        $this->assertModelExists($theirs);
    }

    public function test_author_cannot_publish_or_feature_by_tampering_with_the_form(): void
    {
        $author = $this->userWithRole('author');

        $this->actingAs($author)->from('/admin/posts/create')
            ->post('/admin/posts', $this->payload(['status' => 'published']))
            ->assertSessionHasErrors('status');
        $this->assertSame(0, Post::query()->count());

        $this->post('/admin/posts', $this->payload(['featured' => 1, 'status' => 'draft']))->assertRedirect();

        $post = Post::query()->firstOrFail();
        $this->assertSame(PostStatus::Draft, $post->status);
        $this->assertFalse($post->featured);
        $this->assertSame($author->id, $post->author_id);
    }

    public function test_author_cannot_change_the_status_of_an_existing_post(): void
    {
        $author = $this->userWithRole('author');
        $post = $this->makePost([], $author, PostStatus::Published);

        $this->actingAs($author)->from("/admin/posts/{$post->id}/edit")
            ->put("/admin/posts/{$post->id}", $this->payload(['status' => 'draft']))
            ->assertSessionHasErrors('status');
        $this->assertSame(PostStatus::Published, $post->fresh()->status);

        // Mengirim status yang sama (tanpa perubahan) tetap diperbolehkan.
        $this->put("/admin/posts/{$post->id}", $this->payload(['status' => 'published', 'title' => 'Judul baru']))->assertSessionHasNoErrors();
        $this->assertSame('Judul baru', $post->fresh()->title);
    }

    public function test_mass_assignment_cannot_set_protected_post_columns(): void
    {
        $author = $this->userWithRole('author');
        $other = $this->userWithRole('author');

        $this->actingAs($author)->post('/admin/posts', $this->payload([
            'author_id' => $other->id, 'views_count' => 9999, 'id' => 12345, 'reading_time' => 99, 'created_at' => '2001-01-01',
        ]))->assertRedirect();

        $post = Post::query()->firstOrFail();
        $this->assertSame($author->id, $post->author_id);
        $this->assertSame(0, $post->views_count);
        $this->assertNotSame(12345, $post->id);
        $this->assertSame(1, $post->reading_time);
    }

    public function test_editor_can_publish_and_edit_everyones_posts(): void
    {
        $editor = $this->userWithRole('editor');
        $author = $this->userWithRole('author');
        $post = $this->makePost([], $author, PostStatus::Draft);

        $this->actingAs($editor)->put("/admin/posts/{$post->id}", $this->payload(['status' => 'published', 'featured' => 1]))
            ->assertSessionHasNoErrors();

        $post->refresh();
        $this->assertSame(PostStatus::Published, $post->status);
        $this->assertTrue($post->featured);
        $this->assertNotNull($post->published_at);
        $this->assertSame($author->id, $post->author_id, 'penulis asli tidak berubah');
    }

    public function test_user_manager_cannot_grant_super_admin_or_touch_super_admins(): void
    {
        $manager = $this->userWithPermissions(['dashboard.view', 'users.view', 'users.create', 'users.update', 'users.delete']);
        $superRole = Role::query()->where('name', 'super-admin')->firstOrFail();
        $super = $this->userWithRole('super-admin');

        // Tidak boleh memberi peran super admin ke akun baru.
        $this->actingAs($manager)->from('/admin/users/create')->post('/admin/users', [
            'name' => 'Calon', 'email' => 'calon@example.com', 'password' => 'KataSandi#Kuat2026', 'roles' => [$superRole->id], 'is_active' => 1,
        ])->assertSessionHasErrors('roles');
        $this->assertDatabaseMissing('users', ['email' => 'calon@example.com']);

        // Tidak boleh menyentuh akun super admin sama sekali.
        $this->get("/admin/users/{$super->id}/edit")->assertForbidden();
        $this->put("/admin/users/{$super->id}", ['name' => 'X', 'email' => 'x@example.com', 'roles' => []])->assertForbidden();
        $this->delete("/admin/users/{$super->id}")->assertForbidden();
        $this->delete("/admin/users/{$super->id}/two-factor")->assertForbidden();
        $this->assertModelExists($super);
    }

    public function test_user_manager_cannot_grant_roles_stronger_than_their_own(): void
    {
        $manager = $this->userWithPermissions(['dashboard.view', 'users.view', 'users.create', 'users.update']);
        $editor = Role::query()->where('name', 'editor')->firstOrFail();

        $this->actingAs($manager)->from('/admin/users/create')->post('/admin/users', [
            'name' => 'Calon', 'email' => 'calon@example.com', 'password' => 'KataSandi#Kuat2026', 'roles' => [$editor->id],
        ])->assertSessionHasErrors('roles');
    }

    public function test_users_cannot_change_their_own_roles_or_active_flag(): void
    {
        $admin = $this->userWithRole('admin');
        $superRole = Role::query()->where('name', 'super-admin')->firstOrFail();

        $this->actingAs($admin)->put("/admin/users/{$admin->id}", [
            'name' => 'Admin Baru', 'email' => $admin->email, 'roles' => [$superRole->id], 'is_active' => 0,
        ])->assertSessionHasNoErrors();

        $fresh = $admin->fresh();
        $this->assertSame('Admin Baru', $fresh->name);
        $this->assertTrue($fresh->is_active);
        $this->assertFalse($fresh->isSuperAdmin());
    }

    public function test_nobody_can_delete_themselves(): void
    {
        $super = $this->userWithRole('super-admin');
        $this->userWithRole('super-admin');

        $this->actingAs($super)->delete("/admin/users/{$super->id}")->assertForbidden();
        $this->assertModelExists($super);
    }

    public function test_default_admin_role_cannot_manage_roles(): void
    {
        $admin = $this->userWithRole('admin');

        $this->actingAs($admin)->get('/admin/roles')->assertForbidden();
        $this->post('/admin/roles', ['name' => 'baru', 'label' => 'Baru'])->assertForbidden();
    }

    public function test_role_manager_cannot_grant_permissions_they_do_not_hold(): void
    {
        $manager = $this->userWithPermissions(['dashboard.view', 'roles.manage', 'posts.view']);

        $this->actingAs($manager)->from('/admin/roles/create')->post('/admin/roles', [
            'name' => 'terlalu-kuat', 'label' => 'Terlalu kuat', 'permissions' => ['posts.view', 'users.delete'],
        ])->assertSessionHasErrors('permissions');
        $this->assertDatabaseMissing('roles', ['name' => 'terlalu-kuat']);

        $this->post('/admin/roles', ['name' => 'pembaca', 'label' => 'Pembaca', 'permissions' => ['posts.view']])->assertRedirect('/admin/roles');
        $role = Role::query()->where('name', 'pembaca')->firstOrFail();
        $this->assertFalse($role->is_system);
        $this->assertSame(['posts.view'], $role->permissions()->pluck('name')->all());
    }

    public function test_super_admin_role_is_immutable_and_system_roles_cannot_be_deleted(): void
    {
        $super = $this->userWithRole('super-admin');
        $superRole = Role::query()->where('name', 'super-admin')->firstOrFail();
        $editorRole = Role::query()->where('name', 'editor')->firstOrFail();

        $this->actingAs($super)->get("/admin/roles/{$superRole->id}/edit")->assertForbidden();
        $this->put("/admin/roles/{$superRole->id}", ['label' => 'Diretas', 'permissions' => []])->assertForbidden();
        $this->delete("/admin/roles/{$editorRole->id}")->assertForbidden();
        $this->assertModelExists($editorRole);

        // Nama peran tidak bisa diubah lewat update.
        $this->put("/admin/roles/{$editorRole->id}", ['name' => 'diganti', 'label' => 'Editor'])->assertSessionHasErrors('name');
    }

    public function test_super_admin_holds_every_permission_even_new_ones(): void
    {
        $super = $this->userWithRole('super-admin');

        foreach (Permission::names() as $permission) {
            $this->assertTrue($super->can($permission), $permission);
        }
    }

    public function test_inactive_users_hold_no_permissions(): void
    {
        $user = $this->userWithRole('super-admin', ['is_active' => false]);

        $this->assertFalse($user->hasPermission('posts.view'));
        $this->assertFalse($user->can('posts.view'));
    }

    public function test_editor_cannot_reset_two_factor_but_admin_can(): void
    {
        $target = $this->userWithRole('author');
        $target->forceFill(['two_factor_secret' => encrypt('x'), 'two_factor_recovery_codes' => encrypt('[]'), 'two_factor_confirmed_at' => now()])->save();

        $this->actingAs($this->userWithRole('editor'))->delete("/admin/users/{$target->id}/two-factor")->assertForbidden();
        $this->assertNotNull($target->fresh()->two_factor_confirmed_at);

        $this->actingAs($this->userWithRole('admin'))->delete("/admin/users/{$target->id}/two-factor")->assertSessionHasNoErrors();
        $this->assertNull($target->fresh()->two_factor_confirmed_at);
    }

    public function test_markdown_preview_requires_content_permissions(): void
    {
        $this->actingAs($this->userWithPermissions(['dashboard.view']))->postJson('/admin/preview', ['content' => '**x**'])->assertForbidden();
        $html = $this->actingAs($this->userWithRole('author'))->postJson('/admin/preview', ['content' => '**x** <script>alert(1)</script>'])
            ->assertOk()->json('html');

        $this->assertStringContainsString('<strong>x</strong>', $html);
        $this->assertStringNotContainsString('<script', $html);
    }

    public function test_numeric_route_constraints_reject_garbage_ids(): void
    {
        $super = $this->userWithRole('super-admin');

        foreach (["/admin/posts/abc/edit", "/admin/users/1%27%20OR%201=1/edit", "/admin/posts/-1/edit", "/admin/media/x"] as $path) {
            $this->actingAs($super)->get($path)->assertNotFound();
        }
    }

    public function test_user_model_does_not_expose_secrets_when_serialized(): void
    {
        $user = $this->userWithRole('author');
        $user->forceFill(['two_factor_secret' => 'RAHASIA', 'two_factor_recovery_codes' => 'KODE'])->save();

        $array = $user->fresh()->toArray();

        foreach (['password', 'remember_token', 'two_factor_secret', 'two_factor_recovery_codes'] as $secret) {
            $this->assertArrayNotHasKey($secret, $array);
        }

        $this->assertStringNotContainsString('RAHASIA', json_encode($array));
    }
}
