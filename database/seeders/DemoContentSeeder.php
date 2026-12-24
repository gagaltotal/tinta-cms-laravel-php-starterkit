<?php

namespace Database\Seeders;

use App\Enums\PostStatus;
use App\Models\Category;
use App\Models\Page;
use App\Models\Post;
use App\Models\Role;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/** Konten contoh agar situs dan dasbor langsung terlihat hidup. Hanya untuk lokal. */
class DemoContentSeeder extends Seeder
{
    public function run(): void
    {
        if (Post::query()->exists()) {
            $this->command?->info('Konten demo dilewati (sudah ada tulisan).');

            return;
        }

        $password = config('cms.demo_password');
        $editor = $this->user('Restianty Wulandari', 'editor@example.com', 'editor', $password, 'Editor di Tinta. Suka merapikan kalimat yang terlalu panjang.');
        $author = $this->user('Gagaltotal666', 'penulis@example.com', 'author', $password, 'Menulis tentang pengembangan web dan kebiasaan kerja.');
        $admin = User::query()->where('email', config('cms.admin.email'))->first() ?? $editor;

        $cats = collect([
            ['Pengembangan web', 'cyan', 'Laravel, React, dan segala yang berjalan di peramban.'],
            ['Desain antarmuka', 'magenta', 'Tipografi, warna, dan keputusan kecil yang terasa besar.'],
            ['Keamanan', 'orange', 'Cara menjaga aplikasi tetap aman tanpa membuatnya menyebalkan.'],
            ['Kebiasaan kerja', 'green', 'Bekerja dengan ritme yang bisa dipertahankan.'],
        ])->mapWithKeys(function (array $c) {
            $category = new Category;
            $category->fill(['name' => $c[0], 'description' => $c[2], 'ink' => $c[1]])->save();

            return [$c[0] => $category];
        });

        $tags = collect(['Laravel', 'React', 'Tailwind CSS', 'MySQL', 'TypeScript', 'Keamanan', 'Tipografi', 'Produktivitas', 'Aksesibilitas'])
            ->mapWithKeys(function (string $name) {
                $tag = new Tag;
                $tag->fill(['name' => $name])->save();

                return [$name => $tag];
            });

        $posts = [
            [
                'title' => 'Memulai proyek Laravel 13 tanpa drama',
                'cat' => 'Pengembangan web', 'tags' => ['Laravel', 'MySQL'], 'by' => $editor, 'days' => 2, 'featured' => true,
                'excerpt' => 'Urutan langkah yang membuat proyek baru langsung enak dikerjakan, dari konfigurasi lingkungan sampai migrasi pertama.',
                'content' => <<<'MD'
Proyek baru sering tersendat di hal yang remeh: versi PHP yang tidak cocok, basis data yang belum dibuat, atau berkas `.env` yang lupa disalin. Berikut urutan yang saya pakai supaya sepuluh menit pertama tidak terbuang.

## Siapkan lingkungan

Pastikan PHP 8.3 atau lebih baru, Composer, dan MySQL sudah berjalan. Setelah itu jalankan:

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
```

## Periksa yang paling mudah salah

- Nama basis data di `.env` sama dengan yang dibuat di MySQL.
- `APP_URL` cocok dengan alamat yang Anda buka di peramban.
- Folder `storage` dan `bootstrap/cache` bisa ditulis.

> Masalah yang tampak rumit biasanya hanya satu baris konfigurasi yang terlewat.

Setelah halaman pertama tampil, barulah mulai menulis fitur. Urutan ini membuat kesalahan konfigurasi ketahuan sejak awal, bukan di hari ketiga.
MD,
            ],
            [
                'title' => 'Tipografi yang nyaman untuk tulisan panjang',
                'cat' => 'Desain antarmuka', 'tags' => ['Tipografi', 'Aksesibilitas'], 'by' => $editor, 'days' => 6, 'featured' => false,
                'excerpt' => 'Ukuran huruf, tinggi baris, dan lebar kolom: tiga angka yang menentukan apakah tulisan Anda enak dibaca sampai habis.',
                'content' => <<<'MD'
Orang jarang menyadari tipografi yang baik, tetapi mereka langsung merasakan tipografi yang buruk: mata cepat lelah dan paragraf terasa lebih panjang dari seharusnya.

## Tiga angka yang perlu diingat

Lebar kolom ideal berkisar 60 sampai 75 karakter. Lebih lebar dari itu, mata sulit menemukan awal baris berikutnya.

| Elemen | Ukuran | Tinggi baris |
| --- | --- | --- |
| Teks isi | 18–20 px | 1,7–1,8 |
| Judul bagian | 24–32 px | 1,2 |
| Keterangan | 14 px | 1,5 |

## Kontras itu fungsional

Teks abu-abu muda di atas putih memang terlihat halus, tetapi sulit dibaca di bawah sinar matahari. Targetkan rasio kontras minimal 4,5 banding 1 untuk teks isi.

Jika hanya sempat memperbaiki satu hal, perbaiki **tinggi baris**. Efeknya paling terasa dan hampir tanpa biaya.
MD,
            ],
            [
                'title' => 'Keamanan aplikasi web: lima kebiasaan yang cukup',
                'cat' => 'Keamanan', 'tags' => ['Keamanan', 'Laravel'], 'by' => $admin, 'days' => 11, 'featured' => false,
                'excerpt' => 'Tidak perlu jargon rumit. Lima kebiasaan sederhana ini menutup sebagian besar celah yang umum ditemukan.',
                'content' => <<<'MD'
Keamanan sering terdengar seperti pekerjaan khusus para ahli. Padahal sebagian besar insiden berasal dari kesalahan yang sama berulang kali.

## Lima kebiasaan

1. **Jangan percaya input.** Validasi di server, selalu, apa pun yang sudah dicek di peramban.
2. **Gunakan query berparameter.** ORM dan query builder sudah melakukannya; jangan menyambung string SQL sendiri.
3. **Escape keluaran.** React melakukannya secara bawaan. Hati-hati dengan `dangerouslySetInnerHTML`.
4. **Batasi hak akses.** Pengguna hanya mendapat izin yang benar-benar ia butuhkan.
5. **Perbarui dependensi.** Jalankan `composer audit` dan `npm audit` secara berkala.

```php
// Aman: nilai dikirim terpisah dari perintah SQL
Post::query()->where('slug', $slug)->firstOrFail();
```

Tidak ada sistem yang kebal, tetapi lima hal ini membuat penyerang harus bekerja jauh lebih keras.
MD,
            ],
            [
                'title' => 'Membangun antarmuka dengan React dan Inertia',
                'cat' => 'Pengembangan web', 'tags' => ['React', 'TypeScript', 'Laravel'], 'by' => $author, 'days' => 17, 'featured' => false,
                'excerpt' => 'Inertia menjembatani Laravel dan React tanpa perlu membangun API terpisah. Begini cara kerjanya dalam praktik.',
                'content' => <<<'MD'
Inertia membiarkan Anda menulis halaman sebagai komponen React, sementara routing, validasi, dan otorisasi tetap berada di Laravel. Hasilnya terasa seperti aplikasi satu halaman tanpa kerumitan API terpisah.

## Alurnya

Controller mengembalikan nama komponen beserta datanya. Inertia mengirim itu sebagai JSON, lalu React menampilkannya.

```tsx
export default function Show({ post }: { post: Post }) {
  return <article>{post.title}</article>;
}
```

## Keuntungan yang terasa

- Satu sumber kebenaran untuk rute dan izin.
- Tipe TypeScript mengikuti bentuk data dari server.
- Navigasi cepat tanpa memuat ulang seluruh halaman.

Dengan begitu tim kecil bisa bergerak cepat tanpa mengorbankan kerapian.
MD,
            ],
            [
                'title' => 'Menulis tanpa menunggu mood',
                'cat' => 'Kebiasaan kerja', 'tags' => ['Produktivitas'], 'by' => $author, 'days' => 24, 'featured' => false,
                'excerpt' => 'Menunggu suasana hati yang pas adalah cara paling pasti untuk tidak pernah selesai menulis. Ini yang saya lakukan.',
                'content' => <<<'MD'
Kebanyakan tulisan selesai bukan karena penulisnya sedang bersemangat, melainkan karena ia punya cara memulai yang tidak bergantung pada semangat.

## Perkecil langkah pertama

Targetkan satu paragraf jelek. Menulis buruk jauh lebih mudah diperbaiki daripada halaman kosong.

## Pisahkan menulis dan menyunting

Saat menulis, jangan menyunting. Saat menyunting, jangan menambah gagasan baru. Dua pekerjaan itu memakai otot yang berbeda.

Lima belas menit setiap pagi lebih berguna daripada tiga jam sekali dalam sebulan.
MD,
            ],
            [
                'title' => 'Warna sebagai informasi, bukan hiasan',
                'cat' => 'Desain antarmuka', 'tags' => ['Tailwind CSS', 'Aksesibilitas'], 'by' => $editor, 'days' => 33, 'featured' => false,
                'excerpt' => 'Setiap warna di antarmuka sebaiknya punya tugas. Kalau tidak, ia hanya menambah kebisingan.',
                'content' => <<<'MD'
Antarmuka yang tenang biasanya memakai sedikit warna, dan setiap warnanya punya arti yang konsisten.

## Beri tugas pada setiap warna

Satu warna untuk tindakan utama, satu untuk peringatan, satu untuk keberhasilan. Jangan memakai warna yang sama untuk dua arti berbeda.

## Jangan hanya mengandalkan warna

Sekitar satu dari dua belas pria mengalami buta warna. Selalu sertakan petunjuk lain seperti ikon, teks, atau pola.

Dengan Tailwind CSS 4, token warna bisa didefinisikan sekali sebagai variabel CSS lalu dipakai di mana saja, termasuk untuk tema gelap.
MD,
            ],
        ];

        $created = [];

        foreach ($posts as $data) {
            $post = new Post;
            $post->fill([
                'title' => $data['title'],
                'excerpt' => $data['excerpt'],
                'content' => $data['content'],
                'category_id' => $cats[$data['cat']]->id,
            ]);
            $post->author_id = $data['by']->id;
            $post->status = PostStatus::Published;
            $post->featured = $data['featured'];
            $post->published_at = now()->subDays($data['days'])->setTime(9, 30);
            $post->save();
            $post->tags()->sync(collect($data['tags'])->map(fn ($t) => $tags[$t]->id)->all());
            $created[] = $post;
        }

        // Satu tulisan terjadwal dan satu draf, agar daftar admin menunjukkan semua status.
        $scheduled = new Post;
        $scheduled->fill([
            'title' => 'Catatan rilis bulan depan',
            'excerpt' => 'Rencana fitur yang akan hadir di rilis berikutnya.',
            'content' => "Tulisan ini dijadwalkan terbit otomatis.\n\n## Yang akan hadir\n\n- Penyempurnaan editor\n- Pustaka media yang lebih cepat",
            'category_id' => $cats['Kebiasaan kerja']->id,
        ]);
        $scheduled->author_id = $editor->id;
        $scheduled->status = PostStatus::Published;
        $scheduled->published_at = now()->addDays(4)->setTime(8, 0);
        $scheduled->save();

        $draft = new Post;
        $draft->fill([
            'title' => 'Panduan kontribusi untuk penulis tamu',
            'excerpt' => 'Draf aturan dan alur pengajuan tulisan dari penulis tamu.',
            'content' => "Draf awal panduan.\n\n## Aturan dasar\n\n1. Tulisan orisinal.\n2. Panjang 600–1.500 kata.",
            'category_id' => $cats['Kebiasaan kerja']->id,
        ]);
        $draft->author_id = $author->id;
        $draft->status = PostStatus::Draft;
        $draft->save();

        $this->seedPages($admin);
        $this->seedViews($created);

        $this->command?->info('Konten demo dibuat: 8 tulisan, 4 kategori, 9 tag, 2 halaman, 3 akun contoh.');
    }

    private function user(string $name, string $email, string $role, string $password, string $bio): User
    {
        $user = User::query()->where('email', $email)->first() ?? new User;
        $user->fill(['name' => $name, 'email' => $email, 'password' => $password, 'bio' => $bio]);
        $user->email_verified_at = now();
        $user->save();
        $user->roles()->sync([Role::query()->where('name', $role)->value('id')]);

        return $user;
    }

    private function seedPages(User $author): void
    {
        $pages = [
            ['Tentang', 1, "Tinta adalah blog dan CMS sederhana yang dibangun dengan Laravel, Inertia, dan React.\n\n## Kenapa Tinta\n\nKami ingin tempat menulis yang tenang: cepat dimuat, enak dibaca, dan mudah dikelola.\n\n## Hubungi kami\n\nKirim pesan ke halo@example.com."],
            ['Privasi', 2, "Kami menghargai privasi Anda.\n\n## Data yang kami simpan\n\nSitus ini hanya menyimpan data yang diperlukan agar berfungsi, seperti sesi masuk untuk pengguna terdaftar. Jumlah pembaca dihitung secara anonim tanpa menyimpan alamat IP."],
        ];

        foreach ($pages as [$title, $order, $content]) {
            $page = new Page;
            $page->fill(['title' => $title, 'content' => $content, 'show_in_nav' => true, 'sort_order' => $order]);
            $page->author_id = $author->id;
            $page->status = PostStatus::Published;
            $page->save();
        }
    }

    /** @param  array<int, Post>  $posts */
    private function seedViews(array $posts): void
    {
        mt_srand(20261201);
        $rows = [];
        $totals = [];

        foreach ($posts as $post) {
            $start = $post->published_at->startOfDay();

            for ($i = 0; $i < 60; $i++) {
                $day = today()->subDays(59 - $i);

                if ($day->lt($start)) {
                    continue;
                }

                $age = abs((int) $day->diffInDays($start));
                $views = (int) round(mt_rand(3, 22) * (1 + 0.35 * sin($i / 4)) * (1 + max(0, 20 - $age) / 20));

                $rows[] = ['post_id' => $post->id, 'viewed_on' => $day->toDateString(), 'views' => $views];
                $totals[$post->id] = ($totals[$post->id] ?? 0) + $views;
            }
        }

        foreach (array_chunk($rows, 200) as $chunk) {
            DB::table('post_views')->insert($chunk);
        }

        foreach ($totals as $id => $total) {
            Post::query()->whereKey($id)->update(['views_count' => $total]);
        }
    }
}
