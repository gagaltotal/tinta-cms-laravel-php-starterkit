<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use App\Support\ActivityLogger;
use App\Support\Flash;
use App\Support\Pagination;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class RoleController extends Controller
{
    public function index(Request $request): Response
    {
        $this->authorize('viewAny', Role::class);
        $actor = $request->user();
        $perPage = Pagination::perPage($request);

        $roles = Role::query()->withCount(['users', 'permissions'])->orderBy('id')->paginate($perPage)->withQueryString();

        return Inertia::render('admin/roles/index', [
            'roles' => Pagination::format($roles, fn (Role $r) => [
                'id' => $r->id,
                'name' => $r->name,
                'label' => $r->label,
                'description' => $r->description,
                'is_system' => $r->is_system,
                'is_super' => $r->isSuperAdmin(),
                'users_count' => $r->users_count,
                'permissions_count' => $r->isSuperAdmin() ? count(Permission::names()) : $r->permissions_count,
                'can' => ['update' => $actor->can('update', $r), 'delete' => $actor->can('delete', $r)],
            ]),
            'filters' => ['per_page' => $perPage],
            'total_permissions' => count(Permission::names()),
        ]);
    }

    public function create(Request $request): Response
    {
        $this->authorize('create', Role::class);

        return Inertia::render('admin/roles/form', $this->formProps($request->user(), null));
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorize('create', Role::class);

        $data = $this->validated($request);
        $actor = $request->user();

        $role = DB::transaction(function () use ($data, $actor) {
            $role = new Role;
            $role->fill(Arr::only($data, ['name', 'label', 'description']));
            $role->is_system = false;
            $role->save();
            $role->permissions()->sync($this->permissionIds($actor, $data['permissions'] ?? [], null));

            return $role;
        });

        ActivityLogger::log('role.created', "Membuat peran “{$role->label}”.", $role);
        Flash::success('Peran dibuat.');

        return redirect()->route('admin.roles.index');
    }

    public function edit(Request $request, Role $role): Response
    {
        $this->authorize('update', $role);

        return Inertia::render('admin/roles/form', $this->formProps($request->user(), $role));
    }

    public function update(Request $request, Role $role): RedirectResponse
    {
        $this->authorize('update', $role);

        $data = $this->validated($request, $role);
        $actor = $request->user();

        DB::transaction(function () use ($role, $data, $actor) {
            $role->fill(['label' => $data['label'], 'description' => $data['description'] ?? null])->save();
            $role->permissions()->sync($this->permissionIds($actor, $data['permissions'] ?? [], $role));
        });

        ActivityLogger::log('role.updated', "Mengubah peran “{$role->label}”.", $role);
        Flash::success('Peran diperbarui.');

        return redirect()->route('admin.roles.index');
    }

    public function destroy(Role $role): RedirectResponse
    {
        $this->authorize('delete', $role);

        $label = $role->label;
        $role->delete();

        ActivityLogger::log('role.deleted', "Menghapus peran “{$label}”.", properties: ['label' => $label]);
        Flash::success('Peran dihapus.');

        return redirect()->route('admin.roles.index');
    }

    private function validated(Request $request, ?Role $role = null): array
    {
        return $request->validate([
            'name' => $role ? ['prohibited'] : ['required', 'string', 'max:60', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/', Rule::unique('roles', 'name')],
            'label' => ['required', 'string', 'max:80'],
            'description' => ['nullable', 'string', 'max:255'],
            'permissions' => ['nullable', 'array'],
            'permissions.*' => ['string', Rule::in(Permission::names())],
        ], ['name.regex' => 'Nama hanya boleh berisi huruf kecil, angka, dan tanda hubung.']);
    }

    /**
     * Anti eskalasi hak: pengguna non-super-admin tidak bisa memberikan izin yang tidak ia miliki.
     *
     * @param  array<int, string>  $requested
     * @return array<int, int>
     */
    private function permissionIds(User $actor, array $requested, ?Role $role): array
    {
        if (! $actor->isSuperAdmin()) {
            $held = $actor->permissionNames();

            if (collect($requested)->diff($held)->isNotEmpty()) {
                throw ValidationException::withMessages(['permissions' => 'Anda tidak bisa memberikan izin yang tidak Anda miliki.']);
            }

            $kept = $role ? $role->permissions()->pluck('name')->diff($held) : collect();
            $requested = collect($requested)->merge($kept)->unique()->all();
        }

        return Permission::query()->whereIn('name', $requested)->pluck('id')->all();
    }

    private function formProps(User $actor, ?Role $role): array
    {
        $held = $actor->permissionNames();

        return [
            'role' => $role ? [
                'id' => $role->id,
                'name' => $role->name,
                'label' => $role->label,
                'description' => $role->description,
                'is_system' => $role->is_system,
                'permissions' => $role->permissions()->pluck('name')->all(),
            ] : null,
            'catalog' => collect(Permission::catalog())->map(fn (array $items, string $group) => [
                'group' => $group,
                'items' => collect($items)->map(fn (string $label, string $name) => [
                    'name' => $name,
                    'label' => $label,
                    'allowed' => $actor->isSuperAdmin() || $held->contains($name),
                ])->values()->all(),
            ])->values()->all(),
        ];
    }
}
