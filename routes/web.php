<?php

use App\Http\Controllers\Admin;
use App\Http\Controllers\Site;
use Illuminate\Support\Facades\Route;

$slug = '[a-z0-9]+(?:-[a-z0-9]+)*';
$reserved = implode('|', array_map('preg_quote', config('cms.reserved_slugs')));

// Parameter ID admin hanya boleh angka: input aneh langsung 404 sebelum menyentuh database.
foreach (['post', 'page', 'category', 'tag', 'media', 'user', 'role', 'permission'] as $param) {
    Route::pattern($param, '[0-9]+');
}

/*
|--------------------------------------------------------------------------
| Situs publik
|--------------------------------------------------------------------------
*/
Route::middleware('throttle:public')->group(function () use ($slug) {
    Route::get('/', Site\HomeController::class)->name('home');
    Route::get('/blog', [Site\BlogController::class, 'index'])->name('blog.index');
    Route::get('/blog/{slug}', [Site\BlogController::class, 'show'])->where('slug', $slug)->name('blog.show');
    Route::get('/kategori/{slug}', [Site\BlogController::class, 'category'])->where('slug', $slug)->name('blog.category');
    Route::get('/tag/{slug}', [Site\BlogController::class, 'tag'])->where('slug', $slug)->name('blog.tag');
    Route::get('/feed.xml', Site\FeedController::class)->name('feed');
    Route::get('/sitemap.xml', Site\SitemapController::class)->name('sitemap');
    Route::get('/robots.txt', Site\RobotsController::class)->name('robots');
});

Route::get('/cari', Site\SearchController::class)->middleware('throttle:search')->name('search');

/*
|--------------------------------------------------------------------------
| Lupa kata sandi
|--------------------------------------------------------------------------
| Menimpa rute POST /forgot-password milik Fortify agar dibatasi 1 permintaan
| per menit per email+IP. Rute GET tetap ditangani Fortify.
*/
Route::post('forgot-password', [\Laravel\Fortify\Http\Controllers\PasswordResetLinkController::class, 'store'])
    ->middleware([
        'web',
        'no-store',
        'throttle:auth',
        'guest:'.config('fortify.guard'),
        'throttle:forgot-password',
    ])
    ->name('password.email');

/*
|--------------------------------------------------------------------------
| Area admin
|--------------------------------------------------------------------------
| Login, logout, reset kata sandi, dan 2FA disediakan Laravel Fortify.
*/
Route::prefix('admin')
    ->name('admin.')
    ->middleware(['auth', 'active', 'auth.session', 'password.changed', 'no-store', 'throttle:admin'])
    ->group(function () {
        Route::get('/', Admin\DashboardController::class)->name('dashboard');
        Route::post('preview', Admin\PreviewController::class)->middleware('throttle:preview')->name('preview');

        Route::resource('posts', Admin\PostController::class)->except('show');
        Route::resource('pages', Admin\PageController::class)->except('show');
        Route::resource('categories', Admin\CategoryController::class)->only(['index', 'store', 'update', 'destroy']);
        Route::resource('tags', Admin\TagController::class)->only(['index', 'store', 'update', 'destroy']);

        Route::get('media', [Admin\MediaController::class, 'index'])->name('media.index');
        Route::get('media/list', [Admin\MediaController::class, 'list'])->name('media.list');
        Route::post('media', [Admin\MediaController::class, 'store'])->middleware('throttle:uploads')->name('media.store');
        Route::patch('media/{media}', [Admin\MediaController::class, 'update'])->name('media.update');
        Route::delete('media/{media}', [Admin\MediaController::class, 'destroy'])->name('media.destroy');

        Route::resource('users', Admin\UserController::class)->except('show');
        Route::delete('users/{user}/two-factor', [Admin\UserController::class, 'resetTwoFactor'])->name('users.two-factor.reset');
        Route::resource('roles', Admin\RoleController::class)->except('show');
        Route::resource('permissions', Admin\PermissionController::class)->only(['index', 'store', 'update', 'destroy']);

        Route::get('settings', [Admin\SettingController::class, 'edit'])->name('settings.edit');
        Route::put('settings', [Admin\SettingController::class, 'update'])->name('settings.update');
        Route::get('activity', Admin\ActivityController::class)->name('activity');

        Route::get('profile', [Admin\ProfileController::class, 'edit'])->name('profile.edit');
        Route::put('profile', [Admin\ProfileController::class, 'update'])->name('profile.update');
        Route::put('profile/password', [Admin\ProfileController::class, 'password'])->name('profile.password');
        Route::get('profile/security', [Admin\ProfileController::class, 'security'])->middleware('password.confirm')->name('profile.security');
        Route::post('profile/logout-others', [Admin\ProfileController::class, 'logoutOthers'])->name('profile.logout-others');
    });

/*
|--------------------------------------------------------------------------
| Halaman statis (/tentang, /privasi, ...) — HARUS paling akhir.
| Slug yang bentrok dengan rute sistem dikecualikan lewat negative lookahead.
|--------------------------------------------------------------------------
*/
Route::get('/{slug}', [Site\PageController::class, 'show'])
    ->where('slug', "(?!(?:{$reserved})$){$slug}")
    ->middleware('throttle:public')
    ->name('page.show');

Route::fallback(fn () => abort(404));
