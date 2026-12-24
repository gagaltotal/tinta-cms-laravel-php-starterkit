import { Link, usePage } from '@inertiajs/react';
import { RegisteredText } from '@/components/registered-text';
import { CategoryDot, PostCover, PostList, inkVar } from '@/components/post-list';
import { btn, EmptyState } from '@/components/ui';
import { cn, formatDate } from '@/lib/utils';
import type { Category, PostCard } from '@/types';
import { Newspaper } from 'lucide-react';

interface Props {
    featured: PostCard | null;
    latest: PostCard[];
    categories: Category[];
}

export default function Home({ featured, latest, categories }: Props) {
    const { site } = usePage().props;
    const about = site.nav[0];

    return (
        <>
            <section className="mx-auto grid max-w-6xl gap-14 px-5 pb-20 pt-14 sm:px-8 sm:pt-20 lg:grid-cols-[1.2fr_0.8fr] lg:gap-16 lg:pb-28">
                <div className="flex flex-col justify-center">
                    <h1 className="text-[clamp(2.8rem,6.3vw,5.5rem)] font-extrabold leading-[0.94] tracking-[-0.055em]">
                        <RegisteredText>{site.tagline}</RegisteredText>
                    </h1>
                    <p className="mt-9 max-w-lg text-lg leading-relaxed text-ink-2">{site.description}</p>
                    <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4">
                        <Link href="/blog" className={btn('primary', 'lg')}>
                            Baca tulisan terbaru
                        </Link>
                        {about && (
                            <Link href={about.url} className="text-[0.9375rem] font-semibold underline decoration-2 underline-offset-[6px] decoration-line-strong hover:decoration-accent">
                                {about.title}
                            </Link>
                        )}
                    </div>
                </div>

                {featured && (
                    <Link href={featured.url} prefetch className="group mx-3 block self-center lg:mx-0 lg:mt-4">
                        <div className="crop">
                            <div className="relative aspect-4/5 overflow-hidden">
                                <PostCover post={featured} />
                                <span className="absolute bottom-3 left-3 rounded bg-paper px-2.5 py-1 text-xs font-bold text-ink">Pilihan redaksi</span>
                            </div>
                        </div>
                        <div className="mt-8 flex items-center gap-4 text-sm text-ink-2">
                            <CategoryDot category={featured.category} />
                            <time dateTime={featured.published_at ?? undefined} className="tabular-nums text-ink-3">
                                {formatDate(featured.published_at)}
                            </time>
                        </div>
                        <h2 className="mt-2 text-[1.7rem] font-bold leading-[1.12] tracking-tight decoration-2 underline-offset-[6px] group-hover:underline">{featured.title}</h2>
                        {featured.excerpt && <p className="mt-2.5 line-clamp-3 text-[0.9375rem] leading-relaxed text-ink-2">{featured.excerpt}</p>}
                    </Link>
                )}
            </section>

            <section className="mx-auto max-w-6xl px-5 sm:px-8">
                <div className="mb-8 flex items-end justify-between gap-4">
                    <h2 className="text-4xl font-extrabold tracking-[-0.04em] sm:text-5xl">Terbaru</h2>
                    <Link href="/blog" className="pb-1.5 text-[0.9375rem] font-semibold underline decoration-2 underline-offset-[6px] decoration-line-strong hover:decoration-accent">
                        Semua tulisan
                    </Link>
                </div>
                {latest.length > 0 ? (
                    <PostList posts={latest} />
                ) : (
                    !featured && <EmptyState icon={<Newspaper className="size-5" />} title="Belum ada tulisan" description="Tulisan pertama akan muncul di sini setelah diterbitkan dari dasbor." />
                )}
            </section>

            {categories.length > 0 && (
                <section className="mx-auto mt-28 max-w-6xl px-5 sm:px-8">
                    <h2 className="mb-10 text-4xl font-extrabold tracking-[-0.04em] sm:text-5xl">Topik</h2>
                    <ul className="flex flex-wrap gap-x-10 gap-y-4">
                        {categories.map((category) => (
                            <li key={category.id}>
                                <Link href={category.url} className="group relative inline-flex items-start gap-1.5 pb-2 text-[clamp(2rem,4.6vw,3.4rem)] font-extrabold leading-none tracking-[-0.045em] text-ink-2 transition-colors hover:text-ink">
                                    {category.name}
                                    <sup className="mt-1 text-sm font-semibold tabular-nums tracking-normal text-ink-3">{category.posts_count}</sup>
                                    <span aria-hidden className={cn('absolute inset-x-0 bottom-0 h-1.5 origin-left scale-x-0 transition-transform duration-500 ease-out-expo group-hover:scale-x-100')} style={{ backgroundColor: inkVar(category.ink) }} />
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </>
    );
}
