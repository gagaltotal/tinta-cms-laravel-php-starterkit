<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Category;
use App\Models\Media;
use App\Models\Post;
use App\Models\PostView;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    private const DAYS = 30;

    public function __invoke(Request $request): Response|RedirectResponse
    {
        $user = $request->user();

        if (! $user->can('dashboard.view')) {
            return redirect()->route('admin.profile.edit');
        }

        $counts = Post::query()->visibleTo($user)->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status');
        $scheduled = Post::query()->visibleTo($user)->where('status', 'published')->where('published_at', '>', now())->count();

        $from = today()->subDays(self::DAYS - 1);
        $current = $this->viewsByDay($user, $from, today());
        $previous = $this->viewsByDay($user, $from->subDays(self::DAYS), $from->subDay());

        return Inertia::render('admin/dashboard', [
            'stats' => [
                'posts_total' => (int) $counts->sum(),
                'posts_published' => max(0, (int) ($counts['published'] ?? 0) - $scheduled),
                'posts_scheduled' => $scheduled,
                'posts_draft' => (int) ($counts['draft'] ?? 0),
                'views_current' => (int) array_sum($current),
                'views_previous' => (int) array_sum($previous),
                'categories' => Category::query()->count(),
                'users' => $user->can('users.view') ? User::query()->count() : null,
                'media' => $user->can('media.view') ? Media::query()->count() : null,
            ],
            'days' => self::DAYS,
            // Dimuat setelah halaman tampil (deferred) agar dasbor terasa cepat.
            'chart' => Inertia::defer(fn () => $this->chart($user, $from)),
            'top_posts' => Inertia::defer(fn () => $this->topPosts($user, $from)),
            'recent_posts' => $this->recentPosts($user),
            'activity' => $user->can('activity.view') ? $this->activity() : null,
        ]);
    }

    /** @return array<string, int> tanggal (Y-m-d) => jumlah tayangan */
    private function viewsByDay(User $user, CarbonInterface $from, CarbonInterface $to): array
    {
        return PostView::query()
            ->join('posts', 'posts.id', '=', 'post_views.post_id')
            ->whereBetween('post_views.viewed_on', [$from->toDateString(), $to->toDateString()])
            ->when(! $user->hasPermission('posts.manage_all'), fn ($q) => $q->where('posts.author_id', $user->getKey()))
            ->groupBy('post_views.viewed_on')
            ->selectRaw('post_views.viewed_on as day, sum(post_views.views) as total')
            ->pluck('total', 'day')
            ->map(fn ($v) => (int) $v)
            ->all();
    }

    private function chart(User $user, CarbonInterface $from): array
    {
        $current = $this->viewsByDay($user, $from, today());
        $previous = $this->viewsByDay($user, $from->subDays(self::DAYS), $from->subDay());

        $labels = $currentSeries = $previousSeries = [];

        for ($i = 0; $i < self::DAYS; $i++) {
            $day = $from->addDays($i);
            $labels[] = $day->toDateString();
            $currentSeries[] = $current[$day->toDateString()] ?? 0;
            $previousSeries[] = $previous[$day->subDays(self::DAYS)->toDateString()] ?? 0;
        }

        return ['labels' => $labels, 'current' => $currentSeries, 'previous' => $previousSeries];
    }

    private function topPosts(User $user, CarbonInterface $from): array
    {
        return Post::query()
            ->visibleTo($user)
            ->withSum(['views as period_views' => fn ($q) => $q->where('viewed_on', '>=', $from->toDateString())], 'views')
            ->orderByDesc('period_views')
            ->limit(5)
            ->get()
            ->filter(fn (Post $p) => (int) $p->period_views > 0)
            ->map(fn (Post $p) => [
                'id' => $p->id,
                'title' => $p->title,
                'views' => (int) $p->period_views,
                'url' => $user->can('update', $p) ? route('admin.posts.edit', $p, false) : null,
            ])
            ->values()
            ->all();
    }

    private function recentPosts(User $user): array
    {
        return Post::query()->visibleTo($user)->with('category')->latest('updated_at')->limit(5)->get()
            ->map(fn (Post $p) => [
                'id' => $p->id,
                'title' => $p->title,
                'status' => $p->status->value,
                'status_label' => $p->status->label(),
                'scheduled' => $p->isScheduled(),
                'category' => $p->category?->name,
                'updated_at' => $p->updated_at?->toIso8601String(),
                'url' => $user->can('update', $p) ? route('admin.posts.edit', $p, false) : null,
            ])->all();
    }

    private function activity(): array
    {
        return ActivityLog::query()->with('user')->latest('created_at')->latest('id')->limit(6)->get()
            ->map(fn (ActivityLog $a) => [
                'id' => $a->id,
                'description' => $a->description,
                'user' => $a->user?->name,
                'created_at' => $a->created_at?->toIso8601String(),
            ])->all();
    }
}
