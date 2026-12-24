<?php

namespace Tests\Concerns;

use App\Enums\PostStatus;
use App\Models\Category;
use App\Models\Permission;
use App\Models\Post;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;

trait BuildsFixtures
{
    protected function seedRoles(): void
    {
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    protected function userWithRole(string $role, array $attributes = []): User
    {
        $user = User::factory()->create($attributes);
        $user->roles()->attach(Role::query()->where('name', $role)->firstOrFail());

        // Muat ulang agar semua kolom (default database) terisi, seperti pengguna sungguhan dari DB.
        return $user->fresh();
    }

    /** @param  array<int, string>  $permissions */
    protected function userWithPermissions(array $permissions, array $attributes = []): User
    {
        $role = new Role;
        $role->fill(['name' => 'custom-'.uniqid(), 'label' => 'Kustom']);
        $role->save();
        $role->permissions()->sync(Permission::query()->whereIn('name', $permissions)->pluck('id'));

        $user = User::factory()->create($attributes);
        $user->roles()->attach($role);

        return $user->fresh();
    }

    protected function makePost(array $attributes = [], ?User $author = null, PostStatus $status = PostStatus::Published): Post
    {
        $post = new Post;
        $post->fill([
            'title' => $attributes['title'] ?? 'Tulisan contoh '.uniqid(),
            'excerpt' => $attributes['excerpt'] ?? 'Ringkasan contoh.',
            'content' => $attributes['content'] ?? "Isi tulisan.\n\n## Bagian satu\n\nTeks.",
            'category_id' => $attributes['category_id'] ?? null,
        ]);
        $post->author_id = $author?->id;
        $post->status = $status;
        $post->published_at = $attributes['published_at'] ?? ($status === PostStatus::Published ? now()->subHour() : null);
        $post->save();

        return $post;
    }

    protected function makeCategory(string $name = 'Umum'): Category
    {
        $category = new Category;
        $category->fill(['name' => $name])->save();

        return $category;
    }
}
