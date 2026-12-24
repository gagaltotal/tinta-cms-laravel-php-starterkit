<?php

namespace App\Support;

use League\CommonMark\Environment\Environment;
use League\CommonMark\Extension\CommonMark\CommonMarkCoreExtension;
use League\CommonMark\Extension\ExternalLink\ExternalLinkExtension;
use League\CommonMark\Extension\GithubFlavoredMarkdownExtension;
use League\CommonMark\Extension\HeadingPermalink\HeadingPermalinkExtension;
use League\CommonMark\MarkdownConverter;

/**
 * Mengubah Markdown dari penulis menjadi HTML yang aman.
 *
 * Pertahanan XSS berlapis:
 *  1. html_input=strip  : HTML mentah (<script>, <iframe>, onerror=...) dibuang.
 *  2. allow_unsafe_links=false : skema javascript:, vbscript:, data: (non-gambar) ditolak.
 *  3. Tautan eksternal otomatis rel="noopener noreferrer nofollow".
 *  4. Content-Security-Policy dengan nonce menolak skrip inline walau sanitasi gagal.
 */
final class Markdown
{
    // Naikkan angka ini bila aturan di bawah berubah, agar cache HTML lama dibuang.
    public const VERSION = 1;

    private static ?MarkdownConverter $converter = null;

    public static function toHtml(?string $markdown): string
    {
        if ($markdown === null || trim($markdown) === '') {
            return '';
        }

        $html = (string) self::converter()->convert($markdown);

        return str_replace('<img ', '<img loading="lazy" decoding="async" ', $html);
    }

    private static function converter(): MarkdownConverter
    {
        if (self::$converter !== null) {
            return self::$converter;
        }

        $environment = new Environment([
            'html_input' => 'strip',
            'allow_unsafe_links' => false,
            'max_nesting_level' => 25,
            'external_link' => [
                'internal_hosts' => array_filter([parse_url((string) config('app.url'), PHP_URL_HOST)]),
                'open_in_new_window' => true,
                'html_class' => 'external',
                'nofollow' => 'external',
                'noopener' => 'external',
                'noreferrer' => 'external',
            ],
            // Awalan "bagian-" mencegah DOM clobbering (id heading tidak bisa menimpa id/variabel halaman).
            'heading_permalink' => [
                'apply_id_to_heading' => true,
                'insert' => 'none',
                'min_heading_level' => 2,
                'max_heading_level' => 3,
                'id_prefix' => 'bagian',
                'fragment_prefix' => 'bagian',
            ],
        ]);

        $environment->addExtension(new CommonMarkCoreExtension);
        $environment->addExtension(new GithubFlavoredMarkdownExtension);
        $environment->addExtension(new ExternalLinkExtension);
        $environment->addExtension(new HeadingPermalinkExtension);

        return self::$converter = new MarkdownConverter($environment);
    }
}
