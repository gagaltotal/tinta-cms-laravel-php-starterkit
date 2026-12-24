<?php

namespace App\Http\Controllers\Admin;

use App\Enums\PostStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\PostRequest;
use App\Models\Category;
use App\Models\Post;
use App\Models\Tag;
use App\Models\User;
use App\Support\ActivityLogger;
use App\Support\Flash;
use App\Support\Pagination;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PostController extends Controller
{
    private const SORTABLE = ['title', 'status', 'published_at', 'updated_at', 'views_count'];

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', Post::class);
        $user = $request->user();

        $status = $request->query('status');
        $perPage = Pagination::perPage($request);
        $filters = [
            'q' => $this->text($request, 'q'),
            'status' => in_array($status, array_column(PostStatus::cases(), 'value'), true) ? $status : null,
            'category' => (int) $request->query('category') ?: null,
            'sort' => in_array($request->query('sort'), self::SORTABLE, true) ? $request->query('sort') : 'updated_at',
            'dir' => $request->query('dir') === 'asc' ? 'asc' : 'desc',
            'per_page' => $perPage,
        ];

        $posts = Post::query()
            ->visibleTo($user)
            ->with(['category', 'author'])
            ->search($filters['q'])
            ->when($filters['status'], fn ($q, $s) => $q->where('status', $s))
            ->when($filters['category'], fn ($q, $c) => $q->where('category_id', $c))
            ->orderBy($filters['sort'], $filters['dir'])
            ->orderByDesc('id')
            ->paginate($perPage)
            ->withQueryString();

        $counts = Post::query()->visibleTo($user)
            ->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status');

        return Inertia::render('admin/posts/index', [
            'posts' => Pagination::format($posts, fn (Post $p) => $this->row($p, $user)),
            'filters' => $filters,
            'counts' => [
                'all' => (int) $counts->sum(),
                ...collect(PostStatus::cases())->mapWithKeys(fn ($s) => [$s->value => (int) ($counts[$s->value] ?? 0)])->all(),
            ],
            'categories' => Category::query()->orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function create(Request $request): Response
    {
        $this->authorize('create', Post::class);

        return Inertia::render('admin/posts/form', $this->formProps($request->user(), null));
    }

    public function store(PostRequest $request): RedirectResponse
    {
        $post = $this->persist(new Post, $request);

        ActivityLogger::log('post.created', "Membuat tulisan “{$post->title}”.", $post);
        Flash::success('Tulisan disimpan.');

        return redirect()->route('admin.posts.edit', $post);
    }

    public function edit(Request $request, Post $post): Response
    {
        $this->authorize('update', $post);

        return Inertia::render('admin/posts/form', $this->formProps($request->user(), $post));
    }

    public function update(PostRequest $request, Post $post): RedirectResponse
    {
        $post = $this->persist($post, $request);

        ActivityLogger::log('post.updated', "Mengubah tulisan “{$post->title}”.", $post);
        Flash::success('Perubahan disimpan.');

        return redirect()->route('admin.posts.edit', $post);
    }

    public function destroy(Post $post): RedirectResponse
    {
        $this->authorize('delete', $post);

        $title = $post->title;
        $post->delete();

        ActivityLogger::log('post.deleted', "Menghapus tulisan “{$title}”.", properties: ['title' => $title]);
        Flash::success('Tulisan dihapus.');

        return redirect()->route('admin.posts.index');
    }

    private function persist(Post $post, PostRequest $request): Post
    {
        $data = $request->validated();
        $user = $request->user();
        $creating = ! $post->exists;
        $canPublish = $user->can('publish', Post::class);

        $requested = PostStatus::from($data['status']);
        $current = $creating ? PostStatus::Draft : $post->status;

        // Parameter tampering: mengubah status (terbit/arsip) mewajibkan izin khusus,
        // apa pun yang dikirim klien.
        if ($requested !== $current && ! $canPublish) {
            throw ValidationException::withMessages(['status' => 'Anda tidak memiliki izin untuk mengubah status tulisan.']);
        }

        DB::transaction(function () use ($post, $data, $user, $creating, $canPublish, $requested) {
            $post->fill(Arr::only($data, ['title', 'slug', 'excerpt', 'content', 'category_id', 'cover_id', 'meta_title', 'meta_description']));

            if ($creating) {
                $post->author_id = $user->getKey();
            }

            $post->status = $requested;

            if ($canPublish) {
                $post->featured = (bool) ($data['featured'] ?? false);
            } elseif ($creating) {
                $post->featured = false;
            }

            $date = filled($data['published_at'] ?? null) ? Carbon::parse($data['published_at']) : null;
            $post->published_at = $requested === PostStatus::Published
                ? ($date ?? $post->published_at ?? now())
                : ($date ?? $post->published_at);

            $post->save();
            $post->tags()->sync($this->tagIds($data['tags'] ?? []));
        });

        return $post;
    }

    /** @param  array<int, string>  $names */
    private function tagIds(array $names): array
    {
        return collect($names)
            ->map(fn ($name) => trim((string) $name))
            ->filter()
            ->unique(fn (string $name) => Str::lower($name))
            ->take(10)
            ->map(function (string $name) {
                $slug = Str::slug($name);

                return $slug === '' ? null : Tag::query()->firstOrCreate(['slug' => $slug], ['name' => $name])->getKey();
            })
            ->filter()
            ->unique()
            ->values()
            ->all();
    }

    private function row(Post $post, User $user): array
    {
        return [
            'id' => $post->id,
            'title' => $post->title,
            'slug' => $post->slug,
            'status' => $post->status->value,
            'status_label' => $post->status->label(),
            'scheduled' => $post->isScheduled(),
            'featured' => $post->featured,
            'category' => $post->category?->name,
            'author' => $post->author?->name,
            'views' => $post->views_count,
            'published_at' => $post->published_at?->toIso8601String(),
            'updated_at' => $post->updated_at?->toIso8601String(),
            'view_url' => $post->status === PostStatus::Published && ! $post->isScheduled() ? route('blog.show', $post->slug, false) : null,
            'can' => [
                'update' => $user->can('update', $post),
                'delete' => $user->can('delete', $post),
            ],
        ];
    }

    private function formProps(User $user, ?Post $post): array
    {
        $post?->load(['cover', 'tags', 'author']);

        return [
            'post' => $post ? [
                'id' => $post->id,
                'title' => $post->title,
                'slug' => $post->slug,
                'excerpt' => $post->excerpt,
                'content' => $post->content,
                'category_id' => $post->category_id,
                'cover' => $post->cover?->asArray(),
                'tags' => $post->tags->pluck('name')->all(),
                'status' => $post->status->value,
                'published_at' => $post->published_at?->format('Y-m-d\TH:i'),
                'featured' => $post->featured,
                'meta_title' => $post->meta_title,
                'meta_description' => $post->meta_description,
                'author' => $post->author?->name,
                'updated_at' => $post->updated_at?->toIso8601String(),
                'view_url' => $post->status === PostStatus::Published && ! $post->isScheduled() ? route('blog.show', $post->slug, false) : null,
            ] : null,
            'categories' => Category::query()->orderBy('name')->get(['id', 'name']),
            'tag_suggestions' => Tag::query()->orderBy('name')->pluck('name')->all(),
            'statuses' => PostStatus::options(),
            'can_publish' => $user->can('publish', Post::class),
            'can_upload' => $user->can('create', \App\Models\Media::class),
        ];
    }
}
