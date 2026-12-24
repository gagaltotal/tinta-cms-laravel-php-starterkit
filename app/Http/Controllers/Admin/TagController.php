<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Tag;
use App\Support\ActivityLogger;
use App\Support\Flash;
use App\Support\Pagination;
use App\Support\Sql;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class TagController extends Controller
{
    public function index(Request $request): Response
    {
        $this->authorize('tags.manage');
        $term = $this->text($request, 'q');
        $perPage = Pagination::perPage($request);

        $items = Tag::query()
            ->withCount('posts')
            ->when($term !== '', fn ($q) => $q->whereRaw("name like ? escape '!'", [Sql::like($term)]))
            ->orderBy('name')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('admin/tags', [
            'items' => Pagination::format($items, fn (Tag $t) => [
                'id' => $t->id,
                'name' => $t->name,
                'slug' => $t->slug,
                'posts_count' => $t->posts_count,
            ]),
            'filters' => ['q' => $term, 'per_page' => $perPage],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorize('tags.manage');

        $tag = new Tag;
        $tag->fill($this->validated($request))->save();

        ActivityLogger::log('tag.created', "Membuat tag “{$tag->name}”.", $tag);
        Flash::success('Tag dibuat.');

        return back();
    }

    public function update(Request $request, Tag $tag): RedirectResponse
    {
        $this->authorize('tags.manage');

        $tag->fill($this->validated($request, $tag))->save();

        ActivityLogger::log('tag.updated', "Mengubah tag “{$tag->name}”.", $tag);
        Flash::success('Tag diperbarui.');

        return back();
    }

    public function destroy(Tag $tag): RedirectResponse
    {
        $this->authorize('tags.manage');

        $name = $tag->name;
        $tag->delete();

        ActivityLogger::log('tag.deleted', "Menghapus tag “{$name}”.", properties: ['name' => $name]);
        Flash::success('Tag dihapus.');

        return back();
    }

    private function validated(Request $request, ?Tag $tag = null): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:60', 'regex:/^[\pL\pN][\pL\pN\s\-\.\+#]*$/u', Rule::unique('tags', 'name')->ignore($tag?->getKey())],
            'slug' => ['nullable', 'string', 'max:80', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/', Rule::unique('tags', 'slug')->ignore($tag?->getKey())],
        ]);
    }
}
