<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Permission;
use App\Support\ActivityLogger;
use App\Support\Flash;
use App\Support\Pagination;
use App\Support\Sql;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PermissionController extends Controller
{
    public function index(Request $request): Response
    {
        $this->authorize('viewAny', Permission::class);
        $actor = $request->user();
        $term = $this->text($request, 'q');
        $perPage = Pagination::perPage($request);

        $items = Permission::query()
            ->withCount('roles')
            ->when($term !== '', function ($query) use ($term) {
                $like = Sql::like($term);
                $group = $query->getQuery()->getGrammar()->wrap('group');

                $query->where(function ($q) use ($like, $group) {
                    $q->whereRaw("name like ? escape '!'", [$like])
                        ->orWhereRaw("label like ? escape '!'", [$like])
                        ->orWhereRaw("{$group} like ? escape '!'", [$like]);
                });
            })
            ->orderBy('group')
            ->orderBy('name')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('admin/permissions/index', [
            'items' => Pagination::format($items, fn (Permission $p) => [
                'id' => $p->id,
                'name' => $p->name,
                'label' => $p->label,
                'group' => $p->group,
                'is_system' => $p->isSystem(),
                'roles_count' => $p->roles_count,
                'can' => [
                    'update' => $actor->can('update', $p),
                    'delete' => $actor->can('delete', $p),
                ],
            ]),
            'filters' => ['q' => $term, 'per_page' => $perPage],
            'groups' => Permission::query()->distinct()->orderBy('group')->pluck('group')->all(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorize('create', Permission::class);

        $permission = new Permission;
        $permission->fill($this->validated($request));
        $permission->save();

        ActivityLogger::log('permission.created', "Membuat izin “{$permission->label}”.", $permission);
        Flash::success('Izin dibuat.');

        return back();
    }

    public function update(Request $request, Permission $permission): RedirectResponse
    {
        $this->authorize('update', $permission);

        $permission->fill($this->validated($request, $permission))->save();

        ActivityLogger::log('permission.updated', "Mengubah izin “{$permission->label}”.", $permission);
        Flash::success('Izin diperbarui.');

        return back();
    }

    public function destroy(Permission $permission): RedirectResponse
    {
        $this->authorize('delete', $permission);

        $name = $permission->name;
        $permission->roles()->detach();
        $permission->delete();

        ActivityLogger::log('permission.deleted', "Menghapus izin “{$name}”.", properties: ['name' => $name]);
        Flash::success('Izin dihapus.');

        return back();
    }

    private function validated(Request $request, ?Permission $permission = null): array
    {
        return $request->validate([
            'name' => $permission ? ['prohibited'] : [
                'required', 'string', 'max:80',
                'regex:/^[a-z0-9][a-z0-9_-]*(?:\.[a-z0-9][a-z0-9_-]*)+$/',
                Rule::notIn(Permission::systemNames()),
                Rule::unique('permissions', 'name'),
            ],
            'label' => ['required', 'string', 'max:120'],
            'group' => ['required', 'string', 'max:60'],
        ], [
            'name.regex' => 'Kode izin harus berformat grup.nama dengan huruf kecil, angka, garis bawah, atau tanda hubung. Contoh: laporan.view.',
            'name.not_in' => 'Kode izin tersebut sudah tersedia sebagai izin bawaan.',
        ]);
    }
}
