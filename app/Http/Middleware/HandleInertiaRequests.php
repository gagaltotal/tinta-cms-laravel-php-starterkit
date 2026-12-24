<?php

namespace App\Http\Middleware;

use App\Models\Page;
use App\Models\User;
use App\Support\Settings;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Props yang dibagikan ke semua halaman. Hanya data yang aman ditampilkan:
     * izin dikirim untuk menyembunyikan menu, bukan sebagai penegakan keamanan
     * (penegakan selalu terjadi di server lewat Gate/Policy).
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        return [
            ...parent::share($request),
            'site' => fn () => $this->site(),
            'auth' => [
                'user' => fn () => $user ? $this->userData($user) : null,
            ],
            'status' => fn () => $request->hasSession() ? $request->session()->get('status') : null,
        ];
    }

    /** @return array<string, mixed> */
    private function site(): array
    {
        $s = Settings::all();

        $favicon = (string) ($s['site_favicon'] ?? '');
        $logo = (string) ($s['site_logo'] ?? '');

        return [
            'name' => $s['site_name'],
            'tagline' => $s['site_tagline'],
            'description' => $s['site_description'],
            'footer_text' => $s['footer_text'],
            'favicon' => $favicon !== '' ? '/storage/'.ltrim($favicon, '/') : '/favicon.svg',
            'logo' => $logo !== '' ? '/storage/'.ltrim($logo, '/') : null,
            'social' => array_filter([
                'instagram' => $s['social_instagram'],
                'github' => $s['social_github'],
                'x' => $s['social_x'],
            ]),
            'nav' => Page::query()
                ->published()
                ->where('show_in_nav', true)
                ->orderBy('sort_order')
                ->orderBy('title')
                ->get(['id', 'title', 'slug'])
                ->map(fn (Page $p) => ['title' => $p->title, 'url' => route('page.show', $p->slug, false)])
                ->all(),
        ];
    }

    /** @return array<string, mixed> */
    private function userData(User $user): array
    {
        $user->loadMissing('roles');

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'initials' => $user->initials(),
            'roles' => $user->roles->map(fn ($r) => ['name' => $r->name, 'label' => $r->label])->values()->all(),
            'permissions' => $user->permissionNames()->all(),
            'two_factor_enabled' => $user->hasEnabledTwoFactorAuthentication(),
            'must_change_password' => $user->must_change_password,
        ];
    }
}
