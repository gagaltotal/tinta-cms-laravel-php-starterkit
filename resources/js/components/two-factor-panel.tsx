import { router, useForm } from '@inertiajs/react';
import { Copy, Eye, EyeOff, RefreshCw, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, ConfirmDialog, Field, Input, Section, Spinner } from '@/components/ui';
import { http, HttpError } from '@/lib/http';
import { useToast } from '@/lib/toast';

interface Props {
    enabled: boolean;
    pending: boolean;
}

/**
 * Pengaturan autentikasi dua langkah (TOTP). Seluruh logika kriptografi ada di
 * Laravel Fortify; komponen ini hanya memanggil endpoint resminya.
 */
export function TwoFactorPanel({ enabled, pending }: Props) {
    const { toast } = useToast();
    const [setup, setSetup] = useState(pending && !enabled);
    const [qr, setQr] = useState<string | null>(null);
    const [secret, setSecret] = useState<string | null>(null);
    const [codes, setCodes] = useState<string[] | null>(null);
    const [revealed, setRevealed] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [starting, setStarting] = useState(false);
    const [disabling, setDisabling] = useState(false);
    const [confirmOff, setConfirmOff] = useState(false);
    const [confirmRegen, setConfirmRegen] = useState(false);
    const form = useForm({ code: '' });

    const fail = (e: unknown) => setError(e instanceof HttpError ? e.firstError : 'Terjadi kesalahan. Muat ulang halaman lalu coba lagi.');

    const loadSetup = useCallback(async () => {
        try {
            const [qrData, secretData] = await Promise.all([http<{ svg: string }>('/user/two-factor-qr-code'), http<{ secretKey: string }>('/user/two-factor-secret-key')]);
            setQr(qrData.svg);
            setSecret(secretData.secretKey);
        } catch (e) {
            fail(e);
        }
    }, []);

    const loadCodes = useCallback(async () => {
        try {
            setCodes(await http<string[]>('/user/two-factor-recovery-codes'));
        } catch (e) {
            fail(e);
        }
    }, []);

    useEffect(() => {
        if (setup && !enabled) void loadSetup();
    }, [setup, enabled, loadSetup]);

    useEffect(() => {
        if (enabled) void loadCodes();
        else setCodes(null);
    }, [enabled, loadCodes]);

    const start = () => {
        setError(null);
        router.post('/user/two-factor-authentication', {}, { preserveScroll: true, onStart: () => setStarting(true), onFinish: () => setStarting(false), onSuccess: () => setSetup(true) });
    };

    const cancel = () => router.delete('/user/two-factor-authentication', { preserveScroll: true, onSuccess: () => (setSetup(false), setQr(null), setSecret(null)) });

    const confirm = () =>
        form.post('/user/confirmed-two-factor-authentication', {
            errorBag: 'confirmTwoFactorAuthentication',
            preserveScroll: true,
            onSuccess: () => (setSetup(false), form.reset(), toast('Autentikasi dua langkah diaktifkan. Simpan kode pemulihan Anda.')),
        });

    const regenerate = () =>
        router.post('/user/two-factor-recovery-codes', {}, { preserveScroll: true, onSuccess: () => (setConfirmRegen(false), void loadCodes(), toast('Kode pemulihan baru dibuat.')) });

    const disable = () =>
        router.delete('/user/two-factor-authentication', {
            preserveScroll: true,
            onStart: () => setDisabling(true),
            onFinish: () => setDisabling(false),
            onSuccess: () => (setConfirmOff(false), setCodes(null), toast('Autentikasi dua langkah dinonaktifkan.', 'info')),
        });

    const copy = async (text: string, message: string) => {
        try {
            await navigator.clipboard.writeText(text);
            toast(message);
        } catch {
            toast('Tidak bisa menyalin otomatis.', 'error');
        }
    };

    return (
        <Section
            title="Autentikasi dua langkah"
            description="Tambahkan lapisan keamanan kedua: selain kata sandi, login butuh kode dari aplikasi autentikator di ponsel Anda."
        >
            <div className="mb-5 flex items-center gap-3">
                <Badge variant={enabled ? 'success' : setup ? 'warning' : 'neutral'}>
                    <ShieldCheck className="size-3.5" aria-hidden /> {enabled ? 'Aktif' : setup ? 'Menunggu konfirmasi' : 'Nonaktif'}
                </Badge>
            </div>

            {error && <p className="field-error mb-4">{error}</p>}

            {!enabled && !setup && (
                <div className="space-y-4">
                    <p className="max-w-xl text-sm leading-relaxed text-ink-2">Sangat disarankan untuk akun yang punya akses ke dasbor. Anda butuh aplikasi seperti Google Authenticator, 1Password, atau Authy.</p>
                    <Button variant="primary" onClick={start} loading={starting}>
                        Aktifkan autentikasi dua langkah
                    </Button>
                </div>
            )}

            {!enabled && setup && (
                <div className="grid gap-8 md:grid-cols-[auto_1fr]">
                    <div className="mx-auto md:mx-0">
                        {qr ? (
                            <div className="rounded-xl bg-white p-3 shadow-[4px_4px_0_0_var(--line-strong)] [&>svg]:size-44" dangerouslySetInnerHTML={{ __html: qr }} />
                        ) : (
                            <div className="flex size-46 items-center justify-center rounded-xl border border-line">
                                <Spinner />
                            </div>
                        )}
                    </div>
                    <div className="min-w-0 space-y-5">
                        <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-ink-2">
                            <li>Pindai kode QR dengan aplikasi autentikator.</li>
                            <li>Atau masukkan kunci ini secara manual.</li>
                            <li>Ketik kode 6 digit yang muncul untuk mengonfirmasi.</li>
                        </ol>
                        {secret && (
                            <button type="button" onClick={() => copy(secret, 'Kunci disalin.')} className="inline-flex max-w-full items-center gap-2 rounded-lg bg-sunken px-3 py-2 font-mono text-sm" title="Salin kunci">
                                <span className="truncate">{secret}</span>
                                <Copy className="size-3.5 shrink-0 text-ink-3" aria-hidden />
                            </button>
                        )}
                        <form
                            onSubmit={(event) => {
                                event.preventDefault();
                                confirm();
                            }}
                            className="max-w-xs space-y-4"
                        >
                            <Field label="Kode dari aplikasi" htmlFor="tf-code" error={form.errors.code}>
                                <Input id="tf-code" value={form.data.code} onChange={(e) => form.setData('code', e.target.value.replace(/\D/g, ''))} inputMode="numeric" maxLength={6} autoComplete="one-time-code" invalid={!!form.errors.code} className="text-center text-lg font-semibold tracking-[0.4em]" />
                            </Field>
                            <div className="flex gap-2">
                                <Button type="submit" variant="primary" loading={form.processing} disabled={form.data.code.length !== 6}>
                                    Konfirmasi
                                </Button>
                                <Button onClick={cancel}>Batal</Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {enabled && (
                <div className="space-y-6">
                    <div>
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-sm font-bold">Kode pemulihan</h3>
                            <div className="flex gap-1.5">
                                <Button size="sm" variant="ghost" onClick={() => setRevealed((v) => !v)}>
                                    {revealed ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
                                    {revealed ? 'Sembunyikan' : 'Tampilkan'}
                                </Button>
                                {codes && (
                                    <Button size="sm" variant="ghost" onClick={() => copy(codes.join('\n'), 'Kode pemulihan disalin.')}>
                                        <Copy className="size-4" aria-hidden /> Salin
                                    </Button>
                                )}
                                <Button size="sm" variant="ghost" onClick={() => setConfirmRegen(true)}>
                                    <RefreshCw className="size-4" aria-hidden /> Buat ulang
                                </Button>
                            </div>
                        </div>
                        <p className="mb-3 text-sm text-ink-2">Simpan di pengelola kata sandi. Tiap kode hanya berlaku sekali dan menjadi satu-satunya jalan masuk bila ponsel Anda hilang.</p>
                        <div className="grid gap-1.5 rounded-xl border border-line bg-sunken/60 p-4 font-mono text-sm sm:grid-cols-2">
                            {codes ? codes.map((code) => <span key={code} className={revealed ? '' : 'select-none blur-[5px]'}>{code}</span>) : <Spinner />}
                        </div>
                    </div>

                    <div className="border-t border-line pt-5">
                        <Button variant="secondary" onClick={() => setConfirmOff(true)}>
                            Nonaktifkan autentikasi dua langkah
                        </Button>
                    </div>
                </div>
            )}

            <ConfirmDialog open={confirmOff} onClose={() => setConfirmOff(false)} onConfirm={disable} processing={disabling} title="Nonaktifkan 2FA?" description="Akun Anda akan kembali hanya dilindungi kata sandi. Anda bisa mengaktifkannya lagi kapan saja." confirmLabel="Nonaktifkan" />
            <ConfirmDialog open={confirmRegen} onClose={() => setConfirmRegen(false)} onConfirm={regenerate} title="Buat ulang kode pemulihan?" description="Kode lama akan langsung tidak berlaku. Pastikan Anda menyimpan kode yang baru." confirmLabel="Buat ulang" danger={false} />
        </Section>
    );
}
