<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Support\ActivityLogger;
use App\Support\Flash;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    public function edit(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('admin/profile/edit', [
            'profile' => ['name' => $user->name, 'email' => $user->email, 'bio' => $user->bio],
            'passwordRules' => Password::defaults()->toPasswordRulesString(),
            'last_login_at' => $user->last_login_at?->toIso8601String(),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $user = $request->user();

        $data = $request->validateWithBag('profile', [
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email:rfc', 'max:190', Rule::unique('users', 'email')->ignore($user->getKey())],
            'bio' => ['nullable', 'string', 'max:500'],
            // Mengganti email (identitas login) mewajibkan kata sandi saat ini.
            'current_password' => [Rule::requiredIf(fn () => Str::lower(trim((string) $request->input('email'))) !== $user->email), 'nullable', 'current_password'],
        ]);

        $user->fill(Arr::only($data, ['name', 'email', 'bio']))->save();

        ActivityLogger::log('user.profile', 'Memperbarui profil sendiri.', $user);
        Flash::success('Profil diperbarui.');

        return back();
    }

    public function password(Request $request): RedirectResponse
    {
        $user = $request->user();

        $data = $request->validateWithBag('password', [
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'string', Password::defaults(), 'confirmed', 'different:current_password'],
        ]);

        $user->forceFill(['password' => $data['password'], 'must_change_password' => false])->save();

        // Sesi di perangkat lain otomatis tidak berlaku lagi setelah kata sandi diganti.
        Auth::logoutOtherDevices($data['password']);

        ActivityLogger::log('user.password', 'Mengganti kata sandi.', $user);
        Flash::success('Kata sandi diganti. Sesi di perangkat lain telah diakhiri.');

        return back();
    }

    public function security(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('admin/profile/security', [
            'twoFactor' => [
                'enabled' => $user->hasEnabledTwoFactorAuthentication(),
                'pending' => filled($user->two_factor_secret) && $user->two_factor_confirmed_at === null,
            ],
        ]);
    }

    public function logoutOthers(Request $request): RedirectResponse
    {
        $request->validateWithBag('logoutOthers', ['current_password' => ['required', 'current_password']]);

        Auth::logoutOtherDevices((string) $request->input('current_password'));

        ActivityLogger::log('user.logout_others', 'Mengakhiri sesi di perangkat lain.', $request->user());
        Flash::success('Sesi di perangkat lain telah diakhiri.');

        return back();
    }
}
