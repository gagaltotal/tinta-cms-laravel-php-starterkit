import { ImagePlus, Search, UploadCloud } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import { Button, EmptyState, Modal, Spinner } from '@/components/ui';
import { http, HttpError } from '@/lib/http';
import { cn, formatBytes } from '@/lib/utils';
import type { MediaItem } from '@/types';

interface Props {
    open: boolean;
    onClose: () => void;
    onSelect: (item: MediaItem) => void;
    canUpload?: boolean;
}

interface Listing {
    data: MediaItem[];
    next_page: number | null;
}

/** Pemilih gambar dari pustaka media; bisa mengunggah langsung dari dalam dialog. */
export function MediaPicker({ open, onClose, onSelect, canUpload = false }: Props) {
    const [items, setItems] = useState<MediaItem[]>([]);
    const [next, setNext] = useState<number | null>(null);
    const [query, setQuery] = useState('');
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [dragging, setDragging] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const fileInput = useRef<HTMLInputElement>(null);

    const load = useCallback(async (page: number, q: string, append: boolean) => {
        setLoading(true);
        setError(null);
        try {
            const params = new URLSearchParams({ page: String(page) });
            if (q) params.set('q', q);
            const result = await http<Listing>(`/admin/media/list?${params}`);
            setItems((current) => (append ? [...current, ...result.data] : result.data));
            setNext(result.next_page);
        } catch (e) {
            setError(e instanceof HttpError ? e.firstError : 'Pustaka media gagal dimuat.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!open) return;
        const timer = window.setTimeout(() => void load(1, query.trim(), false), query ? 250 : 0);
        return () => window.clearTimeout(timer);
    }, [open, query, load]);

    const upload = async (files: FileList | File[]) => {
        const list = Array.from(files);
        if (list.length === 0) return;

        const body = new FormData();
        list.forEach((file) => body.append('files[]', file));

        setUploading(true);
        setError(null);
        try {
            const result = await http<{ media: MediaItem[] }>('/admin/media', { method: 'POST', body });
            setItems((current) => [...result.media.reverse(), ...current]);
        } catch (e) {
            setError(e instanceof HttpError ? e.firstError : 'Unggahan gagal.');
        } finally {
            setUploading(false);
        }
    };

    const onDrop = (event: DragEvent) => {
        event.preventDefault();
        setDragging(false);
        if (canUpload) void upload(event.dataTransfer.files);
    };

    return (
        <Modal open={open} onClose={onClose} size="xl" title="Pustaka media" description="Pilih gambar untuk disisipkan, atau unggah yang baru.">
            <div onDragOver={(e) => (e.preventDefault(), canUpload && setDragging(true))} onDragLeave={() => setDragging(false)} onDrop={onDrop} className="relative">
                <div className="mb-4 flex flex-wrap items-center gap-3">
                    <div className="relative min-w-52 flex-1">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" aria-hidden />
                        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama berkas…" aria-label="Cari media" className="input pl-10" />
                    </div>
                    {canUpload && (
                        <>
                            <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => e.target.files && void upload(e.target.files)} />
                            <Button variant="secondary" onClick={() => fileInput.current?.click()} loading={uploading}>
                                <UploadCloud className="size-4" aria-hidden /> Unggah gambar
                            </Button>
                        </>
                    )}
                </div>

                {error && <p className="field-error mb-3">{error}</p>}

                {items.length > 0 ? (
                    <ul className="scrollbar-thin grid max-h-[52vh] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                        {items.map((item) => (
                            <li key={item.id}>
                                <button
                                    type="button"
                                    onClick={() => (onSelect(item), onClose())}
                                    className="group block w-full overflow-hidden rounded-lg border border-line text-left transition hover:border-ink focus-visible:border-ink"
                                    title={item.name}
                                >
                                    <span className="block aspect-square overflow-hidden bg-sunken">
                                        <img src={item.thumb_url} alt={item.alt ?? ''} loading="lazy" className="size-full object-cover transition-transform duration-300 group-hover:scale-105" />
                                    </span>
                                    <span className="block truncate px-2.5 pt-2 text-xs font-semibold">{item.name}</span>
                                    <span className="block px-2.5 pb-2 text-[11px] text-ink-3">
                                        {item.width}×{item.height}, {formatBytes(item.size)}
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                ) : (
                    !loading && (
                        <EmptyState
                            icon={<ImagePlus className="size-5" />}
                            title={query ? 'Tidak ada media yang cocok' : 'Pustaka masih kosong'}
                            description={canUpload ? 'Seret gambar ke sini atau klik “Unggah gambar”. Format JPEG, PNG, atau WebP.' : 'Belum ada gambar yang diunggah.'}
                        />
                    )
                )}

                {loading && (
                    <div className="flex justify-center py-6">
                        <Spinner />
                    </div>
                )}
                {next && !loading && (
                    <div className="mt-4 flex justify-center">
                        <Button variant="secondary" onClick={() => void load(next, query.trim(), true)}>
                            Muat lebih banyak
                        </Button>
                    </div>
                )}

                <div className={cn('pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl border-2 border-dashed border-accent bg-panel/90 text-base font-bold text-accent transition-opacity', dragging ? 'opacity-100' : 'opacity-0')}>
                    Lepaskan untuk mengunggah
                </div>
            </div>
        </Modal>
    );
}
