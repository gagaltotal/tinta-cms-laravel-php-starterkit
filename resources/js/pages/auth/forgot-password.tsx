import { Head, Link, useForm } from '@inertiajs/react';
import { AuthHeading, Notice } from '@/components/auth-heading';
import { Button, Field, Input } from '@/components/ui';

interface Props {
    status?: string | null;
    statusVariant?: 'success' | 'danger' | null;
}

export default function ForgotPassword({ status, statusVariant }: Props) {
    const form = useForm({ email: '' });
    const variant = statusVariant === 'danger' ? 'danger' : 'success';

    return (
        <>
            <Head title="Lupa kata sandi" />
            <AuthHeading title="Lupa kata sandi" description="Masukkan email akun Anda. Jika terdaftar, kami kirimkan tautan untuk membuat kata sandi baru." />

            {status && <Notice variant={variant}>{status}</Notice>}

            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    form.post('/forgot-password');
                }}
                className="space-y-5"
                noValidate
            >
                <Field label="Email" htmlFor="email" error={form.errors.email}>
                    <Input id="email" type="email" name="email" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} autoComplete="email" autoFocus required invalid={!!form.errors.email} />
                </Field>
                <Button type="submit" variant="primary" size="lg" className="w-full" loading={form.processing}>
                    Kirim tautan
                </Button>
            </form>

            <p className="mt-8 text-sm text-ink-2">
                Ingat kata sandinya?{' '}
                <Link href="/login" className="font-semibold text-accent underline-offset-4 hover:underline">
                    Kembali masuk
                </Link>
            </p>
        </>
    );
}
