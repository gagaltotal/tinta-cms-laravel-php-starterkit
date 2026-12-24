import { Head, Link, router, useForm } from '@inertiajs/react';
import { ChevronLeft, ImagePlus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { GenerativeCover } from '@/components/generative-cover';
import { MarkdownEditor, type EditorHandle } from '@/components/markdown-editor';
import { MediaPicker } from '@/components/media-picker';
import { TagInput } from '@/components/tag-input';
import { btn, Button, ConfirmDialog, Field, Input, Select, Switch, Textarea } from '@/components/ui';
import { formatDateTime, slugify } from '@/lib/utils';
import type { MediaItem } from '@/types';

interface PostData {
    id: number;
    title: string;
    slug: string;
    excerpt: string | null;
    content: string;
    category_id: number | null;
    cover: MediaItem | null;
    tags: string[];
    status: string;
    published_at: string | null;
    featured: boolean;
    meta_title: string | null;
    meta_description: string | null;
    author: string | null;
    updated_at: string | null;
    view_url: string | null;
}

interface Props {
    post: PostData | null;
    categories: { id: number; name: string }[];
    tag_suggestions: string[];
    statuses: { value: string; label: string }[];
    can_publish: boolean;
    can_upload: boolean;
}

export default function PostForm({ post, categories, tag_suggestions, statuses, can_publish, can_upload }: Props) {
    const editing = post !== null;
    const editor = useRef<EditorHandle>(null);
    const [cover, setCover] = useState<MediaItem | null>(post?.cover ?? null);
    const [picker, setPicker] = useState<'cover' | 'inline' | null>(null);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const form = useForm({
        title: post?.title ?? '',
        slug: post?.slug ?? '',
        excerpt: post?.excerpt ?? '',
        content: post?.content ?? '',
        category_id: post?.category_id ? String(post.category_id) : '',
        cover_id: (post?.cover?.id ?? null) as number | null,
        tags: post?.tags ?? ([] as string[]),
        status: post?.status ?? 'draft',
        published_at: post?.published_at ?? '',
        featured: post?.featured ?? false,
        meta_title: post?.meta_title ?? '',
        meta_description: post?.meta_description ?? '',
    });

    const submit = () => {
        form.transform((data) => ({ ...data, category_id: data.category_id === '' ? null : Number(data.category_id) }));
        const options = { preserveScroll: true };
        if (editing) form.put(`/admin/posts/${post.id}`, options);
        else form.post('/admin/posts', options);
    };

    // Ctrl/Cmd+S menyimpan; peringatan bila menutup tab dengan perubahan belum tersimpan.
    const latest = useRef(submit);
    latest.current = submit;
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
                event.preventDefault();
                latest.current();
            }
        };
        const onUnload = (event: BeforeUnloadEvent) => {
            if (form.isDirty) event.preventDefault();
        };
        window.addEventListener('keydown', onKey);
        window.addEventListener('beforeunload', onUnload);
        return () => {
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('beforeunload', onUnload);
        };
    }, [form.isDirty]);

    const pick = (item: MediaItem) => {
        if (picker === 'cover') {
            setCover(item);
            form.setData('cover_id', item.id);
        } else {
            const alt = (item.alt || item.name).replace(/[[\]]/g, '');
            editor.current?.insert(`![${alt}](${item.url})`);
        }
    };

    const slugPlaceholder = slugify(form.data.title) || 'dibuat-otomatis-dari-judul';
    const serpTitle = form.data.meta_title || form.data.title || 'Judul tulisan';
    const serpDescription = form.data.meta_description || form.data.excerpt || 'Deskripsi singkat akan tampil di hasil pencarian.';

    return (
        <>
            <Head title={editing ? `Ubah: ${post.title}` : 'Tulisan baru'} />

            <Link href="/admin/posts" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
                <ChevronLeft className="size-4" aria-hidden /> Semua tulisan
            </Link>

            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-3xl">{editing ? 'Ubah tulisan' : 'Tulisan baru'}</h1>
                    {editing && (
                        <p className="mt-1.5 text-sm text-ink-3">
                            Oleh {post.author ?? 'Redaksi'}, terakhir disimpan {formatDateTime(post.updated_at)}
                        </p>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    {post?.view_url && (
                        <a href={post.view_url} target="_blank" rel="noopener" className={btn('secondary')}>
                            Lihat di situs
                        </a>
                    )}
                    <Button variant="primary" onClick={submit} loading={form.processing} title="Ctrl+S">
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
                        <input
                            value={form.data.title}
                            onChange={(e) => form.setData('title', e.target.value)}
                            placeholder="Judul tulisan"
                            aria-label="Judul tulisan"
                            maxLength={180}
                            aria-invalid={!!form.errors.title || undefined}
                            className="input h-14 text-2xl font-bold tracking-tight"
                        />
                    </Field>

                    <Field label="Alamat (slug)" htmlFor="slug" error={form.errors.slug} hint={editing ? 'Mengubah slug mengubah alamat tulisan ini.' : 'Kosongkan agar dibuat otomatis dari judul.'}>
                        <div className="flex items-center overflow-hidden rounded-[10px] border border-line-strong bg-panel focus-within:border-accent">
                            <span className="select-none bg-sunken px-3 py-2.5 text-sm text-ink-3">/blog/</span>
                            <input id="slug" value={form.data.slug} onChange={(e) => form.setData('slug', e.target.value.toLowerCase())} placeholder={slugPlaceholder} maxLength={200} className="h-10 min-w-0 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-ink-3" />
                        </div>
                    </Field>

                    <Field label="Ringkasan" htmlFor="excerpt" error={form.errors.excerpt} hint={`${form.data.excerpt.length}/400. Tampil di daftar tulisan dan hasil pencarian.`} optional>
                        <Textarea id="excerpt" rows={2} value={form.data.excerpt} onChange={(e) => form.setData('excerpt', e.target.value)} maxLength={400} invalid={!!form.errors.excerpt} />
                    </Field>

                    <div>
                        <span className="label">Isi tulisan</span>
                        <MarkdownEditor ref={editor} value={form.data.content} onChange={(v) => form.setData('content', v)} error={form.errors.content} onPickImage={() => setPicker("inline")} />
                    </div>

                    <details className="panel group">
                        <summary className="flex list-none items-center justify-between px-5 py-4 text-base font-bold [&::-webkit-details-marker]:hidden">
                            Pengaturan SEO
                            <span className="text-sm font-medium text-ink-3 group-open:hidden">Buka</span>
                        </summary>
                        <div className="space-y-5 border-t border-line px-5 py-5">
                            <Field label="Judul SEO" htmlFor="meta_title" error={form.errors.meta_title} hint={`${form.data.meta_title.length}/70. Kosongkan untuk memakai judul tulisan.`} optional>
                                <Input id="meta_title" value={form.data.meta_title} onChange={(e) => form.setData('meta_title', e.target.value)} maxLength={70} />
                            </Field>
                            <Field label="Deskripsi SEO" htmlFor="meta_description" error={form.errors.meta_description} hint={`${form.data.meta_description.length}/170`} optional>
                                <Textarea id="meta_description" rows={2} value={form.data.meta_description} onChange={(e) => form.setData('meta_description', e.target.value)} maxLength={170} />
                            </Field>
                            <div className="rounded-xl bg-sunken p-4" aria-label="Pratinjau hasil pencarian">
                                <p className="truncate text-xs text-ink-3">/blog/{form.data.slug || slugPlaceholder}</p>
                                <p className="mt-0.5 truncate text-lg font-semibold text-info">{serpTitle}</p>
                                <p className="mt-0.5 line-clamp-2 text-sm text-ink-2">{serpDescription}</p>
                            </div>
                        </div>
                    </details>
                </div>

                <aside aria-label="Pengaturan tulisan" className="space-y-5 lg:sticky lg:top-20">
                    <section className="panel space-y-5 p-5">
                        <h2 className="text-base font-bold">Penerbitan</h2>
                        <Field label="Status" htmlFor="status" error={form.errors.status} hint={!can_publish ? 'Hanya editor yang bisa menerbitkan. Tulisan Anda tersimpan sebagai draf.' : undefined}>
                            <Select id="status" value={form.data.status} onChange={(e) => form.setData('status', e.target.value)} disabled={!can_publish}>
                                {statuses.map((s) => (
                                    <option key={s.value} value={s.value}>
                                        {s.label}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Tanggal terbit" htmlFor="published_at" error={form.errors.published_at} hint="Kosongkan untuk terbit sekarang. Isi tanggal mendatang untuk menjadwalkan." optional>
                            <Input id="published_at" type="datetime-local" value={form.data.published_at} onChange={(e) => form.setData('published_at', e.target.value)} disabled={!can_publish} />
                        </Field>
                        {can_publish && <Switch id="featured" checked={form.data.featured} onChange={(v) => form.setData('featured', v)} label="Tulisan unggulan" description="Tampil besar di beranda." />}
                        {editing && (
                            <Button variant="ghost" className="-mx-2 w-[calc(100%+1rem)] justify-start text-danger" onClick={() => setConfirmDelete(true)}>
                                <Trash2 className="size-4" aria-hidden /> Hapus tulisan
                            </Button>
                        )}
                    </section>

                    <section className="panel space-y-3 p-5">
                        <h2 className="text-base font-bold">Gambar sampul</h2>
                        <div className="aspect-8/5 overflow-hidden rounded-lg border border-line">
                            {cover ? <img src={cover.thumb_url} alt={cover.alt ?? ''} className="size-full object-cover" /> : <GenerativeCover seed={form.data.slug || slugPlaceholder} />}
                        </div>
                        {!cover && <p className="hint mt-0">Tanpa gambar, situs memakai sampul seni otomatis dari slug.</p>}
                        {form.errors.cover_id && <p className="field-error">{form.errors.cover_id}</p>}
                        <div className="flex gap-2">
                            <Button size="sm" variant="secondary" onClick={() => setPicker('cover')}>
                                <ImagePlus className="size-4" aria-hidden /> {cover ? 'Ganti' : 'Pilih gambar'}
                            </Button>
                            {cover && (
                                <Button size="sm" variant="ghost" onClick={() => (setCover(null), form.setData('cover_id', null))}>
                                    Lepas
                                </Button>
                            )}
                        </div>
                    </section>

                    <section className="panel space-y-5 p-5">
                        <Field label="Kategori" htmlFor="category_id" error={form.errors.category_id}>
                            <Select id="category_id" value={form.data.category_id} onChange={(e) => form.setData('category_id', e.target.value)}>
                                <option value="">Tanpa kategori</option>
                                {categories.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Tag" error={form.errors.tags ?? form.errors['tags.0' as 'tags']}>
                            <TagInput value={form.data.tags} onChange={(tags) => form.setData('tags', tags)} suggestions={tag_suggestions} invalid={!!form.errors.tags} />
                        </Field>
                    </section>
                </aside>
            </form>

            <MediaPicker open={picker !== null} onClose={() => setPicker(null)} onSelect={pick} canUpload={can_upload} />

            {editing && (
                <ConfirmDialog
                    open={confirmDelete}
                    onClose={() => setConfirmDelete(false)}
                    title="Hapus tulisan?"
                    description={`“${post.title}” akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.`}
                    processing={deleting}
                    onConfirm={() => router.delete(`/admin/posts/${post.id}`, { onStart: () => setDeleting(true), onFinish: () => setDeleting(false) })}
                />
            )}
        </>
    );
}
