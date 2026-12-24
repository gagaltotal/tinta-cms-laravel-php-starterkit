<?php

namespace App\Http\Controllers\Admin;

use App\Enums\PostStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\PageRequest;
use App\Models\Page;
use App\Support\ActivityLogger;
use App\Support\Flash;
use App\Support\Pagination;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Inertia\Inertia;
use Inertia\Response;

class PageController extends Controller
{
    public function index(Request $request): Response
    {
        $this->authorize('viewAny', Page::class);
        $user = $request->user();
        $perPage = Pagination::perPage($request);

        $pages = Page::query()->orderBy('sort_order')->orderBy('title')->paginate($perPage)->withQueryString();

        return Inertia::render('admin/pages/index', [
            'pages' => Pagination::format($pages, fn (Page $p) => [
                'id' => $p->id,
                'title' => $p->title,
                'slug' => $p->slug,
                'status' => $p->status->value,
                'status_label' => $p->status->label(),
                'show_in_nav' => $p->show_in_nav,
                'updated_at' => $p->updated_at?->toIso8601String(),
                'view_url' => $p->status === PostStatus::Published ? route('page.show', $p->slug, false) : null,
                'can' => ['update' => $user->can('update', $p), 'delete' => $user->can('delete', $p)],
            ]),
            'filters' => ['per_page' => $perPage],
        ]);
    }

    public function create(): Response
    {
        $this->authorize('create', Page::class);

        return Inertia::render('admin/pages/form', ['page' => null]);
    }

    public function store(PageRequest $request): RedirectResponse
    {
        $page = $this->persist(new Page, $request);

        ActivityLogger::log('page.created', "Membuat halaman “{$page->title}”.", $page);
        Flash::success('Halaman disimpan.');

        return redirect()->route('admin.pages.edit', $page);
    }

    public function edit(Page $page): Response
    {
        $this->authorize('update', $page);

        return Inertia::render('admin/pages/form', ['page' => [
            'id' => $page->id,
            'title' => $page->title,
            'slug' => $page->slug,
            'content' => $page->content,
            'status' => $page->status->value,
            'show_in_nav' => $page->show_in_nav,
            'sort_order' => $page->sort_order,
            'meta_title' => $page->meta_title,
            'meta_description' => $page->meta_description,
            'updated_at' => $page->updated_at?->toIso8601String(),
            'view_url' => $page->status === PostStatus::Published ? route('page.show', $page->slug, false) : null,
        ]]);
    }

    public function update(PageRequest $request, Page $page): RedirectResponse
    {
        $page = $this->persist($page, $request);

        ActivityLogger::log('page.updated', "Mengubah halaman “{$page->title}”.", $page);
        Flash::success('Perubahan disimpan.');

        return redirect()->route('admin.pages.edit', $page);
    }

    public function destroy(Page $page): RedirectResponse
    {
        $this->authorize('delete', $page);

        $title = $page->title;
        $page->delete();

        ActivityLogger::log('page.deleted', "Menghapus halaman “{$title}”.", properties: ['title' => $title]);
        Flash::success('Halaman dihapus.');

        return redirect()->route('admin.pages.index');
    }

    private function persist(Page $page, PageRequest $request): Page
    {
        $data = $request->validated();

        $page->fill(Arr::only($data, ['title', 'slug', 'content', 'meta_title', 'meta_description']));
        $page->show_in_nav = (bool) ($data['show_in_nav'] ?? false);
        $page->sort_order = (int) ($data['sort_order'] ?? 0);
        $page->status = PostStatus::from($data['status']);

        if (! $page->exists) {
            $page->author_id = $request->user()->getKey();
        }

        $page->save();

        return $page;
    }
}
