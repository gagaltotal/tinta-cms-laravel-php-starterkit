<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Facades\Gate;
use Throwable;

#[Fillable(['name', 'label', 'group'])]
class Permission extends Model
{
    protected static function booted(): void
    {
        // Izin kustom yang baru dibuat lewat panel admin langsung bisa dipakai Gate::allows/can.
        static::created(function (self $permission) {
            $name = $permission->name;

            if (! Gate::has($name)) {
                Gate::define($name, fn (User $user) => $user->hasPermission($name));
            }
        });
    }

    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class);
    }

    /** Izin bawaan berasal dari config/cms.php dan tidak boleh dihapus. */
    public function isSystem(): bool
    {
        return in_array($this->name, self::systemNames(), true);
    }

    /** @return array<int, string> nama izin bawaan dari config */
    public static function systemNames(): array
    {
        $names = [];

        foreach ((array) config('cms.permissions', []) as $items) {
            foreach (array_keys((array) $items) as $name) {
                $names[] = $name;
            }
        }

        return array_values(array_unique($names));
    }

    /**
     * Gabungan katalog bawaan dan izin kustom yang tersimpan di database.
     * Aman dipanggil sebelum migrasi (mis. saat boot provider): bila tabel
     * belum ada, katalog bawaan dari config tetap dipakai.
     *
     * @return array<string, array<string, string>> grup => [nama => label]
     */
    public static function catalog(): array
    {
        $catalog = [];

        foreach ((array) config('cms.permissions', []) as $group => $items) {
            foreach ((array) $items as $name => $label) {
                $catalog[$group][$name] = $label;
            }
        }

        foreach (self::stored() as $permission) {
            $catalog[$permission->group][$permission->name] = $permission->label;
        }

        return $catalog;
    }

    /** @return array<int, string> */
    public static function names(): array
    {
        $names = [];

        foreach (self::catalog() as $items) {
            foreach (array_keys($items) as $name) {
                $names[] = $name;
            }
        }

        return array_values(array_unique($names));
    }

    /** @return \Illuminate\Support\Collection<int, Permission> */
    private static function stored()
    {
        try {
            return self::query()->orderBy('id')->get(['name', 'label', 'group']);
        } catch (Throwable) {
            return collect();
        }
    }
}
