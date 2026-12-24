import { Head, router } from '@inertiajs/react';
import { Copy, ImageOff, Search, Trash2, UploadCloud } from 'lucide-react';
import { useRef, useState, type DragEvent } from 'react';
import { Button, ConfirmDialog, EmptyState, Field, Input, Modal, PageHeader, Pagination } from '@/components/ui';
import { useListFilters } from '@/hooks/use-list-filters';
import { useToast } from '@/lib/toast';
import { cn, formatBytes, formatDateTime } from '@/lib/utils';
import type { MediaItem, Paginated } from '@/types';

interface Props {
    items: Paginated<MediaItem>;
    filters: { q: string; per_page: number };
    limits: { max_kb: number; max_files: number };
    can_upload: boolean;
}

export default function Media({ items, filters, limits, can_upload }: Props) {
    const { toast } = useToast();
    const { values, set } = useListFilters('/admin/media', { q: filters.q, per_page: filters.per_page });
    const input = useRef<HTMLInputElement>(null);
    const [progress, setProgress] = useState<number | null>(null);
    const [dragging, setDragging] = useState(false);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [alt, setAlt] = useState('');
    const [saving, setSaving] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const selected = items.data.find((m) => m.id === selectedId) ?? null;

    const upload = (files: FileList | File[]) => {
        const list = Array.from(files);
        if (list.length === 0) return;
        if (list.length > limits.max_files) {
            toast(`Maksimal ${limits.max_files} berkas sekali unggah.`, 'error');
            return;
        }
        router.post('/admin/media', { files: list }, { forceFormData: true, preserveScroll: true, onProgress: (e) => setProgress(e?.percentage ?? 0), onFinish: () => setProgress(null) });
    };

    const onDrop = (event: DragEvent) => {
        event.preventDefault();
        setDragging(false);
        if (can_upload) upload(event.dataTransfer.files);
    };

    const copy = async (text: string) => {
        try {
            await navigator.clipboard.writeText(new URL(text, window.location.origin).toString());
            toast('Alamat gambar disalin.');
        } catch {
            toast('Tidak bisa menyalin otomatis.', 'error');
        }
    };

    const open = (item: MediaItem) => {
        setAlt(item.alt ?? '');
        setSelectedId(item.id);
    };

    return (
        <div onDragOver={(e) => (e.preventDefault(), can_upload && setDragging(true))} onDragLeave={(e) => e.currentTarget === e.target && setDragging(false)} onDrop={onDrop} className="relative">
            <Head title="Media" />
            <PageHeader
                title="Media"
                description={`Gambar JPEG, PNG, atau WebP hingga ${Math.round(limits.max_kb / 1024)} MB. Setiap berkas diproses ulang: metadata dibuang dan dibuat versi ringan otomatis.`}
                actions={
                    can_upload && (
                        <>
                            <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => e.target.files && upload(e.target.files)} />
                            <Button variant="primary" onClick={() => input.current?.click()} loading={progress !== null}>
                                <UploadCloud className="size-4" aria-hidden /> {progress !== null ? `Mengunggah ${Math.round(progress)}%` : 'Unggah gambar'}
                            </Button>
                        </>
                    )
                }
            />

            <div className="relative mb-6 max-w-sm">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" aria-hidden />
                <input value={values.q} onChange={(e) => set('q', e.target.value)} placeholder="Cari nama berkas…" aria-label="Cari media" maxLength={100} className="input pl-10" />
            </div>

            {items.data.length > 0 ? (
                <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                    {items.data.map((item) => (
                        <li key={item.id}>
                            <button type="button" onClick={() => open(item)} className="group block w-full overflow-hidden rounded-xl border border-line bg-panel text-left transition hover:-translate-y-0.5 hover:border-ink hover:shadow-[3px_3px_0_0_var(--line-strong)]">
                                <span className="block aspect-square overflow-hidden bg-sunken">
                                    <img src={item.thumb_url} alt={item.alt ?? ''} loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />
                                </span>
                                <span className="block truncate px-3 pt-2.5 text-[13px] font-semibold">{item.name}</span>
                                <span className="block px-3 pb-2.5 text-xs text-ink-3">
                                    {item.width}×{item.height}, {formatBytes(item.size)}
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            ) : (
                <EmptyState
                    icon={<ImageOff className="size-5" />}
                    title={values.q ? 'Tidak ada media yang cocok' : 'Pustaka media masih kosong'}
                    description={can_upload ? 'Seret gambar ke halaman ini atau gunakan tombol unggah.' : 'Belum ada gambar yang diunggah.'}
                />
            )}
            <Pagination
                meta={items.meta}
                className="mt-8"
                perPage={values.per_page}
                onPerPageChange={(value) => set('per_page', value, true)}
            />

            <div className={cn('pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-paper/85 transition-opacity', dragging ? 'opacity-100' : 'opacity-0')} aria-hidden>
                <div className="rounded-2xl border-2 border-dashed border-accent px-12 py-10 text-xl font-bold text-accent">Lepaskan untuk mengunggah</div>
            </div>

            <Modal
                open={selected !== null}
                onClose={() => setSelectedId(null)}
                size="lg"
                title={
                    <span className="block break-all text-base leading-snug sm:text-lg" title={selected?.name}>
                        {selected?.name ?? ''}
                    </span>
                }
                description={selected ? `${selected.width}×${selected.height} piksel, ${formatBytes(selected.size)}` : undefined}
            >
                {selected && (
                    <div className="grid gap-6 md:grid-cols-[1.2fr_1fr]">
                        <div className="flex items-center justify-center overflow-hidden rounded-xl border border-line bg-sunken p-2">
                            <img src={selected.url} alt={selected.alt ?? ''} className="max-h-[55vh] w-auto rounded-md object-contain" />
                        </div>
                        <div className="space-y-5">
                            <Field label="Alamat gambar" htmlFor="m-url">
                                <div className="flex gap-2">
                                    <Input id="m-url" readOnly value={selected.url} onFocus={(e) => e.target.select()} />
                                    <Button icon variant="secondary" onClick={() => copy(selected.url)} aria-label="Salin alamat">
                                        <Copy className="size-4" aria-hidden />
                                    </Button>
                                </div>
                            </Field>
                            <Field label="Teks alternatif" htmlFor="m-alt" hint="Deskripsi singkat untuk pembaca layar dan saat gambar gagal dimuat." optional>
                                <Input id="m-alt" value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={200} disabled={!selected.can?.update} />
                            </Field>
                            <p className="text-sm text-ink-3">
                                Diunggah {formatDateTime(selected.created_at)}
                                {selected.uploader ? ` oleh ${selected.uploader}` : ''}
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {selected.can?.update && (
                                    <Button variant="primary" loading={saving} onClick={() => router.patch(`/admin/media/${selected.id}`, { alt }, { preserveScroll: true, onStart: () => setSaving(true), onFinish: () => setSaving(false) })}>
                                        Simpan teks
                                    </Button>
                                )}
                                {selected.can?.delete && (
                                    <Button variant="ghost" className="text-danger" onClick={() => setConfirmDelete(true)}>
                                        <Trash2 className="size-4" aria-hidden /> Hapus
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </Modal>

            <ConfirmDialog
                open={confirmDelete}
                onClose={() => setConfirmDelete(false)}
                title="Hapus gambar?"
                description="Berkas dihapus permanen. Tulisan yang memakainya sebagai sampul menjadi tanpa sampul, dan gambar di dalam isi tulisan akan rusak."
                processing={deleting}
                onConfirm={() => selected && router.delete(`/admin/media/${selected.id}`, { preserveScroll: true, onStart: () => setDeleting(true), onFinish: () => (setDeleting(false), setConfirmDelete(false), setSelectedId(null)) })}
            />
        </div>
    );
}
