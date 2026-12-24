import { Head, Link, router, useForm } from '@inertiajs/react';
import { ChevronLeft, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { MarkdownEditor, type EditorHandle } from '@/components/markdown-editor';
import { MediaPicker } from '@/components/media-picker';
import { btn, Button, ConfirmDialog, Field, Input, Select, Switch, Textarea } from '@/components/ui';
import { slugify } from '@/lib/utils';

interface PageData {
    id: number;
    title: string;
    slug: string;
    content: string;
    status: string;
    show_in_nav: boolean;
    sort_order: number;
    meta_title: string | null;
    meta_description: string | null;
    view_url: string | null;
}

export default function PageForm({ page }: { page: PageData | null }) {
    const editing = page !== null;
    const editor = useRef<EditorHandle>(null);
    const [picker, setPicker] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const form = useForm({
        title: page?.title ?? '',
        slug: page?.slug ?? '',
        content: page?.content ?? '',
        status: page?.status ?? 'draft',
        show_in_nav: page?.show_in_nav ?? false,
        sort_order: String(page?.sort_order ?? 0),
        meta_title: page?.meta_title ?? '',
        meta_description: page?.meta_description ?? '',
    });

    const submit = () => {
        form.transform((data) => ({ ...data, sort_order: Number(data.sort_order) || 0 }));
        if (editing) form.put(`/admin/pages/${page.id}`, { preserveScroll: true });
        else form.post('/admin/pages', { preserveScroll: true });
    };

    const slugPlaceholder = slugify(form.data.title) || 'dibuat-otomatis-dari-judul';

    return (
        <>
            <Head title={editing ? `Ubah: ${page.title}` : 'Halaman baru'} />
            <Link href="/admin/pages" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
                <ChevronLeft className="size-4" aria-hidden /> Semua halaman
            </Link>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <h1 className="text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-3xl">{editing ? 'Ubah halaman' : 'Halaman baru'}</h1>
                <div className="flex items-center gap-2">
                    {page?.view_url && (
                        <a href={page.view_url} target="_blank" rel="noopener" className={btn('secondary')}>
                            Lihat di situs
                        </a>
                    )}
                    <Button variant="primary" onClick={submit} loading={form.processing}>
                        Simpan
                    </Button>
                </div>
            </div>

            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    submit();
                }}
                className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]"
                noValidate
            >
                <div className="min-w-0 space-y-6">
                    <Field error={form.errors.title}>
                        <input value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} placeholder="Judul halaman" aria-label="Judul halaman" maxLength={180} aria-invalid={!!form.errors.title || undefined} className="input h-14 text-2xl font-bold tracking-tight" />
                    </Field>
                    <Field label="Alamat (slug)" htmlFor="slug" error={form.errors.slug} hint="Kosongkan agar dibuat otomatis. Halaman akan tampil di /alamat-ini.">
                        <div className="flex items-center overflow-hidden rounded-[10px] border border-line-strong bg-panel focus-within:border-accent">
                            <span className="select-none bg-sunken px-3 py-2.5 text-sm text-ink-3">/</span>
                            <input id="slug" value={form.data.slug} onChange={(e) => form.setData('slug', e.target.value.toLowerCase())} placeholder={slugPlaceholder} maxLength={200} className="h-10 min-w-0 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-ink-3" />
                        </div>
                    </Field>
                    <div>
                        <span className="label">Isi halaman</span>
                        <MarkdownEditor ref={editor} value={form.data.content} onChange={(v) => form.setData('content', v)} error={form.errors.content} onPickImage={() => setPicker(true)} minHeight={380} />
                    </div>
                </div>

                <aside aria-label="Pengaturan halaman" className="space-y-5 lg:sticky lg:top-20">
                    <section className="panel space-y-5 p-5">
                        <h2 className="text-base font-bold">Pengaturan</h2>
                        <Field label="Status" htmlFor="status" error={form.errors.status}>
                            <Select id="status" value={form.data.status} onChange={(e) => form.setData('status', e.target.value)}>
                                <option value="draft">Draf</option>
                                <option value="published">Terbit</option>
                            </Select>
                        </Field>
                        <Switch id="show_in_nav" checked={form.data.show_in_nav} onChange={(v) => form.setData('show_in_nav', v)} label="Tampilkan di menu situs" description="Muncul di header dan footer." />
                        <Field label="Urutan di menu" htmlFor="sort_order" error={form.errors.sort_order} hint="Angka kecil tampil lebih dulu.">
                            <Input id="sort_order" type="number" min={0} max={999} value={form.data.sort_order} onChange={(e) => form.setData('sort_order', e.target.value)} />
                        </Field>
                        {editing && (
                            <Button variant="ghost" className="-mx-2 w-[calc(100%+1rem)] justify-start text-danger" onClick={() => setConfirmDelete(true)}>
                                <Trash2 className="size-4" aria-hidden /> Hapus halaman
                            </Button>
                        )}
                    </section>
                    <section className="panel space-y-5 p-5">
                        <h2 className="text-base font-bold">SEO</h2>
                        <Field label="Judul SEO" htmlFor="meta_title" error={form.errors.meta_title} hint={`${form.data.meta_title.length}/70`} optional>
                            <Input id="meta_title" value={form.data.meta_title} onChange={(e) => form.setData('meta_title', e.target.value)} maxLength={70} />
                        </Field>
                        <Field label="Deskripsi SEO" htmlFor="meta_description" error={form.errors.meta_description} hint={`${form.data.meta_description.length}/170`} optional>
                            <Textarea id="meta_description" rows={3} value={form.data.meta_description} onChange={(e) => form.setData('meta_description', e.target.value)} maxLength={170} />
                        </Field>
                    </section>
                </aside>
            </form>

            <MediaPicker
                open={picker}
                onClose={() => setPicker(false)}
                canUpload
                onSelect={(item) => editor.current?.insert(`![${(item.alt || item.name).replace(/[[\]]/g, '')}](${item.url})`)}
            />

            {editing && (
                <ConfirmDialog
                    open={confirmDelete}
                    onClose={() => setConfirmDelete(false)}
                    title="Hapus halaman?"
                    description={`“${page.title}” akan dihapus permanen.`}
                    processing={deleting}
                    onConfirm={() => router.delete(`/admin/pages/${page.id}`, { onStart: () => setDeleting(true), onFinish: () => setDeleting(false) })}
                />
            )}
        </>
    );
}
