<?php

namespace App\Http\Responses;

use Laravel\Fortify\Contracts\FailedPasswordResetLinkRequestResponse;

/**
 * Jawaban yang sama untuk email terdaftar maupun tidak, sehingga penyerang
 * tidak bisa memetakan email mana yang punya akun (anti user enumeration).
 */
class PasswordResetLinkFailedResponse implements FailedPasswordResetLinkRequestResponse
{
    public function __construct(protected string $status) {}

    public function toResponse($request)
    {
        return back()->with('status', __('passwords.sent'));
    }
}
