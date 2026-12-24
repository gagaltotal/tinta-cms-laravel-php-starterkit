<?php

namespace Tests\Feature;

use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;
use Tests\Concerns\BuildsFixtures;
use Tests\TestCase;

class PermissionManagementTest extends TestCase
{
    use BuildsFixtures, RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seedRoles();
        $this->admin = $this->userWithRole('super-admin');
    }

    private function payload(array $overrides = []): array
    {
        return ['name' => 'laporan.view', 'label' => 'Melihat laporan', 'group' => 'Laporan', ...$overrides];
    }

    public function test_super_admin_can_create_a_custom_permission_that_immediately_works(): void
    {
        $this->actingAs($this->admin)
            ->post('/admin/permissions', $this->payload())
            ->assertSessionHasNoErrors();

        $permission = Permission::query()->where('name', 'laporan.view')->firstOrFail();
        $this->assertSame('Melihat laporan', $permission->label);
        $this->assertSame('Laporan', $permission->group);
        $this->assertFalse($permission->isSystem());
        $this->assertContains('laporan.view', Permission::names());
        $this->assertDatabaseHas('activity_logs', ['event' => 'permission.created', 'user_id' => $this->admin->id]);

        // Izin kustom langsung tampil di katalog formulir peran.
        $props = $this->get('/admin/roles/create')->assertOk()->viewData('page')['props'];
        $groups = collect($props['catalog'])->keyBy('group');
        $this->assertTrue(collect($groups['Laporan']['items'])->contains(fn ($i) => $i['name'] === 'laporan.view'));

        // Dapat diberikan ke peran baru dan berlaku lewat Gate tanpa restart.
        $this->post('/admin/roles', [
            'name' => 'auditor', 'label' => 'Auditor', 'permissions' => ['dashboard.view', 'laporan.view'],
        ])->assertSessionHasNoErrors();

        $role = Role::query()->where('name', 'auditor')->firstOrFail();
        $user = $this->userWithRole($role->name);
        $other = $this->userWithPermissions(['dashboard.view']);

        $this->assertTrue(Gate::forUser($user)->allows('laporan.view'));
        $this->assertFalse(Gate::forUser($other)->allows('laporan.view'));
    }

    public function test_permission_can_be_updated_without_changing_its_code(): void
    {
        $permission = Permission::query()->create(['name' => 'laporan.view', 'label' => 'Lama', 'group' => 'Laporan']);

        $this->actingAs($this->admin)->from('/admin/permissions')
            ->put("/admin/permissions/{$permission->id}", ['label' => 'Baru', 'group' => 'Statistik'])
            ->assertSessionHasNoErrors();

        $permission->refresh();
        $this->assertSame('Baru', $permission->label);
        $this->assertSame('Statistik', $permission->group);
        $this->assertSame('laporan.view', $permission->name);

        // Kode izin tidak boleh diubah setelah dibuat.
        $this->from('/admin/permissions')
            ->put("/admin/permissions/{$permission->id}", ['name' => 'laporan.hapus', 'label' => 'Baru', 'group' => 'Statistik'])
            ->assertSessionHasErrors('name');

        $this->assertSame('laporan.view', $permission->fresh()->name);
        $this->assertDatabaseHas('activity_logs', ['event' => 'permission.updated']);
    }

    public function test_system_permissions_cannot_be_deleted_but_custom_ones_can(): void
    {
        $system = Permission::query()->where('name', 'dashboard.view')->firstOrFail();
        $this->actingAs($this->admin)->delete("/admin/permissions/{$system->id}")->assertForbidden();
        $this->assertModelExists($system);

        $custom = Permission::query()->create(['name' => 'laporan.view', 'label' => 'Melihat laporan', 'group' => 'Laporan']);
        $role = Role::query()->where('name', 'editor')->firstOrFail();
        $role->permissions()->attach($custom);

        $this->delete("/admin/permissions/{$custom->id}")->assertRedirect();
        $this->assertDatabaseMissing('permissions', ['id' => $custom->id]);
        $this->assertDatabaseMissing('permission_role', ['permission_id' => $custom->id]);
        $this->assertDatabaseHas('activity_logs', ['event' => 'permission.deleted']);
    }

    public function test_permission_validation_rejects_bad_names_and_duplicates(): void
    {
        $this->actingAs($this->admin)->post('/admin/permissions', [
            'name' => 'Huruf Besar', 'label' => 'x', 'group' => 'x',
        ])->assertSessionHasErrors('name');

        $this->post('/admin/permissions', $this->payload(['name' => 'tanpagrup']))->assertSessionHasErrors('name');
        $this->post('/admin/permissions', $this->payload(['name' => 'dashboard.view']))->assertSessionHasErrors('name');

        $this->post('/admin/permissions', $this->payload())->assertSessionHasNoErrors();
        $this->post('/admin/permissions', $this->payload(['label' => 'Duplikat']))->assertSessionHasErrors('name');

        $this->assertSame(1, Permission::query()->where('name', 'laporan.view')->count());
    }

    public function test_permission_management_requires_roles_manage_permission(): void
    {
        $author = $this->userWithRole('author');
        $permission = Permission::query()->create(['name' => 'laporan.view', 'label' => 'Melihat laporan', 'group' => 'Laporan']);

        $this->actingAs($author)->get('/admin/permissions')->assertForbidden();
        $this->post('/admin/permissions', $this->payload())->assertForbidden();
        $this->put("/admin/permissions/{$permission->id}", $this->payload())->assertForbidden();
        $this->delete("/admin/permissions/{$permission->id}")->assertForbidden();

        $this->assertSame(1, Permission::query()->where('name', 'laporan.view')->count());
    }
}
