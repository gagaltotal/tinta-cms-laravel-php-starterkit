<?php

namespace App\Support;

use GdImage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Pemroses aset identitas situs (favicon & logo header) dengan pagar keamanan
 * yang sama seperti ImageProcessor:
 *  - tipe ditentukan dari isi berkas (getimagesize), bukan nama/ekstensi/MIME klien;
 *  - berkas di-decode lalu di-encode ulang sehingga komentar/EXIF/payload PHP hilang;
 *  - nama berkas dibuat server (UUID) dengan ekstensi pilihan server;
 *  - SVG, PHP, atau format lain di luar JPEG/PNG/WebP selalu ditolak.
 */
final class SiteAssetProcessor
{
    private const MAX_DIMENSION = [
        'favicon' => 512,
        'logo' => 1200,
    ];

    /** Simpan berkas sebagai aset situs dan kembalikan path relatif pada disk public. */
    public function store(UploadedFile $file, string $field, string $kind): string
    {
        @ini_set('memory_limit', '512M');

        $cfg = config('cms.uploads');
        $path = $file->getRealPath();
        $info = $path ? @getimagesize($path) : false;

        if ($info === false || ! in_array($info[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)) {
            $this->fail($field, 'Berkas harus berupa gambar JPEG, PNG, atau WebP yang valid.');
        }

        [$width, $height] = $info;

        if ($width < 1 || $height < 1 || $width * $height > $cfg['max_pixels'] || max($width, $height) > $cfg['max_dimension']) {
            $this->fail($field, 'Resolusi gambar terlalu besar. Perkecil dulu gambarnya (maksimal '.$cfg['max_dimension'].' piksel per sisi).');
        }

        $image = match ($info[2]) {
            IMAGETYPE_JPEG => @imagecreatefromjpeg($path),
            IMAGETYPE_PNG => @imagecreatefrompng($path),
            default => @imagecreatefromwebp($path),
        };

        if (! $image instanceof GdImage) {
            $this->fail($field, 'Gambar rusak atau tidak bisa dibaca.');
        }

        imagepalettetotruecolor($image);

        if ($info[2] === IMAGETYPE_JPEG) {
            $image = $this->orient($image, $path);
        }

        $fitted = $this->fit($image, self::MAX_DIMENSION[$kind] ?? 512);
        [$ext, , $bytes] = $this->encode($fitted, $info[2], $kind === 'favicon');

        $target = 'site/'.$kind.'-'.Str::uuid().'.'.$ext;
        Storage::disk('public')->put($target, $bytes);

        return $target;
    }

    /** Hapus aset lama bila path memang berada di folder aset situs. */
    public function delete(?string $path): void
    {
        if ($path === null || $path === '' || ! str_starts_with($path, 'site/') || str_contains($path, '..')) {
            return;
        }

        Storage::disk('public')->delete($path);
    }

    private function fit(GdImage $image, int $max): GdImage
    {
        $w = imagesx($image);
        $h = imagesy($image);

        if ($w <= $max && $h <= $max) {
            return $image;
        }

        $ratio = min($max / $w, $max / $h);
        $nw = max(1, (int) round($w * $ratio));
        $nh = max(1, (int) round($h * $ratio));

        $copy = imagecreatetruecolor($nw, $nh);
        imagealphablending($copy, false);
        imagesavealpha($copy, true);
        imagefill($copy, 0, 0, imagecolorallocatealpha($copy, 0, 0, 0, 127));
        imagecopyresampled($copy, $image, 0, 0, 0, 0, $nw, $nh, $w, $h);

        return $copy;
    }

    private function orient(GdImage $image, string $path): GdImage
    {
        if (! function_exists('exif_read_data')) {
            return $image;
        }

        $exif = @exif_read_data($path);
        $angle = match ((int) ($exif['Orientation'] ?? 1)) {
            3 => 180,
            6 => -90,
            8 => 90,
            default => 0,
        };

        if ($angle === 0) {
            return $image;
        }

        $rotated = imagerotate($image, $angle, 0);

        return $rotated instanceof GdImage ? $rotated : $image;
    }

    /** @return array{0: string, 1: string} [ekstensi, byte] */
    private function encode(GdImage $image, int $sourceType, bool $preferPng): array
    {
        imagealphablending($image, false);
        imagesavealpha($image, true);

        ob_start();

        if (! $preferPng && function_exists('imagewebp')) {
            imagewebp($image, null, 86);
            $result = ['webp', 'image/webp'];
        } elseif ($sourceType === IMAGETYPE_PNG || $preferPng) {
            imagepng($image, null, 6);
            $result = ['png', 'image/png'];
        } else {
            imagejpeg($image, null, 88);
            $result = ['jpg', 'image/jpeg'];
        }

        return [...$result, (string) ob_get_clean()];
    }

    private function fail(string $field, string $message): never
    {
        throw ValidationException::withMessages([$field => $message]);
    }
}
