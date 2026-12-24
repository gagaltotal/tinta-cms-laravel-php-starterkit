<?php

namespace App\Policies;

use App\Models\Media;
use App\Models\User;

class MediaPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('media.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('media.upload');
    }

    public function update(User $user, Media $media): bool
    {
        return $user->hasPermission('media.upload')
            && ($media->uploader_id === $user->getKey() || $user->hasPermission('media.delete'));
    }

    public function delete(User $user, Media $media): bool
    {
        return $user->hasPermission('media.delete')
            || ($user->hasPermission('media.upload') && $media->uploader_id === $user->getKey());
    }
}
