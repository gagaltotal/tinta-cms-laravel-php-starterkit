<?php

namespace App\Support;

use App\Models\Media;
use App\Models\User;
use GdImage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Pemroses unggahan gambar. Berkas pengguna TIDAK PERNAH disimpan apa adanya:
 *  - tipe ditentukan dari isi berkas (getimagesize), bukan nama/ekstensi/MIME klien;
 *  - gambar di-decode lalu di-encode ulang (membuang EXIF, komentar, dan payload tersembunyi);
 *  - nama berkas dibuat server (UUID) dengan ekstensi pilihan server;
 *  - resolusi dibatasi untuk mencegah decompression bomb.
 */
final class ImageProcessor
{
    public function store(UploadedFile $file, ?User $uploader = null): Media
    {
        @ini_set('memory_limit', '512M');

        $cfg = config('cms.uploads');
        $path = $file->getRealPath();
        $info = $path ? @getimagesize($path) : false;

        if ($info === false || ! in_array($info[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)) {
            $this->fail('Berkas bukan gambar JPEG, PNG, atau WebP yang valid.');
        }

        [$width, $height] = $info;

        if ($width < 1 || $height < 1 || $width * $height > $cfg['max_pixels'] || max($width, $height) > $cfg['max_dimension']) {
            $this->fail('Resolusi gambar terlalu besar. Perkecil dulu gambarnya (maksimal '.$cfg['max_dimension'].' piksel per sisi).');
        }

        $image = match ($info[2]) {
            IMAGETYPE_JPEG => @imagecreatefromjpeg($path),
            IMAGETYPE_PNG => @imagecreatefrompng($path),
            default => @imagecreatefromwebp($path),
        };

        if (! $image instanceof GdImage) {
            $this->fail('Gambar rusak atau tidak bisa dibaca.');
        }

        imagepalettetotruecolor($image);

        if ($info[2] === IMAGETYPE_JPEG) {
            $image = $this->orient($image, $path);
        }

        $main = $this->fit($image, $cfg['resize_to']);
        $thumb = $this->fit($main, $cfg['thumb']);

        [$ext, $mime, $bytes] = $this->encode($main, $info[2]);

        $base = 'media/'.now()->format('Y/m').'/'.Str::uuid();
        $disk = Storage::disk('public');
        $disk->put("{$base}.{$ext}", $bytes);

        $thumbPath = null;
        if ($thumb !== $main) {
            [, , $thumbBytes] = $this->encode($thumb, $info[2]);
            $thumbPath = "{$base}-thumb.{$ext}";
            $disk->put($thumbPath, $thumbBytes);
        }

        $media = new Media;
        $media->forceFill([
            'uploader_id' => $uploader?->getKey(),
            'disk' => 'public',
            'path' => "{$base}.{$ext}",
            'thumb_path' => $thumbPath,
            'original_name' => $this->displayName($file),
            'mime' => $mime,
            'size' => strlen($bytes),
            'width' => imagesx($main),
            'height' => imagesy($main),
        ])->save();

        return $media;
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

    /** @return array{0: string, 1: string, 2: string} [ekstensi, mime, byte] */
    private function encode(GdImage $image, int $sourceType): array
    {
        imagealphablending($image, false);
        imagesavealpha($image, true);

        ob_start();

        if (function_exists('imagewebp')) {
            imagewebp($image, null, 82);
            $result = ['webp', 'image/webp'];
        } elseif ($sourceType === IMAGETYPE_PNG) {
            imagepng($image, null, 6);
            $result = ['png', 'image/png'];
        } else {
            imagejpeg($image, null, 85);
            $result = ['jpg', 'image/jpeg'];
        }

        return [...$result, (string) ob_get_clean()];
    }

    private function displayName(UploadedFile $file): string
    {
        $name = pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME);
        $name = trim((string) preg_replace('/[^\pL\pN\s._-]+/u', '', $name));

        return Str::limit($name !== '' ? $name : 'gambar', 120, '');
    }

    private function fail(string $message): never
    {
        throw ValidationException::withMessages(['files' => $message]);
    }
}
