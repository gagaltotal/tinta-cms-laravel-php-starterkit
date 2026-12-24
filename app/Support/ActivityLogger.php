<?php

namespace App\Support;

use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Throwable;

final class ActivityLogger
{
    /** @param array<string, mixed> $properties */
    public static function log(string $event, string $description, ?Model $subject = null, array $properties = [], ?User $actor = null): void
    {
        try {
            $request = app()->runningInConsole() ? null : request();

            ActivityLog::query()->create([
                'user_id' => ($actor ?? Auth::user())?->getKey(),
                'event' => $event,
                'description' => Str::limit($description, 250, ''),
                'subject_type' => $subject?->getMorphClass(),
                'subject_id' => $subject?->getKey(),
                'properties' => $properties ?: null,
                'ip_address' => $request?->ip(),
                'user_agent' => $request ? Str::limit((string) $request->userAgent(), 250, '') : null,
            ]);
        } catch (Throwable $e) {
            // Log aktivitas tidak boleh menggagalkan permintaan pengguna.
            report($e);
        }
    }
}
