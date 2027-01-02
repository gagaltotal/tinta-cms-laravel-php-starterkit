# Tinta CMS Laravel PHP Inirtia

CMS dan blog *starter* dengan Laravel 13, Inertia 3, React 19 + TypeScript, Tailwind CSS 4, dan MySQL.
Situs publik yang bersih untuk pembaca, plus dasbor admin lengkap dengan autentikasi, peran dan izin,
editor Markdown, pustaka media, log aktivitas, keamanan berlapis, dan REST API baca-saja untuk daftar tulisan.

![Beranda](docs/screenshots/beranda.jpg)

| | |
|---|---|
| ![Halaman tulisan](docs/screenshots/tulisan.jpg) | ![Dasbor](docs/screenshots/dasbor.jpg) |
| ![Editor](docs/screenshots/editor.jpg) | ![Mode gelap](docs/screenshots/dasbor-gelap.jpg) |

## Isi paket

**Situs publik**
- Beranda, daftar tulisan (cari, filter kategori), halaman tulisan (daftar isi, progres baca, tulisan terkait), tag, halaman statis.
- Pencarian cepat (tekan `/` atau `Ctrl+K`), RSS (`/feed.xml`), `sitemap.xml`, `robots.txt`, metadata SEO/Open Graph dari server.
- Mode terang, gelap, atau ikut sistem. Tanpa kedip saat dimuat.

**Dasbor admin** (`/admin`)
- Tulisan: editor Markdown dengan pratinjau persis seperti situs publik, status draf/terbit/arsip, penjadwalan, tulisan unggulan, SEO, sampul, tag.
- Halaman statis, kategori (berwarna), tag, pustaka media (unggah, alt text, versi kecil otomatis).
- Pengguna, peran, dan izin; pengaturan situs; log aktivitas; statistik pembaca 30 hari.
- Akun: ganti kata sandi, autentikasi dua langkah (TOTP + kode pemulihan), akhiri sesi di perangkat lain.
- Lupa kata sandi: tautan reset dikirim lewat email (template HTML + teks polos), berlaku 10 menit, permintaan dibatasi 1 kali per menit per email+IP, email tak terdaftar dijawab dengan peringatan jelas.

**REST API** (`/api/posts`)
- Daftar tulisan terbit dengan paginasi `{ data, meta }`, pencarian (`q`), dan filter kategori.
- Keamanan ketat: baca-saja, selalu JSON, validasi parameter ketat, CORS tertutup, dan batas laju berlapis per IP.

**Keamanan** — ringkasan di bawah, detail di [SECURITY.md](SECURITY.md).

## Menjalankan secara lokal

Prasyarat: **PHP 8.3+** (ekstensi `gd`, `mbstring`, `pdo_mysql`, `openssl`, `fileinfo`), **Composer 2**,
**Node 20.19+ atau 22.12+**, dan **MySQL 8**.

### 1. Siapkan MySQL

Pilih salah satu.

**Docker** (paling mudah): `docker compose up -d` — membuat basis data `tinta` dengan pengguna `tinta` / `tinta_secret`, sesuai `.env.example`.

**MySQL sendiri** (Laragon, XAMPP, Herd, Homebrew, dll.):

```sql
CREATE DATABASE tinta CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'tinta'@'localhost' IDENTIFIED BY 'tinta_secret';
GRANT ALL ON tinta.* TO 'tinta'@'localhost';
```

Memakai `root` tanpa kata sandi (umum di Laragon/XAMPP)? Cukup ubah `DB_USERNAME` dan `DB_PASSWORD` di `.env`.

### 2. Pasang dan jalankan

```bash
cp .env.example .env          # Windows: copy .env.example .env
composer install
php artisan key:generate
php artisan migrate --seed    # tabel + peran + akun admin + konten contoh
php artisan storage:link      # agar gambar unggahan bisa diakses
npm install
composer dev                  # server PHP, antrean, dan Vite sekaligus
```

Buka <http://localhost:8000>. Jalan pintas: `composer setup` mengerjakan langkah 2 sekaligus (tanpa `composer dev`).

### 3. Masuk

Halaman <http://localhost:8000/login> menampilkan kotak **Akun contoh** (hanya di lingkungan lokal) — klik untuk mengisi formulir.

| Peran | Email | Kata sandi |
|---|---|---|
| Super admin | `admin@example.com` | `Tinta#Admin2026` |
| Editor | `editor@example.com` | `Tinta#Admin2026` |
| Penulis | `penulis@example.com` | `Tinta#Admin2026` |

Akun admin dibuat dari `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` di `.env`. Konten dan akun contoh
(`TINTA_SEED_DEMO=true`) **tidak pernah dibuat di produksi**. Coba masuk sebagai Penulis: ia hanya melihat
tulisannya sendiri dan tidak bisa menerbitkan, walau permintaannya dimanipulasi.

### 4. Email (lupa kata sandi)

Aplikasi mengirim email lewat `MAIL_MAILER` di `.env`:

- **Lokal tanpa server SMTP**: biarkan `MAIL_MAILER=log`; tautan reset ditulis ke `storage/logs/laravel.log`.
- **SMTP sungguhan**: isi `MAIL_MAILER=smtp`, `MAIL_HOST`, `MAIL_PORT` (587 untuk STARTTLS), `MAIL_USERNAME`,
  `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS`, dan `MAIL_EHLO_DOMAIN` (domain situs Anda). Untuk port 465 gunakan
  `MAIL_SCHEME=smtps`; `MAIL_ENCRYPTION` tidak dipakai lagi di Laravel 13.
- Tautan reset memakai `APP_URL`, jadi di produksi pastikan `APP_URL` berisi domain HTTPS asli agar tautan bisa
  dibuka dan tidak dianggap spam.

Tautan reset berlaku **10 menit**, permintaan baru dibatasi **1 kali per menit** per email+IP, dan email yang
belum terdaftar dijawab dengan pesan "Email tidak terdaftar.". Template email ada di `resources/views/mail/`.

## Peran dan izin

Izin didaftarkan di `config/cms.php` (grup → nama → label), lalu otomatis menjadi *Gate* Laravel dan muncul di
formulir peran. Empat peran bawaan: **Super admin** (semua izin, tidak bisa dibatasi), **Admin**, **Editor**, **Penulis**.
Anda bisa membuat peran baru dari dasbor (*Peran dan izin*).

Menambah izin baru:
1. Tambahkan di `config/cms.php` → `permissions`.
2. Jalankan `php artisan db:seed --class=RolesAndPermissionsSeeder` (aman diulang; tidak menimpa izin peran yang sudah Anda ubah).
3. Pakai di kode: `$this->authorize('nama.izin')`, `@can`-setara di React lewat `auth.user.permissions`, dan/atau di *Policy*.

> Menyembunyikan menu di React hanya kenyamanan. Penegakan hak akses selalu dilakukan di server (Policy dan Gate).

## REST API

Contoh endpoint daftar tulisan yang sudah terbit:

```
GET /api/posts
```

Parameter kueri (hanya ini yang diterima; kunci lain ditolak dengan `422`):

| Parameter | Aturan |
|---|---|
| `q` | String pencarian judul/ringkasan/isi, maksimal 100 karakter, tanpa karakter kontrol. |
| `category` | Slug kategori valid, misalnya `teknologi`. |
| `page` | Nomor halaman, 1 sampai 1000. |
| `per_page` | Hanya `10`, `25`, atau `50` (bawaan `10`). |

Bentuk respons memakai amplop paginasi yang sama dengan situs publik:

```json
{
  "data": [
    {
      "id": 1,
      "title": "Judul tulisan",
      "slug": "judul-tulisan",
      "url": "/blog/judul-tulisan",
      "excerpt": "Ringkasan",
      "cover": "/storage/media/...",
      "category": { "name": "Teknologi", "slug": "teknologi", "ink": "#...", "url": "/kategori/teknologi" },
      "author": "Nama Penulis",
      "published_at": "2026-12-24T08:00:00+00:00",
      "reading_time": 3
    }
  ],
  "meta": {
    "current_page": 1,
    "last_page": 2,
    "total": 15,
    "from": 1,
    "to": 10,
    "per_page": 10,
    "prev_url": null,
    "next_url": "/api/posts?page=2",
    "pages": []
  }
}
```

Yang tidak pernah diekspos: draf, arsip, tulisan terjadwal, isi mentah (`content`), status internal, ID relasi, dan jumlah tampilan. Galat validasi, `404`, `405`, `429`, dan `500` pada alamat `/api/*` selalu berbentuk JSON.

Keamanan API:

- Baca-saja: hanya `GET`, `HEAD`, dan `OPTIONS`. Metode lain dijawab `405` JSON.
- Selalu JSON: permintaan dipaksa meminta JSON dan galat tidak pernah dirender sebagai halaman HTML.
- CORS tertutup: origin lintas situs ditolak kecuali terdaftar di `API_ALLOWED_ORIGINS`; tanpa kredensial.
- Batas laju per IP: dua lapis, per menit (`API_RATE_LIMIT_PER_MINUTE`, bawaan 60) dan per hari (`API_RATE_LIMIT_PER_DAY`, bawaan 5000), dengan `429` JSON dan `Retry-After`.
- Respons `no-store`, `X-Robots-Tag: noindex, nofollow`, header keamanan global, dan tanpa sesi/cookie.

Berkas terkait: `routes/api.php`, `app/Http/Controllers/Api/PostController.php`, `app/Http/Requests/Api/PostListRequest.php`, `app/Http/Resources/PostResource.php`, `app/Http/Middleware/Api/`, `config/api.php`, `config/cors.php`.

## Struktur proyek

```
app/
  Http/Controllers/{Site,Admin,Api} controller situs publik, dasbor, dan API
  Http/Middleware                 SecurityHeaders (CSP), HandleInertiaRequests, middleware API, dll.
  Http/Requests/Api, Resources     validasi ketat dan bentuk keluaran API
  Models, Policies                model Eloquent dan aturan otorisasi
  Support/                        Markdown aman, pemroses gambar, pengaturan, paginasi, log aktivitas
config/cms.php                    izin, peran bawaan, batas unggahan, CSP tambahan
config/api.php, config/cors.php   batas paginasi, batas laju, dan CORS API
routes/api.php                    endpoint REST API baca-saja
database/{migrations,seeders}
lang/id                           pesan validasi dan autentikasi berbahasa Indonesia
resources/css/app.css             sistem desain (token warna, komponen, tipografi artikel)
resources/views/mail/             template email reset kata sandi (HTML + teks polos)
resources/js/
  pages/                          satu berkas per halaman Inertia (nama = path)
  layouts/                        site-layout, admin-layout, auth-layout
  components/                     UI dasar, editor Markdown, pemilih media, grafik, dll.
tests/Feature                     89 tes: autentikasi, RBAC, anti-tampering, unggahan, XSS, header, API
```

## Desain

Konsepnya **tinta cetak**: kertas putih, teks tinta hitam-kebiruan, dan tujuh tinta berwarna yang hanya muncul
sebagai lapisan yang saling menimpa (*overprint*) — pada sampul otomatis, penanda kategori, grafik, dan satu momen
"registrasi" di judul beranda. Tipografi: Schibsted Grotesk (judul dan antarmuka) dan Literata (tulisan panjang),
keduanya di-*host* sendiri lewat paket npm (tanpa permintaan ke CDN).

- Warna, jari-jari, dan font ada di bagian atas `resources/css/app.css` (`:root` dan `.dark`).
- Tulisan tanpa gambar sampul memakai seni generatif dari slug (`components/generative-cover.tsx`).
- Semua animasi menghormati `prefers-reduced-motion`.

## Keamanan (ringkas)

Injeksi SQL: query berparameter, daftar putih kolom urut, pola `LIKE` di-escape. XSS: React meng-escape;
Markdown di-render server dengan HTML mentah dibuang dan tautan berbahaya ditolak; CSP berbasis *nonce* tanpa
`unsafe-inline` dan `unsafe-eval` di produksi. RCE/LFI: unggahan hanya gambar, di-*decode* lalu di-*encode* ulang dengan
nama acak; tidak ada jalur berkas dari input; `.htaccess` dan contoh Nginx mematikan eksekusi skrip di folder unggahan.
*Tampering*: `$fillable` minimal, Policy di setiap aksi, status terbit butuh izin, tidak bisa menaikkan hak sendiri.
Akun: pembatasan percobaan masuk, kata sandi 12+ karakter, 2FA, sesi terenkripsi, reset kata sandi 10 menit,
permintaan reset 1 kali per menit, anti *user enumeration* pada login, log audit. Header: CSP, HSTS, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP/CORP.
API: baca-saja, selalu JSON, validasi parameter ketat, CORS berbasis daftar origin tertutup, batas laju berlapis per IP,
tanpa sesi atau cookie, dan hanya tulisan terbit yang diekspos.

Tidak ada sistem yang 100% kebal. [SECURITY.md](SECURITY.md) menjelaskan apa yang sudah dilakukan, apa yang
menjadi tanggung jawab server Anda, dan daftar periksa produksi.

## Pengujian

```bash
composer test        # PHPUnit; memakai SQLite di memori, tidak menyentuh basis data Anda
npm run types        # pemeriksaan tipe TypeScript
npm run build        # build produksi
```

Tes memverifikasi, antara lain: pengunjung tidak bisa membuka draf; Penulis tidak bisa menerbitkan atau mengubah tulisan
orang lain (IDOR); tidak bisa memberi peran super admin; unggahan PHP/SVG/polyglot ditolak dan muatan tersembunyi
dibuang; payload XSS dan SQL tidak berefek; pembatasan percobaan masuk; header keamanan ada di setiap respons.
Untuk lupa kata sandi: email tak terdaftar mendapat peringatan "Email tidak terdaftar.", permintaan kedua dalam
semenit ditolak, dan token reset berlaku 10 menit.
Untuk API: paginasi dan bentuk `{ data, meta }`, hanya tulisan terbit yang tampil, parameter tak dikenal/di luar daftar
ditolak `422` JSON, CORS menolak origin asing, `404`/`405` JSON, dan `429` JSON dengan `Retry-After`.

Menjalankan tes terhadap MySQL: `DB_CONNECTION=mysql DB_DATABASE=tinta_test composer test`
(buat dulu basis data `tinta_test`).

## Produksi

1. Salin `.env.production.example` menjadi `.env`; isi `APP_URL` (https), kredensial basis data, email
   (`MAIL_MAILER=smtp`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS`,
   `MAIL_EHLO_DOMAIN`), dan `ADMIN_*`. Jangan biarkan `ADMIN_PASSWORD` kosong atau berisi contoh. Jika kosong,
   seeder membuat kata sandi acak dan menampilkannya sekali.
2. `composer install --no-dev --optimize-autoloader`, lalu `npm ci && npm run build`.
3. `php artisan migrate --seed --force`, `php artisan storage:link`, `php artisan optimize`.
4. Arahkan *document root* ke folder `public/`. Contoh konfigurasi: [docs/nginx.conf.example](docs/nginx.conf.example).
5. Di belakang *load balancer*/proksi? Isi `TRUSTED_PROXIES` agar IP pengunjung dan status HTTPS terbaca benar.
6. Pakai API dari domain lain? Isi `API_ALLOWED_ORIGINS` (dipisah koma); kosongkan bila hanya origin sendiri. Atur juga
   `API_RATE_LIMIT_PER_MINUTE` dan `API_RATE_LIMIT_PER_DAY` sesuai beban.
7. Aktifkan 2FA untuk setiap akun admin, lalu ganti kata sandi awal.
8. Agar email reset kata sandi masuk kotak masuk (bukan spam), pasang record DNS **SPF**, **DKIM**, dan **DMARC**
   untuk domain pengirim, dan pastikan domain di `MAIL_FROM_ADDRESS` sama dengan `MAIL_EHLO_DOMAIN`.

Di luar `local`/`testing`, aplikasi hanya menerima `Host` yang sama dengan `APP_URL`. Jika `APP_URL` salah,
situs menjawab 400 — itu disengaja.

## Pemecahan masalah

| Gejala | Penyebab dan solusi |
|---|---|
| `SQLSTATE[HY000] [1045]` / `[2002]` | Kredensial atau host MySQL di `.env` salah, atau MySQL belum menyala. |
| `Unknown database 'tinta'` | Buat basis datanya (langkah 1). |
| Gambar unggahan tidak tampil | Jalankan `php artisan storage:link`. Di Windows butuh terminal administrator atau Developer Mode. |
| "Vite manifest not found" | Jalankan `npm run build`, atau `composer dev` agar Vite berjalan. |
| `ext-gd` hilang | Aktifkan `extension=gd` di `php.ini`. |
| Halaman 400 di produksi | `APP_URL` tidak sama dengan domain yang dibuka. |
| Lupa kata sandi | Pastikan `MAIL_MAILER=smtp` (bukan `log`), `MAIL_HOST`/`MAIL_PORT`/`MAIL_USERNAME`/`MAIL_PASSWORD` benar, dan `MAIL_EHLO_DOMAIN` berisi domain situs. Tautan reset berlaku 10 menit; permintaan dibatasi 1 kali per menit. Cek `storage/logs/laravel.log` bila gagal kirim. |
| Email masuk spam / tidak sampai | Isi `APP_URL` dengan domain HTTPS asli, lengkapi SPF, DKIM, dan DMARC di DNS domain pengirim, dan pastikan `MAIL_FROM_ADDRESS` memakai domain yang sama dengan `MAIL_EHLO_DOMAIN`. |
| Pesan "Email tidak terdaftar." | Alamat belum punya akun; periksa ejaan atau minta admin membuat akun. |
| Kehilangan ponsel 2FA | Pakai kode pemulihan, atau minta admin: *Pengguna → Ubah → Reset 2FA*. |

## Catatan verifikasi

Dibangun dan diuji pada Laravel 13.46, Inertia 3.8 (server) / 3.11 (klien), Fortify 1.45, PHP 8.3, MySQL 8.0, dan Vite 8.
Dalam pengembangan: 89 tes PHPUnit lulus di SQLite; `tsc` bersih; build produksi berhasil; alur peramban
(login, 2FA dengan kode TOTP nyata, editor, unggah media, pencarian, tema) dan audit aksesibilitas axe-core
(WCAG 2.1 AA) tanpa pelanggaran pada 25 kombinasi halaman/tema. Yang **belum** diuji: Windows, PHP 8.4/8.5, dan
instalasi dari Packagist langsung. Lingkungan pengembangan tidak bisa menjangkau Packagist, jadi dependensi dirakit
dari GitHub, dan `laravel/passkeys` (dependensi baru Fortify yang tidak dipakai di sini, fitur passkey dimatikan)
diganti kerangka kosong. Pada mesin Anda Composer memasang paket aslinya. Jalankan `composer audit` dan `npm audit` secara berkala.

## Lisensi

MIT. Lihat [LICENSE](LICENSE).
