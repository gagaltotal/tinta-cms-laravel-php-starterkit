import { Head, Link, router, useForm } from '@inertiajs/react';
import { ChevronLeft, Copy, Dices, ShieldOff } from 'lucide-react';
import { useState } from 'react';
import { PasswordInput } from '@/components/password-input';
import { Button, ConfirmDialog, Field, Input, Section, Switch, Textarea } from '@/components/ui';
import { useToast } from '@/lib/toast';
import { cn } from '@/lib/utils';

interface UserData {
    id: number;
    name: string;
    email: string;
    bio: string | null;
    roles: number[];
    is_active: boolean;
    must_change_password: boolean;
    two_factor: boolean;
    is_self: boolean;
}

interface Props {
    user: UserData | null;
    roles: { id: number; name: string; label: string; description: string | null; assignable: boolean }[];
    can_reset_two_factor: boolean;
}

/** Kata sandi acak 18 karakter dari CSPRNG peramban; memenuhi aturan huruf besar/kecil, angka, simbol. */
function generatePassword(): string {
    const sets = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnopqrstuvwxyz', '23456789', '!@#$%^&*-_=+'];
    const all = sets.join('');
    const pick = (chars: string) => chars[crypto.getRandomValues(new Uint32Array(1))[0] % chars.length];
    const chars = [...sets.map(pick), ...Array.from({ length: 14 }, () => pick(all))];
    for (let i = chars.length - 1; i > 0; i--) {
        const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
        [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    return chars.join('');
}

export default function UserForm({ user, roles, can_reset_two_factor }: Props) {
    const editing = user !== null;
    const { toast } = useToast();
    const [confirmReset, setConfirmReset] = useState(false);
    const form = useForm({
        name: user?.name ?? '',
        email: user?.email ?? '',
        password: '',
        bio: user?.bio ?? '',
        roles: user?.roles ?? ([] as number[]),
        is_active: user?.is_active ?? true,
        must_change_password: user?.must_change_password ?? !editing,
    });

    const submit = () => (editing ? form.put(`/admin/users/${user.id}`) : form.post('/admin/users'));
    const toggleRole = (id: number) => form.setData('roles', form.data.roles.includes(id) ? form.data.roles.filter((r) => r !== id) : [...form.data.roles, id]);

    const generate = () => {
        form.setData('password', generatePassword());
        toast('Kata sandi acak dibuat. Salin dan berikan ke pengguna lewat jalur aman.', 'info');
    };

    return (
        <>
            <Head title={editing ? `Ubah: ${user.name}` : 'Tambah pengguna'} />
            <Link href="/admin/users" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
                <ChevronLeft className="size-4" aria-hidden /> Semua pengguna
            </Link>
            <h1 className="mb-8 text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-3xl">{editing ? 'Ubah pengguna' : 'Tambah pengguna'}</h1>

            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    submit();
                }}
                className="max-w-3xl space-y-6"
                noValidate
            >
                <Section title="Akun">
                    <div className="grid gap-5 sm:grid-cols-2">
                        <Field label="Nama" htmlFor="name" error={form.errors.name}>
                            <Input id="name" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} maxLength={120} autoFocus invalid={!!form.errors.name} />
                        </Field>
                        <Field label="Email" htmlFor="email" error={form.errors.email}>
                            <Input id="email" type="email" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} autoComplete="off" invalid={!!form.errors.email} />
                        </Field>
                        <div className="sm:col-span-2">
                            <Field label={editing ? 'Kata sandi baru' : 'Kata sandi'} htmlFor="password" error={form.errors.password} hint={editing ? 'Kosongkan jika tidak ingin mengubahnya.' : 'Minimal 12 karakter dengan huruf besar, huruf kecil, angka, dan simbol.'}>
                                <div className="flex gap-2">
                                    <div className="flex-1">
                                        <PasswordInput id="password" value={form.data.password} onChange={(e) => form.setData('password', e.target.value)} autoComplete="new-password" invalid={!!form.errors.password} />
                                    </div>
                                    <Button variant="secondary" onClick={generate} title="Buat kata sandi acak">
                                        <Dices className="size-4" aria-hidden /> Acak
                                    </Button>
                                    {form.data.password && (
                                        <Button icon variant="secondary" aria-label="Salin kata sandi" onClick={() => navigator.clipboard.writeText(form.data.password).then(() => toast('Kata sandi disalin.'))}>
                                            <Copy className="size-4" aria-hidden />
                                        </Button>
                                    )}
                                </div>
                            </Field>
                        </div>
                        <div className="sm:col-span-2">
                            <Field label="Profil singkat" htmlFor="bio" error={form.errors.bio} hint="Tampil di kotak penulis pada tulisan." optional>
                                <Textarea id="bio" rows={2} value={form.data.bio} onChange={(e) => form.setData('bio', e.target.value)} maxLength={500} />
                            </Field>
                        </div>
                    </div>
                </Section>

                <Section title="Peran" description={user?.is_self ? 'Anda tidak bisa mengubah peran atau status akun sendiri.' : 'Peran menentukan menu dan tindakan yang tersedia. Anda hanya bisa memberikan peran yang izinnya tidak melebihi izin Anda.'}>
                    {form.errors.roles && <p className="field-error mb-3">{form.errors.roles}</p>}
                    <ul className="space-y-2">
                        {roles.map((role) => {
                            const checked = form.data.roles.includes(role.id);
                            const disabled = !role.assignable || !!user?.is_self;
                            return (
                                <li key={role.id}>
                                    <label className={cn('flex items-start gap-3 rounded-xl border p-4 transition-colors', checked ? 'border-ink bg-sunken/60' : 'border-line', disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-ink-3')}>
                                        <input type="checkbox" checked={checked} disabled={disabled} onChange={() => toggleRole(role.id)} className="mt-1 size-4 accent-ink" />
                                        <span className="min-w-0">
                                            <span className="block text-sm font-bold">{role.label}</span>
                                            {role.description && <span className="mt-0.5 block text-sm text-ink-2">{role.description}</span>}
                                            {!role.assignable && !user?.is_self && <span className="mt-1 block text-xs text-warning">Peran ini melebihi izin Anda.</span>}
                                        </span>
                                    </label>
                                </li>
                            );
                        })}
                    </ul>
                </Section>

                <Section title="Status akun">
                    <div className="space-y-5">
                        <Switch id="is_active" checked={form.data.is_active} onChange={(v) => form.setData('is_active', v)} disabled={!!user?.is_self} label="Akun aktif" description="Akun nonaktif langsung dikeluarkan dan tidak bisa masuk." />
                        <Switch id="must_change" checked={form.data.must_change_password} onChange={(v) => form.setData('must_change_password', v)} label="Wajib ganti kata sandi saat masuk berikutnya" description="Disarankan untuk akun baru yang kata sandinya Anda bagikan." />
                    </div>
                </Section>

                {can_reset_two_factor && (
                    <Section title="Autentikasi dua langkah" description="Pengguna ini mengaktifkan 2FA. Reset hanya jika ia kehilangan ponsel dan kode pemulihannya.">
                        <Button variant="secondary" onClick={() => setConfirmReset(true)}>
                            <ShieldOff className="size-4" aria-hidden /> Reset 2FA
                        </Button>
                    </Section>
                )}

                <div className="flex gap-3">
                    <Button type="submit" variant="primary" size="lg" loading={form.processing}>
                        {editing ? 'Simpan perubahan' : 'Tambah pengguna'}
                    </Button>
                    <Link href="/admin/users" className="btn btn-secondary btn-lg">
                        Batal
                    </Link>
                </div>
            </form>

            {user && (
                <ConfirmDialog
                    open={confirmReset}
                    onClose={() => setConfirmReset(false)}
                    title="Reset autentikasi dua langkah?"
                    description={`${user.name} akan bisa masuk hanya dengan kata sandi sampai mengaktifkan 2FA lagi. Pastikan permintaan ini benar berasal dari pemilik akun.`}
                    confirmLabel="Reset 2FA"
                    onConfirm={() => router.delete(`/admin/users/${user.id}/two-factor`, { preserveScroll: true, onSuccess: () => setConfirmReset(false) })}
                />
            )}
        </>
    );
}
