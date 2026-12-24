import { Head, useForm } from '@inertiajs/react';
import { useState } from 'react';
import { AuthHeading } from '@/components/auth-heading';
import { Button, Field, Input } from '@/components/ui';

export default function TwoFactorChallenge() {
    const [recovery, setRecovery] = useState(false);
    const form = useForm({ code: '', recovery_code: '' });

    const toggle = () => {
        setRecovery((v) => !v);
        form.reset();
        form.clearErrors();
    };

    return (
        <>
            <Head title="Verifikasi dua langkah" />
            <AuthHeading
                title="Verifikasi dua langkah"
                description={recovery ? 'Masukkan salah satu kode pemulihan darurat yang Anda simpan saat mengaktifkan 2FA.' : 'Buka aplikasi autentikator Anda lalu masukkan kode 6 digit yang tampil.'}
            />

            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    form.post('/two-factor-challenge');
                }}
                className="space-y-5"
                noValidate
            >
                {recovery ? (
                    <Field label="Kode pemulihan" htmlFor="recovery_code" error={form.errors.recovery_code}>
                        <Input id="recovery_code" name="recovery_code" value={form.data.recovery_code} onChange={(e) => form.setData('recovery_code', e.target.value)} autoComplete="one-time-code" autoFocus required invalid={!!form.errors.recovery_code} />
                    </Field>
                ) : (
                    <Field label="Kode autentikator" htmlFor="code" error={form.errors.code}>
                        <Input
                            id="code"
                            name="code"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            maxLength={6}
                            value={form.data.code}
                            onChange={(e) => form.setData('code', e.target.value.replace(/\D/g, ''))}
                            autoComplete="one-time-code"
                            className="text-center text-xl font-semibold tracking-[0.5em]"
                            autoFocus
                            required
                            invalid={!!form.errors.code}
                        />
                    </Field>
                )}
                <Button type="submit" variant="primary" size="lg" className="w-full" loading={form.processing}>
                    Verifikasi
                </Button>
            </form>

            <button type="button" onClick={toggle} className="mt-8 text-sm font-semibold text-accent underline-offset-4 hover:underline">
                {recovery ? 'Pakai kode dari aplikasi autentikator' : 'Pakai kode pemulihan'}
            </button>
        </>
    );
}
