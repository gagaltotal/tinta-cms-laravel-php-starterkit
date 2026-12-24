<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\UserRequest;
use App\Models\Role;
use App\Models\User;
use App\Policies\UserPolicy;
use App\Support\ActivityLogger;
use App\Support\Flash;
use App\Support\Pagination;
use App\Support\Sql;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $this->authorize('viewAny', User::class);
        $actor = $request->user();
        $term = $this->text($request, 'q');
        $role = (int) $request->query('role') ?: null;
        $perPage = Pagination::perPage($request);

        $users = User::query()
            ->with('roles')
            ->when($term !== '', fn ($q) => $q->where(fn ($w) => $w
                ->whereRaw("name like ? escape '!'", [Sql::like($term)])
                ->orWhereRaw("email like ? escape '!'", [Sql::like($term)])))
            ->when($role, fn ($q) => $q->whereHas('roles', fn ($r) => $r->whereKey($role)))
            ->orderBy('name')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('admin/users/index', [
            'users' => Pagination::format($users, fn (User $u) => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'initials' => $u->initials(),
                'is_active' => $u->is_active,
                'two_factor' => $u->hasEnabledTwoFactorAuthentication(),
                'roles' => $u->roles->map(fn (Role $r) => ['name' => $r->name, 'label' => $r->label])->values()->all(),
                'last_login_at' => $u->last_login_at?->toIso8601String(),
                'is_self' => $u->is($actor),
                'can' => ['update' => $actor->can('update', $u), 'delete' => $actor->can('delete', $u)],
            ]),
            'filters' => ['q' => $term, 'role' => $role, 'per_page' => $perPage],
            'roles' => Role::query()->orderBy('label')->get(['id', 'label']),
        ]);
    }

    public function create(Request $request): Response
    {
        $this->authorize('create', User::class);

        return Inertia::render('admin/users/form', $this->formProps($request->user(), null));
    }

    public function store(UserRequest $request): RedirectResponse
    {
        $actor = $request->user();
        $data = $request->validated();
        $roleIds = $this->assignableRoleIds($actor, $data['roles'] ?? []);

        $user = DB::transaction(function () use ($data, $roleIds) {
            $user = new User;
            $user->fill(Arr::only($data, ['name', 'email', 'password', 'bio']));
            $user->is_active = (bool) ($data['is_active'] ?? true);
            $user->must_change_password = (bool) ($data['must_change_password'] ?? false);
            $user->save();
            $user->roles()->sync($roleIds);

            return $user;
        });

        ActivityLogger::log('user.created', "Menambah pengguna {$user->email}.", $user);
        Flash::success('Pengguna ditambahkan.');

        return redirect()->route('admin.users.index');
    }

    public function edit(Request $request, User $user): Response
    {
        $this->authorize('update', $user);

        return Inertia::render('admin/users/form', $this->formProps($request->user(), $user));
    }

    public function update(UserRequest $request, User $user): RedirectResponse
    {
        $actor = $request->user();
        $data = $request->validated();
        $self = $user->is($actor);

        DB::transaction(function () use ($user, $data, $actor, $self) {
            $user->fill(Arr::only($data, ['name', 'email', 'bio']));

            if (filled($data['password'] ?? null)) {
                $user->password = $data['password'];
            }

            // Mengubah peran/status diri sendiri dilarang: mencegah eskalasi hak dan kuncian tidak sengaja.
            if (! $self) {
                $roleIds = $this->assignableRoleIds($actor, $data['roles'] ?? [], $user);
                $active = (bool) ($data['is_active'] ?? false);

                $this->guardLastSuperAdmin($user, demoting: ! $active || ! $this->keepsSuperAdmin($roleIds));

                $user->is_active = $active;
                $user->roles()->sync($roleIds);
            }

            if (isset($data['must_change_password'])) {
                $user->must_change_password = (bool) $data['must_change_password'];
            }

            $user->save();
        });

        ActivityLogger::log('user.updated', "Mengubah pengguna {$user->email}.", $user);
        Flash::success('Pengguna diperbarui.');

        return redirect()->route('admin.users.index');
    }

    public function destroy(User $user): RedirectResponse
    {
        $this->authorize('delete', $user);

        DB::transaction(function () use ($user) {
            $this->guardLastSuperAdmin($user, demoting: true);
            $user->delete();
        });

        ActivityLogger::log('user.deleted', "Menghapus pengguna {$user->email}.", properties: ['email' => $user->email]);
        Flash::success('Pengguna dihapus.');

        return redirect()->route('admin.users.index');
    }

    /** Pemulihan akun: admin menonaktifkan 2FA bila pengguna kehilangan perangkat autentikatornya. */
    public function resetTwoFactor(User $user): RedirectResponse
    {
        $this->authorize('update', $user);

        $user->forceFill([
            'two_factor_secret' => null,
            'two_factor_recovery_codes' => null,
            'two_factor_confirmed_at' => null,
        ])->save();

        ActivityLogger::log('user.2fa_reset', "Mereset autentikasi dua langkah {$user->email}.", $user);
        Flash::success('Autentikasi dua langkah pengguna direset.');

        return back();
    }

    /**
     * @param  array<int, int|string>  $requested
     * @return array<int, int>
     */
    private function assignableRoleIds(User $actor, array $requested, ?User $target = null): array
    {
        $requested = array_map('intval', $requested);
        $roles = Role::query()->with('permissions')->whereIn('id', $requested)->get();

        foreach ($roles as $role) {
            if (! UserPolicy::canAssign($actor, $role)) {
                throw ValidationException::withMessages(['roles' => "Anda tidak berwenang memberikan peran “{$role->label}”."]);
            }
        }

        return $roles->modelKeys();
    }

    private function keepsSuperAdmin(array $roleIds): bool
    {
        return Role::query()->whereIn('id', $roleIds)->where('name', config('cms.super_admin_role'))->exists();
    }

    /** Selalu sisakan minimal satu super admin aktif. */
    private function guardLastSuperAdmin(User $target, bool $demoting): void
    {
        if (! $demoting || ! $target->isSuperAdmin()) {
            return;
        }

        $others = User::query()
            ->where('is_active', true)
            ->whereKeyNot($target->getKey())
            ->whereHas('roles', fn ($q) => $q->where('name', config('cms.super_admin_role')))
            ->lockForUpdate()
            ->count();

        if ($others === 0) {
            throw ValidationException::withMessages(['roles' => 'Sistem harus memiliki minimal satu super admin yang aktif.']);
        }
    }

    private function formProps(User $actor, ?User $user): array
    {
        $user?->load('roles');

        return [
            'user' => $user ? [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'bio' => $user->bio,
                'roles' => $user->roles->modelKeys(),
                'is_active' => $user->is_active,
                'must_change_password' => $user->must_change_password,
                'two_factor' => $user->hasEnabledTwoFactorAuthentication(),
                'is_self' => $user->is($actor),
            ] : null,
            'roles' => Role::query()->with('permissions')->orderBy('label')->get()->map(fn (Role $r) => [
                'id' => $r->id,
                'name' => $r->name,
                'label' => $r->label,
                'description' => $r->description,
                'assignable' => UserPolicy::canAssign($actor, $r),
            ])->all(),
            'can_reset_two_factor' => $user ? $actor->can('update', $user) && $user->hasEnabledTwoFactorAuthentication() : false,
        ];
    }
}
