<?php

namespace App\Policies;

use App\Models\Post;
use App\Models\User;

class PostPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('posts.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('posts.create');
    }

    public function update(User $user, Post $post): bool
    {
        return $user->hasPermission('posts.update') && $this->owns($user, $post);
    }

    public function delete(User $user, Post $post): bool
    {
        return $user->hasPermission('posts.delete') && $this->owns($user, $post);
    }

    /** Hak menerbitkan, mengarsipkan, dan menandai tulisan sebagai unggulan. */
    public function publish(User $user): bool
    {
        return $user->hasPermission('posts.publish');
    }

    private function owns(User $user, Post $post): bool
    {
        return $post->author_id === $user->getKey() || $user->hasPermission('posts.manage_all');
    }
}
