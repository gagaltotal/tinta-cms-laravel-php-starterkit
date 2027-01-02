@php
    $brand = $appName ?? config('app.name');
    $minutes = (int) ($expire ?? config('auth.passwords.users.expire', 10));
@endphp
{{ $brand }}
========================================

ATUR ULANG KATA SANDI

Halo{{ ! empty($name) ? ', '.$name : '' }},

Kami menerima permintaan untuk mengatur ulang kata sandi akun {{ $email }} di {{ $brand }}.
Buka tautan berikut untuk membuat kata sandi baru:

{{ $url }}

Masa berlaku {{ $minutes }} menit. Demi keamanan, tautan ini hanya bisa dipakai satu kali
dan akan kedaluwarsa dalam {{ $minutes }} menit.

Jika Anda tidak merasa meminta pengaturan ulang kata sandi, abaikan email ini.
Kata sandi Anda tidak akan berubah dan tidak ada yang perlu Anda lakukan.

----------------------------------------
Email ini dikirim otomatis oleh {{ $brand }} untuk {{ $email }}.
Mohon tidak membalas email ini.
© {{ date('Y') }} {{ $brand }}. Semua hak dilindungi.
