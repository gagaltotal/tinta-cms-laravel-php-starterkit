import { Head, useForm, usePage } from '@inertiajs/react';
import { PasswordInput } from '@/components/password-input';
import { ProfileTabs } from '@/components/profile-tabs';
import { ThemeSwitcher } from '@/components/theme-toggle';
import { Button, Field, Input, PageHeader, Section, Textarea } from '@/components/ui';
import { formatDateTime } from '@/lib/utils';

interface Props {
    profile: { name: string; email: string; bio: string | null };
    passwordRules: string;
    last_login_at: string | null;
}

export default function ProfileEdit({ profile, passwordRules, last_login_at }: Props) {
    const { auth } = usePage().props;
    const mustChange = auth.user?.must_change_password;

    const info = useForm({ name: profile.name, email: profile.email, bio: profile.bio ?? '', current_password: '' });
    const password = useForm({ current_password: '', password: '', password_confirmation: '' });
    const sessions = useForm({ current_password: '' });

    const emailChanged = info.data.email.trim().toLowerCase() !== profile.email;

    return (
        <>
            <Head title="Profil saya" />
            <PageHeader title="Akun saya" description={last_login_at ? `Terakhir masuk ${formatDateTime(last_login_at)}.` : 'Kelola profil dan keamanan akun Anda.'} />
            <ProfileTabs />

            {mustChange && (
                <div role="alert" className="mb-6 max-w-3xl rounded-xl bg-warning-bg px-5 py-4 text-sm font-medium text-warning">
                    Administrator meminta Anda mengganti kata sandi. Selesaikan dulu sebelum memakai bagian lain dari dasbor.
                </div>
            )}

            <div className="max-w-3xl space-y-6">
                <Section title="Profil" description="Nama dan profil singkat tampil pada tulisan yang Anda terbitkan.">
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            info.put('/admin/profile', { errorBag: 'profile', preserveScroll: true, onSuccess: () => info.setData('current_password', '') });
                        }}
                        className="space-y-5"
                        noValidate
                    >
                        <div className="grid gap-5 sm:grid-cols-2">
                            <Field label="Nama" htmlFor="p-name" error={info.errors.name}>
                                <Input id="p-name" value={info.data.name} onChange={(e) => info.setData('name', e.target.value)} maxLength={120} invalid={!!info.errors.name} />
                            </Field>
                            <Field label="Email" htmlFor="p-email" error={info.errors.email}>
                                <Input id="p-email" type="email" value={info.data.email} onChange={(e) => info.setData('email', e.target.value)} autoComplete="email" invalid={!!info.errors.email} />
                            </Field>
                        </div>
                        <Field label="Profil singkat" htmlFor="p-bio" error={info.errors.bio} hint={`${info.data.bio.length}/500`} optional>
                            <Textarea id="p-bio" rows={3} value={info.data.bio} onChange={(e) => info.setData('bio', e.target.value)} maxLength={500} />
                        </Field>
                        {(emailChanged || info.errors.current_password) && (
                            <Field label="Kata sandi saat ini" htmlFor="p-current" error={info.errors.current_password} hint="Diperlukan untuk mengganti email, karena email dipakai untuk masuk.">
                                <PasswordInput id="p-current" value={info.data.current_password} onChange={(e) => info.setData('current_password', e.target.value)} autoComplete="current-password" invalid={!!info.errors.current_password} />
                            </Field>
                        )}
                        <Button type="submit" variant="primary" loading={info.processing}>
                            Simpan profil
                        </Button>
                    </form>
                </Section>

                <Section title="Ganti kata sandi" description="Setelah diganti, sesi Anda di perangkat lain otomatis berakhir.">
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            password.put('/admin/profile/password', { errorBag: 'password', preserveScroll: true, onSuccess: () => password.reset(), onError: () => password.reset('password', 'password_confirmation') });
                        }}
                        className="space-y-5"
                        noValidate
                    >
                        <Field label="Kata sandi saat ini" htmlFor="pw-current" error={password.errors.current_password}>
                            <PasswordInput id="pw-current" value={password.data.current_password} onChange={(e) => password.setData('current_password', e.target.value)} autoComplete="current-password" invalid={!!password.errors.current_password} />
                        </Field>
                        <div className="grid gap-5 sm:grid-cols-2">
                            <Field label="Kata sandi baru" htmlFor="pw-new" error={password.errors.password} hint="Minimal 12 karakter: huruf besar, kecil, angka, dan simbol.">
                                <PasswordInput id="pw-new" value={password.data.password} onChange={(e) => password.setData('password', e.target.value)} autoComplete="new-password" passwordrules={passwordRules} invalid={!!password.errors.password} />
                            </Field>
                            <Field label="Ulangi kata sandi baru" htmlFor="pw-confirm" error={password.errors.password_confirmation}>
                                <PasswordInput id="pw-confirm" value={password.data.password_confirmation} onChange={(e) => password.setData('password_confirmation', e.target.value)} autoComplete="new-password" />
                            </Field>
                        </div>
                        <Button type="submit" variant="primary" loading={password.processing}>
                            Ganti kata sandi
                        </Button>
                    </form>
                </Section>

                <Section title="Tampilan" description="Pilihan ini tersimpan di peramban ini saja.">
                    <ThemeSwitcher />
                </Section>

                <Section title="Perangkat lain" description="Curiga ada yang memakai akun Anda? Akhiri semua sesi di perangkat lain. Sesi ini tetap aktif.">
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            sessions.post('/admin/profile/logout-others', { errorBag: 'logoutOthers', preserveScroll: true, onFinish: () => sessions.reset() });
                        }}
                        className="flex max-w-lg flex-wrap items-start gap-3"
                        noValidate
                    >
                        <div className="min-w-56 flex-1">
                            <Field error={sessions.errors.current_password}>
                                <PasswordInput value={sessions.data.current_password} onChange={(e) => sessions.setData('current_password', e.target.value)} placeholder="Kata sandi saat ini" aria-label="Kata sandi saat ini" autoComplete="current-password" invalid={!!sessions.errors.current_password} />
                            </Field>
                        </div>
                        <Button type="submit" variant="secondary" loading={sessions.processing} disabled={!sessions.data.current_password}>
                            Akhiri sesi lain
                        </Button>
                    </form>
                </Section>
            </div>
        </>
    );
}
