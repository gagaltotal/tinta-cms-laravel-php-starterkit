import { Head, Link, usePage } from '@inertiajs/react';
import { Search, SearchX, X } from 'lucide-react';
import { inkVar, PostList } from '@/components/post-list';
import { EmptyState, Pagination } from '@/components/ui';
import { useListFilters } from '@/hooks/use-list-filters';
import { cn, pathOf } from '@/lib/utils';
import type { Category, Paginated, PostCard } from '@/types';

interface Props {
    posts: Paginated<PostCard>;
    categories: Category[];
    archive: { type: 'category' | 'tag'; name: string; description: string | null; ink: Category['ink'] | null } | null;
    filters: { q: string };
}

export default function BlogIndex({ posts, categories, archive, filters }: Props) {
    const { url } = usePage();
    const path = pathOf(url);
    const { values, set } = useListFilters(path, { q: filters.q });
    const title = archive ? (archive.type === 'tag' ? `#${archive.name}` : archive.name) : 'Semua tulisan';
    const searching = filters.q.trim() !== '';

    return (
        <>
            <Head title={title} />
            <div className="mx-auto max-w-6xl px-5 pt-14 sm:px-8 sm:pt-20">
                <header className="mb-12">
                    <h1 className="flex items-center gap-4 text-[clamp(2.8rem,7vw,5.2rem)] font-extrabold leading-none tracking-tighter">
                        {archive?.type === 'category' && archive.ink && <span aria-hidden className="size-[0.42em] shrink-0 rounded-full" style={{ backgroundColor: inkVar(archive.ink) }} />}
                        {title}
                    </h1>
                    {archive?.description && <p className="mt-5 max-w-xl text-lg text-ink-2">{archive.description}</p>}
                </header>

                <div className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                    <nav aria-label="Filter kategori" className="-mx-1 flex flex-wrap gap-1.5">
                        <Link href="/blog" className={cn('rounded-full px-4 py-1.5 text-sm font-semibold transition-colors', !archive ? 'bg-ink text-paper' : 'text-ink-2 hover:bg-sunken hover:text-ink')}>
                            Semua
                        </Link>
                        {categories.map((category) => {
                            const active = archive?.type === 'category' && archive.name === category.name;
                            return (
                                <Link key={category.id} href={category.url} className={cn('inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors', active ? 'bg-ink text-paper' : 'text-ink-2 hover:bg-sunken hover:text-ink')}>
                                    <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: inkVar(category.ink) }} />
                                    {category.name}
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="relative w-full lg:w-72">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" aria-hidden />
                        <input
                            type="search"
                            value={values.q}
                            onChange={(event) => set('q', event.target.value)}
                            placeholder="Cari di daftar ini…"
                            aria-label="Cari tulisan"
                            maxLength={100}
                            className="input pl-10 pr-10"
                        />
                        {values.q && (
                            <button type="button" onClick={() => set('q', '', true)} className="absolute right-1.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-ink-3 hover:text-ink" aria-label="Hapus pencarian">
                                <X className="size-4" aria-hidden />
                            </button>
                        )}
                    </div>
                </div>

                {searching && (
                    <p className="mb-6 text-sm text-ink-2" role="status">
                        {posts.meta.total} hasil untuk “{filters.q}”
                    </p>
                )}

                {posts.data.length > 0 ? (
                    <>
                        <PostList posts={posts.data} headingLevel={2} />
                        <Pagination meta={posts.meta} className="mt-10" />
                    </>
                ) : (
                    <EmptyState
                        icon={<SearchX className="size-5" />}
                        title={searching ? 'Tidak ada yang cocok' : 'Belum ada tulisan di sini'}
                        description={searching ? 'Coba kata kunci lain, atau hapus pencarian untuk melihat semua tulisan.' : 'Tulisan baru akan tampil di halaman ini setelah diterbitkan.'}
                        action={
                            searching ? (
                                <button type="button" onClick={() => set('q', '', true)} className="btn btn-secondary">
                                    Hapus pencarian
                                </button>
                            ) : (
                                <Link href="/blog" className="btn btn-secondary">
                                    Lihat semua tulisan
                                </Link>
                            )
                        }
                    />
                )}
            </div>
        </>
    );
}
