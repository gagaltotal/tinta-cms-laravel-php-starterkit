<?php

return [
    /*
    | Katalog izin (permission). Format: grup => [nama => label].
    | Nama izin dipakai di Gate, kebijakan (policy), dan seeder peran.
    */
    'permissions' => [
        'Dasbor' => [
            'dashboard.view' => 'Melihat dasbor',
        ],
        'Tulisan' => [
            'posts.view' => 'Melihat daftar tulisan',
            'posts.create' => 'Membuat tulisan',
            'posts.update' => 'Mengubah tulisan',
            'posts.delete' => 'Menghapus tulisan',
            'posts.publish' => 'Menerbitkan tulisan',
            'posts.manage_all' => 'Mengelola tulisan milik orang lain',
        ],
        'Halaman' => [
            'pages.view' => 'Melihat daftar halaman',
            'pages.create' => 'Membuat halaman',
            'pages.update' => 'Mengubah halaman',
            'pages.delete' => 'Menghapus halaman',
        ],
        'Taksonomi' => [
            'categories.manage' => 'Mengelola kategori',
            'tags.manage' => 'Mengelola tag',
        ],
        'Media' => [
            'media.view' => 'Melihat pustaka media',
            'media.upload' => 'Mengunggah media',
            'media.delete' => 'Menghapus media',
        ],
        'Pengguna' => [
            'users.view' => 'Melihat daftar pengguna',
            'users.create' => 'Menambah pengguna',
            'users.update' => 'Mengubah pengguna',
            'users.delete' => 'Menghapus pengguna',
        ],
        'Peran' => [
            'roles.manage' => 'Mengelola peran dan izin',
        ],
        'Sistem' => [
            'settings.manage' => 'Mengubah pengaturan situs',
            'activity.view' => 'Melihat log aktivitas',
        ],
    ],

    /*
    | Peran bawaan. "*" = semua izin, "grup.*" = semua izin berawalan grup,
    | "!izin" = kecualikan.
    */
    'roles' => [
        'super-admin' => [
            'label' => 'Super admin',
            'description' => 'Akses penuh ke seluruh sistem. Tidak bisa dibatasi.',
            'permissions' => ['*'],
        ],
        'admin' => [
            'label' => 'Admin',
            'description' => 'Mengelola konten, pengguna, dan pengaturan situs.',
            'permissions' => ['*', '!roles.manage'],
        ],
        'editor' => [
            'label' => 'Editor',
            'description' => 'Mengelola dan menerbitkan seluruh konten.',
            'permissions' => ['dashboard.view', 'posts.*', 'pages.*', 'categories.manage', 'tags.manage', 'media.*'],
        ],
        'author' => [
            'label' => 'Penulis',
            'description' => 'Menulis dan mengubah tulisannya sendiri sebagai draf.',
            'permissions' => ['dashboard.view', 'posts.view', 'posts.create', 'posts.update', 'posts.delete', 'media.view', 'media.upload'],
        ],
    ],

    'super_admin_role' => 'super-admin',

    'inks' => ['cyan', 'magenta', 'yellow', 'blue', 'green', 'orange', 'violet'],

    // Slug yang tidak boleh dipakai halaman statis (bentrok dengan rute aplikasi).
    'reserved_slugs' => [
        'admin', 'login', 'logout', 'blog', 'kategori', 'tag', 'cari', 'feed', 'sitemap', 'storage',
        'forgot-password', 'reset-password', 'two-factor-challenge', 'user', 'up', 'build', 'api',
        'robots', 'favicon', 'vendor', 'assets',
    ],

    'uploads' => [
        'max_kb' => 5120,
        'max_files' => 10,
        'max_pixels' => 24_000_000,
        'max_dimension' => 8000,
        'resize_to' => 2200,
        'thumb' => 720,
    ],

    // Sumber tambahan untuk Content-Security-Policy, mis. 'img-src' => ['https://cdn.contoh.com'].
    'csp' => [
        'extra' => [],
    ],

    'settings_defaults' => [
        'site_name' => env('APP_NAME', 'Tinta'),
        'site_tagline' => 'Tulisan tentang membangun dan merancang sesuatu.',
        'site_description' => 'Catatan seputar pengembangan web, desain antarmuka, dan kebiasaan kerja yang masuk akal.',
        'footer_text' => 'Seluruh tulisan di situs ini milik penulisnya.',
        'social_instagram' => '',
        'social_github' => '',
        'social_x' => '',
        'site_favicon' => '',
        'site_logo' => '',
        'posts_per_page' => 9,
    ],

    'strict_models' => (bool) env('CMS_STRICT_MODELS', false),
    'seed_demo' => (bool) env('TINTA_SEED_DEMO', true),
    'force_https' => (bool) env('FORCE_HTTPS', false),

    'admin' => [
        'name' => env('ADMIN_NAME', 'Super Admin'),
        'email' => env('ADMIN_EMAIL', 'admin@example.com'),
        'password' => env('ADMIN_PASSWORD'),
    ],
    'demo_password' => 'Tinta#Admin2026',
];
