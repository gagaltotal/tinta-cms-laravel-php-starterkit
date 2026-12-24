import { Head, useForm } from '@inertiajs/react';
import { AuthHeading } from '@/components/auth-heading';
import { PasswordInput } from '@/components/password-input';
import { Button, Field } from '@/components/ui';

export default function ConfirmPassword() {
    const form = useForm({ password: '' });

    return (
        <>
            <Head title="Konfirmasi kata sandi" />
            <AuthHeading title="Konfirmasi kata sandi" description="Ini area sensitif. Masukkan kata sandi Anda sekali lagi untuk melanjutkan." />

            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    form.post('/user/confirm-password', { onFinish: () => form.reset('password') });
                }}
                className="space-y-5"
                noValidate
            >
                <Field label="Kata sandi" htmlFor="password" error={form.errors.password}>
                    <PasswordInput id="password" name="password" value={form.data.password} onChange={(e) => form.setData('password', e.target.value)} autoComplete="current-password" autoFocus required invalid={!!form.errors.password} />
                </Field>
                <Button type="submit" variant="primary" size="lg" className="w-full" loading={form.processing}>
                    Konfirmasi
                </Button>
            </form>
        </>
    );
}
