<?php

namespace App\Http\Responses;

use Illuminate\Support\Facades\Password;
use Laravel\Fortify\Contracts\FailedPasswordResetLinkRequestResponse;

/**
 * Menampilkan pesan yang jelas di halaman lupa kata sandi:
 * - email tidak terdaftar -> peringatan merah "Email tidak terdaftar."
 * - permintaan terlalu cepat -> peringatan merah "Mohon tunggu sebentar..."
 */
class PasswordResetLinkFailedResponse implements FailedPasswordResetLinkRequestResponse
{
    public function __construct(protected string $status) {}

    public function toResponse($request)
    {
        $message = match ($this->status) {
            Password::INVALID_USER => __('passwords.user'),
            Password::RESET_THROTTLED => __('passwords.throttled'),
            default => __('passwords.sent'),
        };

        $variant = $this->status === Password::INVALID_USER || $this->status === Password::RESET_THROTTLED
            ? 'danger'
            : 'success';

        return back()
            ->withInput($request->only('email'))
            ->with('status', $message)
            ->with('statusVariant', $variant);
    }
}
