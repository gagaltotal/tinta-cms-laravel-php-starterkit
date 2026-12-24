import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import { router } from '@inertiajs/react';
import { CornerDownLeft, Search } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Spinner } from '@/components/ui';
import { http } from '@/lib/http';
import { cn, formatShortDate } from '@/lib/utils';

interface Result {
    title: string;
    url: string;
    excerpt: string;
    category: string | null;
    published_at: string | null;
}

export function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<Result[]>([]);
    const [loading, setLoading] = useState(false);
    const [active, setActive] = useState(0);
    const listRef = useRef<HTMLUListElement>(null);

    const term = query.trim();

    useEffect(() => {
        if (open) {
            setQuery('');
            setResults([]);
        }
    }, [open]);

    useEffect(() => {
        if (term.length < 2) {
            setResults([]);
            setLoading(false);
            return;
        }

        const controller = new AbortController();
        setLoading(true);

        const timer = window.setTimeout(async () => {
            try {
                const data = await http<{ results: Result[] }>(`/cari?q=${encodeURIComponent(term)}`, { signal: controller.signal });
                setResults(data.results);
                setActive(0);
                setLoading(false);
            } catch (error) {
                if ((error as Error).name !== 'AbortError') {
                    setResults([]);
                    setLoading(false);
                }
            }
        }, 180);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [term]);

    useEffect(() => {
        listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
    }, [active]);

    const go = (url: string) => {
        onClose();
        router.visit(url);
    };

    const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            setActive((i) => Math.min(i + 1, Math.max(results.length - 1, 0)));
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActive((i) => Math.max(i - 1, 0));
        } else if (event.key === 'Enter' && term.length >= 2) {
            event.preventDefault();
            go(results[active]?.url ?? `/blog?q=${encodeURIComponent(term)}`);
        }
    };

    return (
        <Dialog open={open} onClose={onClose} className="relative z-80">
            <DialogBackdrop transition className="fixed inset-0 bg-ink/45 transition-opacity duration-200 data-closed:opacity-0" />
            <div className="fixed inset-0 overflow-y-auto p-4 pt-[10vh] sm:pt-[14vh]">
                <DialogPanel
                    transition
                    className="panel mx-auto w-full max-w-xl overflow-hidden shadow-[6px_6px_0_0_var(--line-strong)] transition duration-200 ease-out data-closed:-translate-y-2 data-closed:opacity-0"
                >
                    <DialogTitle className="sr-only">Cari tulisan</DialogTitle>
                    <div className="flex items-center gap-3 border-b border-line px-4">
                        <Search className="size-[1.1rem] shrink-0 text-ink-3" aria-hidden />
                        <input
                            autoFocus
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            onKeyDown={onKeyDown}
                            placeholder="Cari judul atau isi tulisan…"
                            aria-label="Kata kunci pencarian"
                            maxLength={100}
                            className="h-14 w-full bg-transparent text-base outline-none placeholder:text-ink-3"
                        />
                        {loading ? <Spinner className="size-4" /> : <span className="kbd">Esc</span>}
                    </div>

                    <ul ref={listRef} className="max-h-[50vh] overflow-y-auto p-2" role="listbox" aria-label="Hasil pencarian">
                        {results.map((result, index) => (
                            <li key={result.url} role="option" aria-selected={index === active} data-active={index === active}>
                                <button
                                    type="button"
                                    onClick={() => go(result.url)}
                                    onMouseMove={() => setActive(index)}
                                    className={cn('flex w-full flex-col gap-0.5 rounded-lg px-3 py-2.5 text-left', index === active && 'bg-sunken')}
                                >
                                    <span className="font-semibold leading-snug">{result.title}</span>
                                    <span className="text-[13px] text-ink-3">
                                        {[result.category, formatShortDate(result.published_at)].filter(Boolean).join(', ')}
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>

                    {term.length >= 2 && !loading && results.length === 0 && (
                        <p className="px-5 pb-6 pt-2 text-sm text-ink-2">Tidak ada tulisan yang cocok dengan “{term}”.</p>
                    )}
                    {term.length < 2 && <p className="px-5 pb-6 pt-4 text-sm text-ink-3">Ketik minimal dua huruf untuk mulai mencari.</p>}

                    {term.length >= 2 && (
                        <div className="flex items-center justify-between border-t border-line bg-sunken/60 px-4 py-2.5 text-xs text-ink-3">
                            <span>Panah untuk memilih</span>
                            <span className="inline-flex items-center gap-1.5">
                                <CornerDownLeft className="size-3.5" aria-hidden />
                                {results.length ? 'buka tulisan' : 'lihat semua hasil'}
                            </span>
                        </div>
                    )}
                </DialogPanel>
            </div>
        </Dialog>
    );
}
