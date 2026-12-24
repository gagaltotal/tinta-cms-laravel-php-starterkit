import { Head, useForm } from '@inertiajs/react';
import { ImageUp, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button, Field, Input, PageHeader, Section, Switch, Textarea } from '@/components/ui';
import { cn } from '@/lib/utils';

interface Settings {
    site_name: string;
    site_tagline: string;
    site_description: string;
    footer_text: string;
    social_instagram: string;
    social_github: string;
    social_x: string;
    site_favicon: string;
    site_logo: string;
    posts_per_page: number;
}

type TextKey = 'site_name' | 'site_tagline' | 'site_description' | 'footer_text' | 'social_instagram' | 'social_github' | 'social_x';

const assetUrl = (path: string) => (path ? `/storage/${path.replace(/^\/+/, '')}` : null);

export default function SettingsPage({ settings, limits }: { settings: Settings; limits: { max_kb: number } }) {
    const form = useForm({
        site_name: settings.site_name ?? '',
        site_tagline: settings.site_tagline ?? '',
        site_description: settings.site_description ?? '',
        footer_text: settings.footer_text ?? '',
        social_instagram: settings.social_instagram ?? '',
        social_github: settings.social_github ?? '',
        social_x: settings.social_x ?? '',
        posts_per_page: String(settings.posts_per_page ?? 9),
        favicon: null as File | null,
        logo: null as File | null,
        remove_favicon: false,
        remove_logo: false,
    });

    const faviconInput = useRef<HTMLInputElement>(null);
    const logoInput = useRef<HTMLInputElement>(null);
    const [faviconPreview, setFaviconPreview] = useState<string | null>(null);
    const [logoPreview, setLogoPreview] = useState<string | null>(null);

    useEffect(() => {
        if (!form.data.favicon) {
            setFaviconPreview(null);
            return;
        }
        const url = URL.createObjectURL(form.data.favicon);
        setFaviconPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [form.data.favicon]);

    useEffect(() => {
        if (!form.data.logo) {
            setLogoPreview(null);
            return;
        }
        const url = URL.createObjectURL(form.data.logo);
        setLogoPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [form.data.logo]);

    const currentFavicon = assetUrl(settings.site_favicon ?? '');
    const currentLogo = assetUrl(settings.site_logo ?? '');

    const text = (key: TextKey) => ({
        id: key,
        value: form.data[key],
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => form.setData(key, e.target.value),
        invalid: !!form.errors[key],
    });

    const pickFavicon = (file: File | null) => {
        form.setData('favicon', file);
        if (file) form.setData('remove_favicon', false);
    };

    const pickLogo = (file: File | null) => {
        form.setData('logo', file);
        if (file) form.setData('remove_logo', false);
    };

    const submit = () => {
        form.transform((d) => {
            const payload: Record<string, string | number | boolean | File> = {
                _method: 'put',
                site_name: d.site_name,
                site_tagline: d.site_tagline,
                site_description: d.site_description,
                footer_text: d.footer_text,
                social_instagram: d.social_instagram,
                social_github: d.social_github,
                social_x: d.social_x,
                posts_per_page: Number(d.posts_per_page),
            };

            if (d.favicon) payload.favicon = d.favicon;
            else if (d.remove_favicon) payload.remove_favicon = true;

            if (d.logo) payload.logo = d.logo;
            else if (d.remove_logo) payload.remove_logo = true;

            return payload;
        });

        form.post('/admin/settings', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                form.setData('favicon', null);
                form.setData('logo', null);
                form.setData('remove_favicon', false);
                form.setData('remove_logo', false);
                if (faviconInput.current) faviconInput.current.value = '';
                if (logoInput.current) logoInput.current.value = '';
            },
        });
    };

    return (
        <>
            <Head title="Pengaturan situs" />
            <PageHeader title="Pengaturan situs" description="Identitas dan tampilan dasar situs publik." />

            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    submit();
                }}
                className="max-w-3xl space-y-6"
                noValidate
            >
                <Section title="Identitas" description="Tampil di beranda, tab peramban, hasil pencarian, dan RSS.">
                    <div className="space-y-5">
                        <Field label="Nama situs" htmlFor="site_name" error={form.errors.site_name}>
                            <Input {...text('site_name')} maxLength={60} />
                        </Field>
                        <Field label="Slogan" htmlFor="site_tagline" error={form.errors.site_tagline} hint="Menjadi judul besar di beranda. Satu kalimat singkat bekerja paling baik.">
                            <Textarea {...text('site_tagline')} rows={2} maxLength={140} />
                        </Field>
                        <Field label="Deskripsi" htmlFor="site_description" error={form.errors.site_description} hint="Dipakai juga sebagai deskripsi SEO beranda.">
                            <Textarea {...text('site_description')} rows={3} maxLength={300} />
                        </Field>
                        <Field label="Teks footer" htmlFor="footer_text" error={form.errors.footer_text} optional>
                            <Input {...text('footer_text')} maxLength={200} />
                        </Field>
                    </div>
                </Section>

                <Section title="Favicon dan logo" description="Gambar diolah ulang di server. Hanya JPEG, PNG, atau WebP yang diterima; SVG dan berkas lain ditolak.">
                    <div className="grid gap-6 sm:grid-cols-2">
                        <Field label="Favicon" htmlFor="favicon" error={form.errors.favicon} hint={`Ikon tab peramban. Maksimal ${limits?.max_kb ?? 5120} KB, disarankan kotak 512×512.`}>
                            <div className="flex items-start gap-4">
                                <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-sunken">
                                    {faviconPreview || (!form.data.remove_favicon && currentFavicon) ? (
                                        <img src={faviconPreview ?? currentFavicon ?? ''} alt="Pratinjau favicon" className="size-full object-contain" />
                                    ) : (
                                        <ImageUp className="size-5 text-ink-3" aria-hidden />
                                    )}
                                </div>
                                <div className="min-w-0 flex-1 space-y-2">
                                    <input
                                        ref={faviconInput}
                                        id="favicon"
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        className="sr-only"
                                        onChange={(e) => pickFavicon(e.target.files?.[0] ?? null)}
                                    />
                                    <div className="flex flex-wrap gap-2">
                                        <Button size="sm" onClick={() => faviconInput.current?.click()}>
                                            <ImageUp className="size-4" aria-hidden /> Pilih gambar
                                        </Button>
                                        {(form.data.favicon || (currentFavicon && !form.data.remove_favicon)) && (
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                className="text-danger"
                                                onClick={() => {
                                                    pickFavicon(null);
                                                    form.setData('remove_favicon', !!currentFavicon);
                                                    if (faviconInput.current) faviconInput.current.value = '';
                                                }}
                                            >
                                                <Trash2 className="size-4" aria-hidden /> Hapus
                                            </Button>
                                        )}
                                    </div>
                                    <p className={cn('text-xs', form.data.favicon ? 'text-ink-2' : 'text-ink-3')}>{form.data.favicon ? form.data.favicon.name : currentFavicon && !form.data.remove_favicon ? 'Memakai favicon kustom.' : 'Memakai favicon bawaan.'}</p>
                                </div>
                            </div>
                        </Field>

                        <Field label="Logo header" htmlFor="logo" error={form.errors.logo} hint={`Tampil di header situs publik. Maksimal ${limits?.max_kb ?? 5120} KB, disarankan lebar 1200 piksel.`}>
                            <div className="flex items-start gap-4">
                                <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-sunken p-1.5">
                                    {logoPreview || (!form.data.remove_logo && currentLogo) ? (
                                        <img src={logoPreview ?? currentLogo ?? ''} alt="Pratinjau logo" className="size-full object-contain" />
                                    ) : (
                                        <ImageUp className="size-5 text-ink-3" aria-hidden />
                                    )}
                                </div>
                                <div className="min-w-0 flex-1 space-y-2">
                                    <input
                                        ref={logoInput}
                                        id="logo"
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        className="sr-only"
                                        onChange={(e) => pickLogo(e.target.files?.[0] ?? null)}
                                    />
                                    <div className="flex flex-wrap gap-2">
                                        <Button size="sm" onClick={() => logoInput.current?.click()}>
                                            <ImageUp className="size-4" aria-hidden /> Pilih gambar
                                        </Button>
                                        {(form.data.logo || (currentLogo && !form.data.remove_logo)) && (
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                className="text-danger"
                                                onClick={() => {
                                                    pickLogo(null);
                                                    form.setData('remove_logo', !!currentLogo);
                                                    if (logoInput.current) logoInput.current.value = '';
                                                }}
                                            >
                                                <Trash2 className="size-4" aria-hidden /> Hapus
                                            </Button>
                                        )}
                                    </div>
                                    <p className={cn('text-xs', form.data.logo ? 'text-ink-2' : 'text-ink-3')}>{form.data.logo ? form.data.logo.name : currentLogo && !form.data.remove_logo ? 'Memakai logo kustom.' : 'Memakai logo teks bawaan.'}</p>
                                </div>
                            </div>
                        </Field>
                    </div>

                    {currentFavicon && form.data.remove_favicon && !form.data.favicon && (
                        <Switch id="remove-favicon" checked={form.data.remove_favicon} onChange={(checked) => form.setData('remove_favicon', checked)} label="Hapus favicon kustom" description="Berlaku saat pengaturan disimpan." />
                    )}
                    {currentLogo && form.data.remove_logo && !form.data.logo && (
                        <Switch id="remove-logo" checked={form.data.remove_logo} onChange={(checked) => form.setData('remove_logo', checked)} label="Hapus logo header" description="Berlaku saat pengaturan disimpan." />
                    )}
                </Section>

                <Section title="Media sosial" description="Kosongkan yang tidak dipakai. Hanya tautan http(s) yang diterima.">
                    <div className="space-y-5">
                        <Field label="Instagram" htmlFor="social_instagram" error={form.errors.social_instagram} optional>
                            <Input {...text('social_instagram')} type="url" placeholder="https://instagram.com/akun-anda" maxLength={200} />
                        </Field>
                        <Field label="GitHub" htmlFor="social_github" error={form.errors.social_github} optional>
                            <Input {...text('social_github')} type="url" placeholder="https://github.com/akun-anda" maxLength={200} />
                        </Field>
                        <Field label="X" htmlFor="social_x" error={form.errors.social_x} optional>
                            <Input {...text('social_x')} type="url" placeholder="https://x.com/akun-anda" maxLength={200} />
                        </Field>
                    </div>
                </Section>

                <Section title="Blog">
                    <Field label="Tulisan per halaman" htmlFor="posts_per_page" error={form.errors.posts_per_page} hint="Antara 3 dan 30." className="max-w-48">
                        <Input id="posts_per_page" type="number" min={3} max={30} value={form.data.posts_per_page} onChange={(e) => form.setData('posts_per_page', e.target.value)} invalid={!!form.errors.posts_per_page} />
                    </Field>
                </Section>

                <Button type="submit" variant="primary" size="lg" loading={form.processing}>
                    Simpan pengaturan
                </Button>
            </form>
        </>
    );
}
