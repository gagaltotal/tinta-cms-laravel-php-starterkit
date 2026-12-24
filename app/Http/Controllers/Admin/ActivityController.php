<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Support\Pagination;
use App\Support\Sql;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ActivityController extends Controller
{
    private const GROUPS = ['auth', 'post', 'page', 'category', 'tag', 'media', 'user', 'role', 'settings'];

    public function __invoke(Request $request): Response
    {
        $this->authorize('activity.view');

        $term = $this->text($request, 'q');
        $group = $request->query('event');
        $group = in_array($group, self::GROUPS, true) ? $group : null;
        $perPage = Pagination::perPage($request);

        $logs = ActivityLog::query()
            ->with('user')
            ->when($term !== '', fn ($q) => $q->whereRaw("description like ? escape '!'", [Sql::like($term)]))
            ->when($group, fn ($q, $g) => $q->where('event', 'like', $g.'.%'))
            ->latest('created_at')
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('admin/activity', [
            'logs' => Pagination::format($logs, fn (ActivityLog $a) => [
                'id' => $a->id,
                'event' => $a->event,
                'description' => $a->description,
                'user' => $a->user?->name,
                'ip' => $a->ip_address,
                'agent' => Str::limit((string) $a->user_agent, 70),
                'created_at' => $a->created_at?->toIso8601String(),
            ]),
            'filters' => ['q' => $term, 'event' => $group, 'per_page' => $perPage],
            'groups' => self::GROUPS,
        ]);
    }
}
