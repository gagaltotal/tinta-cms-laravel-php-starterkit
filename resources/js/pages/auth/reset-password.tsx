import { Head, useForm } from '@inertiajs/react';
import { AuthHeading } from '@/components/auth-heading';
import { PasswordInput } from '@/components/password-input';
import { Button, Field, Input } from '@/components/ui';

interface Props {
    email: string;
    token: string;
    passwordRules: string;
}

export default function ResetPassword({ email, token, passwordRules }: Props) {
    const form = useForm({ token, email, password: '', password_confirmation: '' });

    return (
        <>
            <Head title="Atur ulang kata sandi" />
            <AuthHeading title="Kata sandi baru" description="Pilih kata sandi yang kuat: minimal 12 karakter dengan huruf besar, huruf kecil, angka, dan simbol." />

            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    form.post('/reset-password', { onFinish: () => form.reset('password', 'password_confirmation') });
                }}
                className="space-y-5"
                noValidate
            >
                <Field label="Email" htmlFor="email" error={form.errors.email}>
                    <Input id="email" type="email" name="email" value={form.data.email} readOnly autoComplete="username" invalid={!!form.errors.email} />
                </Field>
                <Field label="Kata sandi baru" htmlFor="password" error={form.errors.password}>
                    <PasswordInput id="password" name="password" value={form.data.password} onChange={(e) => form.setData('password', e.target.value)} autoComplete="new-password" passwordrules={passwordRules} autoFocus required invalid={!!form.errors.password} />
                </Field>
                <Field label="Ulangi kata sandi" htmlFor="password_confirmation" error={form.errors.password_confirmation}>
                    <PasswordInput id="password_confirmation" name="password_confirmation" value={form.data.password_confirmation} onChange={(e) => form.setData('password_confirmation', e.target.value)} autoComplete="new-password" required />
                </Field>
                {form.errors.token && <p className="field-error">{form.errors.token}</p>}
                <Button type="submit" variant="primary" size="lg" className="w-full" loading={form.processing}>
                    Simpan kata sandi
                </Button>
            </form>
        </>
    );
}
