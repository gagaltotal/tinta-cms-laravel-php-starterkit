import { Head, Link } from '@inertiajs/react';
import { Calendar, Clock, Eye, Link2 } from 'lucide-react';
import { motion, useScroll, useSpring } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { GenerativeCover } from '@/components/generative-cover';
import { CategoryDot, PostTile, inkVar } from '@/components/post-list';
import { Prose } from '@/components/prose';
import { Avatar, Button } from '@/components/ui';
import { useToast } from '@/lib/toast';
import { cn, formatDate, formatNumber } from '@/lib/utils';
import type { PostCard, PostDetail } from '@/types';

interface Heading {
    id: string;
    text: string;
    level: 2 | 3;
}

function useHeadings(html: string) {
    const [headings, setHeadings] = useState<Heading[]>([]);
    const [active, setActive] = useState<string | null>(null);

    useEffect(() => {
        const nodes = Array.from(document.querySelectorAll<HTMLElement>('.prose-tinta h2[id], .prose-tinta h3[id]'));
        setHeadings(nodes.map((n) => ({ id: n.id, text: n.textContent ?? '', level: n.tagName === 'H2' ? 2 : 3 })));
        setActive(nodes[0]?.id ?? null);

        const observer = new IntersectionObserver(
            (entries) => {
                const first = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
                if (first) setActive(first.target.id);
            },
            { rootMargin: '-80px 0px -70% 0px' },
        );
        nodes.forEach((n) => observer.observe(n));

        return () => observer.disconnect();
    }, [html]);

    return { headings, active };
}

export default function Show({ post, related }: { post: PostDetail; related: PostCard[] }) {
    const articleRef = useRef<HTMLElement>(null);
    const { toast } = useToast();
    const { headings, active } = useHeadings(post.html);
    const { scrollYProgress } = useScroll({ target: articleRef, offset: ['start 80px', 'end end'] });
    const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 });
    const author = post.author ?? 'Redaksi';

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href.split('#')[0]);
            toast('Tautan disalin ke papan klip.');
        } catch {
            toast('Tautan tidak bisa disalin otomatis.', 'error');
        }
    };

    return (
        <>
            <Head title={post.title} />
            <motion.div aria-hidden style={{ scaleX: progress }} className="fixed inset-x-0 top-0 z-60 h-0.75 origin-left bg-accent" />

            <article ref={articleRef}>
                <header className="mx-auto max-w-4xl px-5 pt-14 sm:px-8 sm:pt-20">
                    {post.category && (
                        <Link href={post.category.url} className="inline-flex items-center gap-2 rounded-full bg-sunken px-3.5 py-1.5 text-sm font-semibold hover:bg-line">
                            <span aria-hidden className="size-2.5 rounded-full" style={{ backgroundColor: inkVar(post.category.ink) }} />
                            {post.category.name}
                        </Link>
                    )}
                    <h1 className="mt-6 text-[clamp(2.4rem,5.6vw,4.5rem)] font-extrabold leading-[1.03] tracking-[-0.045em]">{post.title}</h1>
                    {post.excerpt && <p className="mt-6 max-w-2xl font-serif text-[1.3rem] leading-relaxed text-ink-2">{post.excerpt}</p>}

                    <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-ink-2">
                        <span className="flex items-center gap-2.5">
                            <Avatar name={author} className="size-8" />
                            <span className="font-semibold text-ink">{author}</span>
                        </span>
                        <span className="flex items-center gap-1.5">
                            <Calendar className="size-4 text-ink-3" aria-hidden />
                            <time dateTime={post.published_at ?? undefined}>{formatDate(post.published_at)}</time>
                        </span>
                        <span className="flex items-center gap-1.5">
                            <Clock className="size-4 text-ink-3" aria-hidden />
                            {post.reading_time} menit baca
                        </span>
                        <span className="flex items-center gap-1.5">
                            <Eye className="size-4 text-ink-3" aria-hidden />
                            {formatNumber(post.views_count)}× dibaca
                        </span>
                    </div>
                </header>

                <div className="mx-auto mt-12 max-w-5xl px-5 sm:px-8">
                    <div className="aspect-video overflow-hidden rounded-md border border-line">
                        {post.cover_full ? <img src={post.cover_full} alt={post.cover_alt ?? ''} className="size-full object-cover" /> : <GenerativeCover seed={post.slug} ink={post.category?.ink} />}
                    </div>
                </div>

                <div className="mx-auto mt-14 grid max-w-6xl gap-x-14 px-5 sm:px-8 xl:grid-cols-[13rem_minmax(0,40rem)_1fr]">
                    <aside aria-label="Daftar isi" className="hidden xl:block">
                        {headings.length > 1 && (
                            <nav aria-label="Lompat ke bagian" className="sticky top-24">
                                <p className="mb-3 text-sm font-bold">Di tulisan ini</p>
                                <ul className="space-y-0.5 border-l border-line text-sm">
                                    {headings.map((h) => (
                                        <li key={h.id}>
                                            <a
                                                href={`#${h.id}`}
                                                className={cn('-ml-px block border-l-2 py-1.5 leading-snug transition-colors', h.level === 3 ? 'pl-6' : 'pl-4', active === h.id ? 'border-accent font-semibold text-ink' : 'border-transparent text-ink-3 hover:text-ink')}
                                            >
                                                {h.text}
                                            </a>
                                        </li>
                                    ))}
                                </ul>
                            </nav>
                        )}
                    </aside>

                    <div className="min-w-0 xl:col-start-2">
                        <Prose html={post.html} />

                        {post.tags.length > 0 && (
                            <ul className="mt-12 flex flex-wrap gap-2">
                                {post.tags.map((tag) => (
                                    <li key={tag.id}>
                                        <Link href={tag.url} className="rounded-full border border-line-strong px-3.5 py-1.5 text-sm font-semibold text-ink-2 hover:border-ink hover:text-ink">
                                            #{tag.name}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}

                        <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-line pt-8">
                            <Button onClick={copyLink} variant="secondary">
                                <Link2 className="size-4" aria-hidden /> Salin tautan
                            </Button>
                            <p className="text-sm text-ink-3">Diperbarui {formatDate(post.updated_at)}</p>
                        </div>

                        <aside aria-label="Tentang penulis" className="panel mt-10 flex gap-4 p-5">
                            <Avatar name={author} className="size-12 text-base" />
                            <div className="min-w-0">
                                <p className="text-sm text-ink-3">Ditulis oleh</p>
                                <p className="text-lg font-bold leading-tight">{author}</p>
                                {post.author_bio && <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-2">{post.author_bio}</p>}
                            </div>
                        </aside>
                    </div>
                </div>
            </article>

            {related.length > 0 && (
                <section className="mx-auto mt-28 max-w-6xl px-5 sm:px-8">
                    <h2 className="mb-10 text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">Tulisan terkait</h2>
                    <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                        {related.map((p) => (
                            <PostTile key={p.id} post={p} />
                        ))}
                    </div>
                </section>
            )}
        </>
    );
}
