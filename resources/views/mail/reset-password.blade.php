@php
    $brand = $appName ?? config('app.name');
    $minutes = (int) ($expire ?? config('auth.passwords.users.expire', 10));
    $sans = "'Schibsted Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
    $serif = "'Literata', Georgia, 'Times New Roman', serif";
@endphp
<!DOCTYPE html>
<html lang="id" xmlns="http://www.w3.org/1999/xhtml">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="x-apple-disable-message-reformatting">
    <meta name="format-detection" content="telephone=no, address=no, email=no, date=no, url=no">
    <meta name="color-scheme" content="light">
    <meta name="supported-color-schemes" content="light">
    <title>Atur ulang kata sandi — {{ $brand }}</title>
    <!--[if mso]>
    <noscript>
        <xml>
            <o:OfficeDocumentSettings>
                <o:PixelsPerInch>96</o:PixelsPerInch>
            </o:OfficeDocumentSettings>
        </xml>
    </noscript>
    <![endif]-->
</head>
<body style="margin:0;padding:0;width:100%;background-color:#f1f1ec;color:#16182c;font-family:{{ $sans }};-webkit-font-smoothing:antialiased;">
    <div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:#f1f1ec;">
        Tautan untuk membuat kata sandi baru di {{ $brand }} berlaku {{ $minutes }} menit.
    </div>

    <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color:#f1f1ec;padding:32px 16px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#ffffff;border:1px solid #e3e3dc;border-radius:16px;overflow:hidden;">
                    <tr>
                        <td style="height:4px;background-color:#d4166e;font-size:0;line-height:0;">&nbsp;</td>
                    </tr>

                    <!-- Brand -->
                    <tr>
                        <td style="padding:28px 32px 0 32px;">
                            <table role="presentation" border="0" cellpadding="0" cellspacing="0">
                                <tr>
                                    <td width="34" height="34" align="center" valign="middle" style="width:34px;height:34px;background-color:#16182c;border-radius:9px;color:#ffffff;font-family:{{ $serif }};font-size:18px;font-weight:700;line-height:34px;text-align:center;">
                                        {{ mb_substr($brand, 0, 1) }}
                                    </td>
                                    <td style="padding-left:10px;font-family:{{ $sans }};font-size:17px;font-weight:700;letter-spacing:-0.02em;color:#16182c;">
                                        {{ $brand }}
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding:26px 32px 0 32px;">
                            <p style="margin:0 0 10px 0;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#686b84;">
                                Pemulihan akun
                            </p>
                            <h1 style="margin:0 0 18px 0;font-family:{{ $serif }};font-size:27px;font-weight:700;line-height:1.25;letter-spacing:-0.02em;color:#16182c;">
                                Atur ulang kata sandi
                            </h1>

                            <p style="margin:0 0 14px 0;font-size:15px;line-height:1.65;color:#4a4d66;">
                                Halo{{ ! empty($name) ? ', '.$name : '' }},
                            </p>
                            <p style="margin:0 0 14px 0;font-size:15px;line-height:1.65;color:#4a4d66;">
                                Kami menerima permintaan untuk mengatur ulang kata sandi akun
                                <strong style="color:#16182c;font-weight:600;">{{ $email }}</strong>
                                di {{ $brand }}. Tekan tombol di bawah ini untuk membuat kata sandi baru.
                            </p>

                            <!-- CTA -->
                            <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="margin:26px 0 24px 0;">
                                <tr>
                                    <td align="center" bgcolor="#d4166e" style="border-radius:10px;background-color:#d4166e;">
                                        <a href="{{ $url }}" target="_blank" rel="noopener"
                                           style="display:inline-block;padding:14px 30px;font-family:{{ $sans }};font-size:15px;font-weight:700;line-height:1;color:#ffffff;text-decoration:none;border-radius:10px;">
                                            Atur ulang kata sandi
                                        </a>
                                    </td>
                                </tr>
                            </table>

                            <!-- Expiry notice -->
                            <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="margin:0 0 22px 0;background-color:#f1f1ec;border-radius:10px;">
                                <tr>
                                    <td style="padding:13px 16px;font-size:13px;line-height:1.55;color:#4a4d66;">
                                        <strong style="color:#16182c;font-weight:600;">Masa berlaku {{ $minutes }} menit.</strong>
                                        Demi keamanan, tautan ini hanya bisa dipakai satu kali dan akan kedaluwarsa dalam {{ $minutes }} menit.
                                    </td>
                                </tr>
                            </table>

                            <!-- Fallback URL -->
                            <p style="margin:0 0 8px 0;font-size:13px;line-height:1.6;color:#686b84;">
                                Jika tombol tidak berfungsi, salin dan tempel tautan berikut ke browser Anda:
                            </p>
                            <p style="margin:0 0 22px 0;font-size:12.5px;line-height:1.6;word-break:break-all;">
                                <a href="{{ $url }}" target="_blank" rel="noopener" style="color:#d4166e;text-decoration:underline;">{{ $url }}</a>
                            </p>

                            <p style="margin:0;font-size:13px;line-height:1.65;color:#686b84;">
                                Jika Anda tidak merasa meminta pengaturan ulang kata sandi, abaikan email ini.
                                Kata sandi Anda tidak akan berubah dan tidak ada yang perlu Anda lakukan.
                            </p>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="padding:26px 32px 28px 32px;">
                            <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0">
                                <tr>
                                    <td style="border-top:1px solid #e3e3dc;padding-top:18px;font-size:12px;line-height:1.65;color:#686b84;">
                                        Email ini dikirim otomatis oleh {{ $brand }} untuk {{ $email }}. Mohon tidak membalas email ini.
                                        <br>
                                        &copy; {{ date('Y') }} {{ $brand }}. Semua hak dilindungi.
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
