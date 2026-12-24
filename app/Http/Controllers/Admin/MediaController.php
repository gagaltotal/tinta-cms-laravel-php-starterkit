<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Media;
use App\Support\ActivityLogger;
use App\Support\Flash;
use App\Support\ImageProcessor;
use App\Support\Pagination;
use App\Support\Sql;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MediaController extends Controller
{
    public function index(Request $request): Response
    {
        $this->authorize('viewAny', Media::class);
        $user = $request->user();
        $term = $this->text($request, 'q');
        $perPage = Pagination::perPage($request);

        $items = $this->query($term)->paginate($perPage)->withQueryString();

        return Inertia::render('admin/media', [
            'items' => Pagination::format($items, fn (Media $m) => [
                ...$m->asArray(),
                'can' => ['update' => $user->can('update', $m), 'delete' => $user->can('delete', $m)],
            ]),
            'filters' => ['q' => $term, 'per_page' => $perPage],
            'limits' => [
                'max_kb' => config('cms.uploads.max_kb'),
                'max_files' => config('cms.uploads.max_files'),
            ],
            'can_upload' => $user->can('create', Media::class),
        ]);
    }

    /** Daftar JSON untuk pemilih media di editor tulisan. */
    public function list(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Media::class);

        $items = $this->query($this->text($request, 'q'))->paginate(18)->withQueryString();

        return response()->json([
            'data' => $items->getCollection()->map(fn (Media $m) => $m->asArray())->values()->all(),
            'next_page' => $items->hasMorePages() ? $items->currentPage() + 1 : null,
        ]);
    }

    public function store(Request $request, ImageProcessor $processor): JsonResponse|RedirectResponse
    {
        $this->authorize('create', Media::class);

        $request->validate([
            'files' => ['required', 'array', 'min:1', 'max:'.config('cms.uploads.max_files')],
            'files.*' => ['file', 'max:'.config('cms.uploads.max_kb'), 'mimetypes:image/jpeg,image/png,image/webp'],
        ]);

        $created = [];

        foreach ($request->file('files') as $file) {
            $media = $processor->store($file, $request->user());
            $created[] = $media;
            ActivityLogger::log('media.uploaded', "Mengunggah media “{$media->original_name}”.", $media);
        }

        if ($request->wantsJson()) {
            return response()->json(['media' => array_map(fn (Media $m) => $m->asArray(), $created)], 201);
        }

        Flash::success(count($created) === 1 ? 'Gambar diunggah.' : count($created).' gambar diunggah.');

        return back();
    }

    public function update(Request $request, Media $media): RedirectResponse
    {
        $this->authorize('update', $media);

        $data = $request->validate(['alt' => ['nullable', 'string', 'max:200']]);
        $media->fill($data)->save();

        Flash::success('Teks alternatif disimpan.');

        return back();
    }

    public function destroy(Media $media): RedirectResponse
    {
        $this->authorize('delete', $media);

        $name = $media->original_name;
        $media->delete();

        ActivityLogger::log('media.deleted', "Menghapus media “{$name}”.", properties: ['name' => $name]);
        Flash::success('Media dihapus.');

        return back();
    }

    private function query(string $term)
    {
        return Media::query()
            ->with('uploader')
            ->when($term !== '', fn ($q) => $q->whereRaw("original_name like ? escape '!'", [Sql::like($term)]))
            ->latest('id');
    }
}
