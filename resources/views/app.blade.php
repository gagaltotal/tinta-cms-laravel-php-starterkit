@php
    $props = $page['props'] ?? [];
    $seo = $props['seo'] ?? [];
    $siteName = $props['site']['name'] ?? config('app.name');
    $title = $seo['title'] ?? null;
    $fullTitle = $title ? $title.' — '.$siteName : $siteName;
    $description = $seo['description'] ?? ($props['site']['description'] ?? '');
    $canonical = $seo['canonical'] ?? url()->current();
    $image = $seo['image'] ?? null;
    $favicon = (string) ($props['site']['favicon'] ?? '/favicon.svg');
    if ($favicon === '' || ! str_starts_with($favicon, '/') || str_starts_with($favicon, '//')) {
        $favicon = '/favicon.svg';
    }
    $noindex = ($seo['noindex'] ?? false) || str_starts_with($page['component'], 'admin/') || str_starts_with($page['component'], 'auth/');
@endphp
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="color-scheme" content="light dark">
        <meta name="description" content="{{ $description }}">
        @if ($noindex)
            <meta name="robots" content="noindex, nofollow">
        @else
            <link rel="canonical" href="{{ $canonical }}">
            <meta property="og:site_name" content="{{ $siteName }}">
            <meta property="og:locale" content="id_ID">
            <meta property="og:type" content="{{ $seo['type'] ?? 'website' }}">
            <meta property="og:title" content="{{ $fullTitle }}">
            <meta property="og:description" content="{{ $description }}">
            <meta property="og:url" content="{{ $canonical }}">
            @if ($image)
                <meta property="og:image" content="{{ url($image) }}">
            @endif
            <meta name="twitter:card" content="{{ $image ? 'summary_large_image' : 'summary' }}">
            <link rel="alternate" type="application/rss+xml" title="{{ $siteName }}" href="{{ url('/feed.xml') }}">
        @endif
        <link rel="icon" href="{{ $favicon }}" @if (str_ends_with($favicon, '.svg')) type="image/svg+xml" @endif>

        {{-- Menentukan tema sebelum halaman dicat agar tidak berkedip. Memakai nonce CSP. --}}
        <script nonce="{{ Vite::cspNonce() }}">
            (function () {
                try {
                    var t = localStorage.getItem('tinta-theme') || 'system';
                    var dark = t === 'dark' || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
                    document.documentElement.classList.toggle('dark', dark);
                    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
                } catch (e) {}
            })();
        </script>

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        <x-inertia::head>
            <title>{{ $fullTitle }}</title>
        </x-inertia::head>
    </head>
    <body>
        <x-inertia::app />
        <noscript>
            <p style="font-family: system-ui, sans-serif; padding: 2rem;">Situs ini membutuhkan JavaScript untuk ditampilkan.</p>
        </noscript>
    </body>
</html>
