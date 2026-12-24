import { Link } from '@inertiajs/react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'motion/react';
import { useEffect, useState } from 'react';
import { GenerativeCover } from '@/components/generative-cover';
import { cn, formatDate, formatShortDate } from '@/lib/utils';
import type { InkName, PostCard } from '@/types';

export const inkVar = (ink?: InkName | null) => `var(--ink-${ink ?? 'cyan'})`;

export function PostCover({ post, className, alt = '' }: { post: Pick<PostCard, 'slug' | 'cover' | 'category'>; className?: string; alt?: string }) {
    return post.cover ? (
        <img src={post.cover} alt={alt} loading="lazy" className={cn('size-full object-cover transition-transform duration-700 ease-out-expo group-hover:scale-[1.035]', className)} />
    ) : (
        <GenerativeCover seed={post.slug} ink={post.category?.ink} className={className} />
    );
}

export function CategoryDot({ category, className }: { category: PostCard['category']; className?: string }) {
    if (!category) return null;
    return (
        <span className={cn('inline-flex items-center gap-1.5', className)}>
            <span aria-hidden className="size-2.5 rounded-full" style={{ backgroundColor: inkVar(category.ink) }} />
            {category.name}
        </span>
    );
}

function useHoverCapable(): boolean {
    const [capable, setCapable] = useState(false);

    useEffect(() => {
        const query = window.matchMedia('(hover: hover) and (pointer: fine)');
        setCapable(query.matches);
        const onChange = (event: MediaQueryListEvent) => setCapable(event.matches);
        query.addEventListener('change', onChange);
        return () => query.removeEventListener('change', onChange);
    }, []);

    return capable;
}

/**
 * Daftar tulisan bergaya indeks: judul besar, dan di perangkat dengan kursor
 * sampul tulisan mengikuti pointer (pratinjau dekoratif; tautan tetap yang utama).
 */
export function PostList({ posts, headingLevel = 3 }: { posts: PostCard[]; headingLevel?: 2 | 3 }) {
    const Heading = headingLevel === 2 ? 'h2' : 'h3';
    const [active, setActive] = useState<PostCard | null>(null);
    const canHover = useHoverCapable();
    const x = useMotionValue(0);
    const y = useMotionValue(0);
    const sx = useSpring(x, { stiffness: 380, damping: 38, mass: 0.6 });
    const sy = useSpring(y, { stiffness: 380, damping: 38, mass: 0.6 });

    return (
        <>
            <ul
                className="divide-y divide-line border-y border-line"
                onMouseMove={canHover ? (event) => (x.set(event.clientX + 28), y.set(event.clientY - 96)) : undefined}
                onMouseLeave={() => setActive(null)}
            >
                {posts.map((post) => (
                    <li key={post.id} className="group relative">
                        <Link
                            href={post.url}
                            prefetch
                            onMouseEnter={canHover ? () => setActive(post) : undefined}
                            className="relative grid gap-x-10 gap-y-2 py-7 sm:grid-cols-[7.5rem_1fr_auto] sm:items-baseline"
                        >
                            <span
                                aria-hidden
                                className="absolute inset-y-5 -left-4 hidden w-0.75 origin-top scale-y-0 rounded-full transition-transform duration-300 ease-out-expo group-hover:scale-y-100 lg:block"
                                style={{ backgroundColor: inkVar(post.category?.ink) }}
                            />
                            <time dateTime={post.published_at ?? undefined} className="text-sm tabular-nums text-ink-3">
                                {formatShortDate(post.published_at)}
                            </time>
                            <div className="min-w-0">
                                <Heading className="text-[1.6rem] font-bold leading-[1.15] tracking-tight transition-transform duration-300 ease-out-expo group-hover:translate-x-1.5 sm:text-[1.9rem]">{post.title}</Heading>
                                {post.excerpt && <p className="mt-2 line-clamp-2 max-w-2xl text-[0.9375rem] leading-relaxed text-ink-2">{post.excerpt}</p>}
                            </div>
                            <div className="flex items-center gap-4 text-sm text-ink-2 sm:justify-end">
                                <CategoryDot category={post.category} />
                                <span className="tabular-nums text-ink-3">{post.reading_time} mnt</span>
                            </div>
                        </Link>
                    </li>
                ))}
            </ul>

            {canHover && (
                <AnimatePresence>
                    {active && (
                        <motion.div
                            aria-hidden
                            style={{ x: sx, y: sy }}
                            initial={{ opacity: 0, scale: 0.88 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.94 }}
                            transition={{ duration: 0.18 }}
                            className="group pointer-events-none fixed left-0 top-0 z-40 hidden w-64 lg:block"
                        >
                            <div className="aspect-8/5 overflow-hidden rounded-md border border-line-strong bg-panel shadow-[5px_5px_0_0_var(--line-strong)]">
                                <PostCover key={active.id} post={active} />
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            )}
        </>
    );
}

/** Kartu ringkas bersampul — dipakai pada "tulisan terkait". */
export function PostTile({ post }: { post: PostCard }) {
    return (
        <Link href={post.url} prefetch className="group block">
            <div className="aspect-8/5 overflow-hidden rounded-md border border-line">
                <PostCover post={post} />
            </div>
            <div className="mt-4 flex items-center gap-3 text-sm text-ink-2">
                <CategoryDot category={post.category} />
                <time dateTime={post.published_at ?? undefined} className="tabular-nums text-ink-3">
                    {formatDate(post.published_at)}
                </time>
            </div>
            <h3 className="mt-1.5 text-xl font-bold leading-snug tracking-tight decoration-2 underline-offset-4 group-hover:underline">{post.title}</h3>
        </Link>
    );
}
