<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Support\ActivityLogger;
use App\Support\Flash;
use App\Support\Pagination;
use App\Support\Sql;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CategoryController extends Controller
{
    public function index(Request $request): Response
    {
        $this->authorize('categories.manage');
        $term = $this->text($request, 'q');
        $perPage = Pagination::perPage($request);

        $items = Category::query()
            ->withCount('posts')
            ->when($term !== '', fn ($q) => $q->whereRaw("name like ? escape '!'", [Sql::like($term)]))
            ->orderBy('name')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('admin/categories', [
            'items' => Pagination::format($items, fn (Category $c) => [
                'id' => $c->id,
                'name' => $c->name,
                'slug' => $c->slug,
                'description' => $c->description,
                'ink' => $c->ink,
                'color' => $c->inkColor(),
                'posts_count' => $c->posts_count,
            ]),
            'filters' => ['q' => $term, 'per_page' => $perPage],
            'inks' => config('cms.inks'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorize('categories.manage');

        $category = new Category;
        $category->fill($this->validated($request));
        $category->save();

        ActivityLogger::log('category.created', "Membuat kategori “{$category->name}”.", $category);
        Flash::success('Kategori dibuat.');

        return back();
    }

    public function update(Request $request, Category $category): RedirectResponse
    {
        $this->authorize('categories.manage');

        $category->fill($this->validated($request, $category))->save();

        ActivityLogger::log('category.updated', "Mengubah kategori “{$category->name}”.", $category);
        Flash::success('Kategori diperbarui.');

        return back();
    }

    public function destroy(Category $category): RedirectResponse
    {
        $this->authorize('categories.manage');

        $name = $category->name;
        $category->delete();

        ActivityLogger::log('category.deleted', "Menghapus kategori “{$name}”.", properties: ['name' => $name]);
        Flash::success('Kategori dihapus. Tulisan di dalamnya menjadi tanpa kategori.');

        return back();
    }

    private function validated(Request $request, ?Category $category = null): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:80', Rule::unique('categories', 'name')->ignore($category?->getKey())],
            'slug' => ['nullable', 'string', 'max:100', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/', Rule::unique('categories', 'slug')->ignore($category?->getKey())],
            'description' => ['nullable', 'string', 'max:300'],
            'ink' => ['nullable', Rule::in(config('cms.inks'))],
        ]);
    }
}
