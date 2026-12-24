<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Support\ActivityLogger;
use App\Support\Flash;
use App\Support\Settings;
use App\Support\SiteAssetProcessor;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Inertia\Inertia;
use Inertia\Response;

class SettingController extends Controller
{
    public function edit(): Response
    {
        $this->authorize('settings.manage');

        return Inertia::render('admin/settings', [
            'settings' => Arr::only(Settings::all(), array_keys(config('cms.settings_defaults'))),
            'limits' => [
                'max_kb' => config('cms.uploads.max_kb'),
            ],
        ]);
    }

    public function update(Request $request, SiteAssetProcessor $assets): RedirectResponse
    {
        $this->authorize('settings.manage');

        $data = $request->validate([
            'site_name' => ['required', 'string', 'max:60'],
            'site_tagline' => ['nullable', 'string', 'max:140'],
            'site_description' => ['nullable', 'string', 'max:300'],
            'footer_text' => ['nullable', 'string', 'max:200'],
            'social_instagram' => ['nullable', 'url:http,https', 'max:200'],
            'social_github' => ['nullable', 'url:http,https', 'max:200'],
            'social_x' => ['nullable', 'url:http,https', 'max:200'],
            'posts_per_page' => ['required', 'integer', 'min:3', 'max:30'],
            'favicon' => ['nullable', 'file', 'max:'.config('cms.uploads.max_kb'), 'mimetypes:image/jpeg,image/png,image/webp'],
            'logo' => ['nullable', 'file', 'max:'.config('cms.uploads.max_kb'), 'mimetypes:image/jpeg,image/png,image/webp'],
            'remove_favicon' => ['nullable', 'boolean'],
            'remove_logo' => ['nullable', 'boolean'],
        ], [
            'favicon.mimetypes' => 'Favicon harus berupa gambar JPEG, PNG, atau WebP.',
            'logo.mimetypes' => 'Logo harus berupa gambar JPEG, PNG, atau WebP.',
        ]);

        $current = [
            'site_favicon' => (string) Settings::get('site_favicon', ''),
            'site_logo' => (string) Settings::get('site_logo', ''),
        ];

        $oldPaths = [];
        $newPaths = [];

        try {
            if ($request->hasFile('favicon')) {
                $oldPaths[] = $current['site_favicon'];
                $current['site_favicon'] = $assets->store($request->file('favicon'), 'favicon', 'favicon');
                $newPaths[] = $current['site_favicon'];
            } elseif ($request->boolean('remove_favicon')) {
                $oldPaths[] = $current['site_favicon'];
                $current['site_favicon'] = '';
            }

            if ($request->hasFile('logo')) {
                $oldPaths[] = $current['site_logo'];
                $current['site_logo'] = $assets->store($request->file('logo'), 'logo', 'logo');
                $newPaths[] = $current['site_logo'];
            } elseif ($request->boolean('remove_logo')) {
                $oldPaths[] = $current['site_logo'];
                $current['site_logo'] = '';
            }
        } catch (\Throwable $e) {
            // Jangan tinggalkan berkas yatim bila salah satu unggahan gagal.
            foreach ($newPaths as $path) {
                $assets->delete($path);
            }

            throw $e;
        }

        $scalars = Arr::only($data, [
            'site_name', 'site_tagline', 'site_description', 'footer_text',
            'social_instagram', 'social_github', 'social_x', 'posts_per_page',
        ]);

        Settings::save([
            ...array_map(fn ($value) => $value ?? '', $scalars),
            ...$current,
        ]);

        foreach ($oldPaths as $path) {
            $assets->delete($path);
        }

        ActivityLogger::log('settings.updated', 'Mengubah pengaturan situs.');
        Flash::success('Pengaturan disimpan.');

        return back();
    }
}
