import { Head, Link, useForm } from '@inertiajs/react';
import { AuthHeading, Notice } from '@/components/auth-heading';
import { PasswordInput } from '@/components/password-input';
import { Button, Field, Input, Switch } from '@/components/ui';

interface Props {
    status?: string | null;
    canResetPassword: boolean;
    demoAccounts: { role: string; email: string; password: string }[] | null;
}

export default function Login({ status, canResetPassword, demoAccounts }: Props) {
    const form = useForm({ email: '', password: '', remember: false });

    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        form.post('/login', { onFinish: () => form.reset('password') });
    };

    return (
        <>
            <Head title="Masuk" />
            <AuthHeading title="Masuk" description="Kelola tulisan, halaman, dan media dari dasbor." />

            {status && <Notice>{status}</Notice>}

            <form onSubmit={submit} className="space-y-5" noValidate>
                <Field label="Email" htmlFor="email" error={form.errors.email}>
                    <Input id="email" type="email" name="email" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} autoComplete="username" autoFocus required invalid={!!form.errors.email} />
                </Field>

                <Field
                    label={
                        <span className="flex items-center justify-between">
                            Kata sandi
                            {canResetPassword && (
                                <Link href="/forgot-password" className="text-[13px] font-semibold text-accent underline-offset-4 hover:underline" tabIndex={-1}>
                                    Lupa kata sandi?
                                </Link>
                            )}
                        </span>
                    }
                    htmlFor="password"
                    error={form.errors.password}
                >
                    <PasswordInput id="password" name="password" value={form.data.password} onChange={(e) => form.setData('password', e.target.value)} autoComplete="current-password" required invalid={!!form.errors.password} />
                </Field>

                <Switch id="remember" checked={form.data.remember} onChange={(v) => form.setData('remember', v)} label="Ingat saya di perangkat ini" />

                <Button type="submit" variant="primary" size="lg" className="w-full" loading={form.processing}>
                    Masuk
                </Button>
            </form>

            {demoAccounts && (
                <div className="mt-10 rounded-xl border border-dashed border-line-strong p-4">
                    <p className="text-sm font-bold">Akun contoh</p>
                    <p className="mb-3 mt-0.5 text-[13px] text-ink-3">Hanya tampil di lingkungan lokal. Klik untuk mengisi formulir.</p>
                    <ul className="space-y-1.5">
                        {demoAccounts.map((account) => (
                            <li key={account.email}>
                                <button
                                    type="button"
                                    onClick={() => form.setData({ email: account.email, password: account.password, remember: false })}
                                    className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-sunken"
                                >
                                    <span className="truncate font-medium">{account.email}</span>
                                    <span className="badge shrink-0">{account.role}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </>
    );
}
