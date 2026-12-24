import { Head, Link, useForm } from '@inertiajs/react';
import { ChevronLeft } from 'lucide-react';
import { Button, Field, Input, Section, Textarea } from '@/components/ui';
import { cn } from '@/lib/utils';

interface Props {
    role: { id: number; name: string; label: string; description: string | null; is_system: boolean; permissions: string[] } | null;
    catalog: { group: string; items: { name: string; label: string; allowed: boolean }[] }[];
}

export default function RoleForm({ role, catalog }: Props) {
    const editing = role !== null;
    const form = useForm({
        name: role?.name ?? '',
        label: role?.label ?? '',
        description: role?.description ?? '',
        permissions: role?.permissions ?? ([] as string[]),
    });

    const selected = new Set(form.data.permissions);
    const toggle = (name: string) => form.setData('permissions', selected.has(name) ? form.data.permissions.filter((p) => p !== name) : [...form.data.permissions, name]);

    const toggleGroup = (items: Props['catalog'][number]['items']) => {
        const allowed = items.filter((i) => i.allowed).map((i) => i.name);
        const all = allowed.every((n) => selected.has(n));
        form.setData('permissions', all ? form.data.permissions.filter((p) => !allowed.includes(p)) : [...new Set([...form.data.permissions, ...allowed])]);
    };

    const submit = () => {
        // Saat mengubah, nama peran tidak dikirim (tidak bisa diganti).
        if (editing) form.transform(({ name: _name, ...rest }) => rest as typeof form.data);
        if (editing) form.put(`/admin/roles/${role.id}`);
        else form.post('/admin/roles');
    };

    return (
        <>
            <Head title={editing ? `Ubah peran: ${role.label}` : 'Peran baru'} />
            <Link href="/admin/roles" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
                <ChevronLeft className="size-4" aria-hidden /> Semua peran
            </Link>
            <h1 className="mb-8 text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-3xl">{editing ? 'Ubah peran' : 'Peran baru'}</h1>

            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    submit();
                }}
                className="max-w-4xl space-y-6"
                noValidate
            >
                <Section title="Identitas peran">
                    <div className="grid gap-5 sm:grid-cols-2">
                        <Field label="Nama tampilan" htmlFor="label" error={form.errors.label}>
                            <Input id="label" value={form.data.label} onChange={(e) => form.setData('label', e.target.value)} maxLength={80} autoFocus invalid={!!form.errors.label} />
                        </Field>
                        <Field label="Kode peran" htmlFor="name" error={form.errors.name} hint={editing ? 'Kode tidak bisa diubah setelah dibuat.' : 'Huruf kecil, angka, dan tanda hubung. Contoh: kontributor.'}>
                            <Input id="name" value={form.data.name} onChange={(e) => form.setData('name', e.target.value.toLowerCase())} readOnly={editing} disabled={editing} maxLength={60} invalid={!!form.errors.name} />
                        </Field>
                        <div className="sm:col-span-2">
                            <Field label="Deskripsi" htmlFor="description" error={form.errors.description} optional>
                                <Textarea id="description" rows={2} value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} maxLength={255} />
                            </Field>
                        </div>
                    </div>
                </Section>

                <Section title="Izin" description={`${form.data.permissions.length} izin dipilih. Izin yang tidak Anda miliki tidak bisa diberikan ke peran lain.`}>
                    {form.errors.permissions && <p className="field-error mb-4">{form.errors.permissions}</p>}
                    <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
                        {catalog.map((group) => {
                            const allowed = group.items.filter((i) => i.allowed);
                            const allOn = allowed.length > 0 && allowed.every((i) => selected.has(i.name));
                            return (
                                <fieldset key={group.group} className="min-w-0">
                                    <legend className="mb-2 flex w-full items-center justify-between text-sm font-bold">
                                        {group.group}
                                        {allowed.length > 0 && (
                                            <button type="button" onClick={() => toggleGroup(group.items)} className="text-xs font-semibold text-accent underline-offset-4 hover:underline">
                                                {allOn ? 'Kosongkan' : 'Pilih semua'}
                                            </button>
                                        )}
                                    </legend>
                                    <ul className="space-y-1">
                                        {group.items.map((item) => (
                                            <li key={item.name}>
                                                <label className={cn('flex items-start gap-3 rounded-lg px-2 py-1.5', item.allowed ? 'cursor-pointer hover:bg-sunken' : 'cursor-not-allowed opacity-50')} title={item.allowed ? undefined : 'Anda tidak memiliki izin ini'}>
                                                    <input type="checkbox" checked={selected.has(item.name)} disabled={!item.allowed} onChange={() => toggle(item.name)} className="mt-0.5 size-4 accent-[var(--ink)]" />
                                                    <span className="min-w-0">
                                                        <span className="block text-sm font-medium">{item.label}</span>
                                                        <span className="block text-xs text-ink-3">{item.name}</span>
                                                    </span>
                                                </label>
                                            </li>
                                        ))}
                                    </ul>
                                </fieldset>
                            );
                        })}
                    </div>
                </Section>

                <div className="flex gap-3">
                    <Button type="submit" variant="primary" size="lg" loading={form.processing}>
                        {editing ? 'Simpan perubahan' : 'Buat peran'}
                    </Button>
                    <Link href="/admin/roles" className="btn btn-secondary btn-lg">
                        Batal
                    </Link>
                </div>
            </form>
        </>
    );
}
