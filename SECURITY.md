# Keamanan Tinta CMS - Gagaltotal666

Dokumen ini menjelaskan perlindungan yang sudah ada di kode, apa yang menjadi tanggung jawab server Anda,
dan cara melaporkan kerentanan. **Tidak ada aplikasi yang 100% tidak bisa diretas.** Tujuan Tinta adalah membuat
serangan umum gagal secara bawaan dan membuat yang lain sulit serta terlacak.

## Perlindungan di dalam aplikasi

| Ancaman | Kontrol | Lokasi |
|---|---|---|
| **SQL injection** | Eloquent/Query Builder dengan *prepared statement* native (tanpa emulasi). Tidak ada SQL mentah yang menyambung input; kolom pengurutan dibatasi daftar putih; pola `LIKE` di-escape (`%`, `_`); ID di rute wajib angka. | `app/Support/Sql.php`, `Post::scopeSearch`, `routes/web.php` |
| **"Bypass tamper"** (mis. `sqlmap --tamper`, encoding ganda, parameter ganda) | Tidak ada penyaring berbasis daftar hitam yang bisa dilewati: input tidak pernah dijadikan bagian SQL, dan parameter bertipe array (`?q[]=x`) ditolak atau diabaikan dengan aman. | `Controller::text()`, tes `PublicSiteTest` |
| **XSS** | React meng-escape keluaran. Isi tulisan (Markdown) dirender di server dengan HTML mentah dibuang (`html_input=strip`), skema `javascript:` / `data:` ditolak, tautan eksternal `noopener noreferrer nofollow`, ID heading berawalan (anti *DOM clobbering*). **CSP berbasis nonce** tanpa `unsafe-inline`/`unsafe-eval` di produksi: skrip yang disuntik tidak akan dieksekusi. | `app/Support/Markdown.php`, `SecurityHeaders` |
| **RCE lewat unggahan** | Hanya JPEG/PNG/WebP, tipe dicek dari isi berkas. Gambar di-*decode* lalu di-*encode* ulang (EXIF dan muatan tersembunyi hilang), nama UUID dengan ekstensi pilihan server, batas ukuran dan resolusi. SVG, GIF, PHP, dan *polyglot* ditolak. Folder unggahan tidak boleh mengeksekusi skrip (`.htaccess`, contoh Nginx). | `app/Support/ImageProcessor.php`, `storage/app/public/.htaccess` |
| **RCE lainnya** | Tidak ada `eval`, `exec`, `unserialize` atas input pengguna. Mode debug mati di produksi. Perintah destruktif artisan dikunci di produksi. | — |
| **LFI / *path traversal*** | Tidak ada jalur berkas yang berasal dari input. Slug divalidasi regex di tingkat rute, media diakses lewat ID basis data, bukan nama berkas. | `routes/web.php`, `MediaController` |
| **CSRF** | Middleware `PreventRequestForgery` Laravel 13: permintaan pengubah data hanya diterima bila token CSRF valid atau peramban menandainya `Sec-Fetch-Site: same-origin`. Cookie sesi `SameSite=Lax`. | `bootstrap/app.php` |
| **Pembajakan sesi** | Sesi terenkripsi di basis data; ID sesi diganti saat login; cookie `HttpOnly`, otomatis `Secure` bila `APP_URL` HTTPS; sesi lain berakhir saat kata sandi diganti (`AuthenticateSession`); halaman admin `no-store`. | `config/session.php`, `AppServiceProvider` |
| **Brute force / *credential stuffing*** | Maks. 5 percobaan gagal per menit per email+IP, 40 permintaan/menit per IP pada rute autentikasi, kata sandi minimal 12 karakter berkompleksitas (+ cek kebocoran di produksi), **2FA TOTP** dengan kode pemulihan, konfirmasi kata sandi untuk area sensitif. | `config/fortify.php`, `AppServiceProvider` |
| ***User enumeration*** | Pesan login generik dan hash palsu agar waktu respons sama. Pada alur lupa kata sandi, email yang belum terdaftar sengaja dijawab dengan pesan jelas "Email tidak terdaftar." demi kejelasan pengguna — dilindungi pembatasan laju agar tidak bisa dipakai memindai daftar email secara massal. | `FortifyServiceProvider`, `PasswordResetLinkFailedResponse` |
| **Penyalahgunaan reset kata sandi** | Tautan reset berlaku 10 menit (`config/auth.php`) dan hangus setelah dipakai. Permintaan tautan baru dibatasi 1 kali per menit per email+IP (limiter `forgot-password`); permintaan berulang dijawab pesan peringatan dengan header `Retry-After` dan tidak mengirim email tambahan. | `config/auth.php`, `AppServiceProvider`, `routes/web.php` |
| **Manipulasi parameter / IDOR / *mass assignment*** | `$fillable` minimal; kolom sensitif (status terbit, penulis, `is_active`, peran) hanya diubah lewat kode yang sudah lolos otorisasi. Policy pada setiap aksi. Penulis tidak bisa menerbitkan atau menjadikan unggulan walau memalsukan formulir. | `Post`, `PostPolicy`, `PostController::persist` |
| **Eskalasi hak** | Hanya bisa memberi peran/izin yang dimiliki sendiri; akun super admin hanya disentuh super admin; tidak bisa mengubah peran atau status akun sendiri; tidak bisa menghapus diri sendiri; selalu tersisa satu super admin aktif; peran super admin tidak bisa diedit. | `UserPolicy`, `UserController`, `RoleController` |
| ***Clickjacking*** | `X-Frame-Options: DENY` dan CSP `frame-ancestors 'none'`. | `SecurityHeaders` |
| ***Host header injection*** | Di luar `local`/`testing`, hanya `Host` yang sama dengan `APP_URL` yang diterima. | `bootstrap/app.php` |
| **Pemalsuan IP** | Header `X-Forwarded-*` hanya dipercaya dari proksi di `TRUSTED_PROXIES`. | `config/trustedproxy.php` |
| **Kebocoran informasi** | Halaman galat generik, `X-Powered-By` dihapus, kolom rahasia `$hidden`, log tidak memuat kata sandi. | — |
| **Audit** | Masuk, keluar, percobaan gagal, dan perubahan penting dicatat (IP, agen pengguna) dan bisa dilihat di *Log aktivitas*. | `ActivityLogger` |

Header yang dikirim di setiap respons: `Content-Security-Policy`, `Strict-Transport-Security` (HTTPS produksi),
`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`,
`Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`.

Gambar eksternal pada isi tulisan diblokir CSP secara bawaan (`img-src 'self'`). Untuk mengizinkan satu
domain, tambahkan di `config/cms.php`: `'csp' => ['extra' => ['img-src' => ['https://cdn.contoh.com']]]`.

## Tanggung jawab server Anda

- **HTTPS** di mana-mana. Setel `APP_URL=https://…`, `FORCE_HTTPS=true`, `SESSION_SECURE_COOKIE=true`.
- **Email keluar** lewat `MAIL_MAILER=smtp` dengan kredensial yang benar, `MAIL_EHLO_DOMAIN` sesuai domain
  pengirim, dan record DNS **SPF**, **DKIM**, serta **DMARC** terpasang. Tanpa itu, tautan reset kata sandi bisa
  masuk spam atau tidak terkirim. `APP_URL` harus domain HTTPS asli agar tautan reset bisa dibuka.
- `APP_ENV=production` dan `APP_DEBUG=false`. Jangan pernah mengunggah `.env` atau menyalakan `public/hot`.
- *Document root* = folder `public/`. Hanya `index.php` yang boleh dieksekusi ([contoh Nginx](docs/nginx.conf.example)).
- Pengguna basis data khusus aplikasi dengan hak seperlunya (bukan `root`), kata sandi acak panjang.
- PHP: `expose_php=Off`, `allow_url_include=Off`, `session.cookie_httponly=1`; pertimbangkan `open_basedir` dan
  `disable_functions` untuk PHP-FPM (bukan CLI). `upload_max_filesize=6M`, `post_max_size=60M`.
- Perbarui PHP, sistem operasi, dan dependensi. Jalankan `composer audit` dan `npm audit` berkala; `.npmrc` sudah
  memakai `ignore-scripts=true` agar skrip pemasangan paket tidak berjalan otomatis.
- Cadangan basis data dan `storage/app/public` yang teratur, termasuk uji pemulihan.
- Opsional tetapi dianjurkan: WAF/CDN di depan situs, `limit_req` di Nginx, pemantauan log, dan kebijakan 2FA wajib untuk admin.
- Rotasi `APP_KEY` bila bocor (sesi dan data terenkripsi akan tidak valid; rencanakan sebelum melakukannya).

## Daftar periksa sebelum rilis

- [ ] `APP_DEBUG=false`, `APP_ENV=production`, `APP_URL` HTTPS benar
- [ ] `MAIL_MAILER=smtp`, `MAIL_EHLO_DOMAIN` terisi, dan SPF/DKIM/DMARC domain pengirim sudah aktif (uji kirim email reset)
- [ ] `ADMIN_PASSWORD` bukan nilai contoh; kata sandi awal sudah diganti; 2FA aktif untuk semua admin
- [ ] `TINTA_SEED_DEMO=false`; tidak ada akun contoh (`editor@example.com`, `penulis@example.com`)
- [ ] `php artisan optimize` dijalankan; `storage/` dan `bootstrap/cache/` bisa ditulis oleh pengguna PHP saja
- [ ] Folder unggahan tidak mengeksekusi PHP (coba buka `/storage/…/apa-saja.php` → harus 403/404)
- [ ] `curl -I https://domain-anda` menampilkan CSP, HSTS, dan tidak menampilkan `X-Powered-By`
- [ ] `composer audit` dan `npm audit` tanpa temuan kritis

## Melaporkan kerentanan

Jangan membuat *issue* publik untuk kerentanan. Kirim laporan pribadi ke pengelola proyek Anda (ganti bagian ini dengan
alamat email keamanan yang Anda kelola), sertakan langkah reproduksi dan versi. Mohon beri waktu wajar untuk perbaikan
sebelum pengungkapan.
