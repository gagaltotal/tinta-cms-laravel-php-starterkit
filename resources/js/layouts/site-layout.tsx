import { Link, usePage } from '@inertiajs/react';
import { Menu, Rss, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';
import { GithubIcon, InstagramIcon, XIcon } from '@/components/brand-icons';
import { Logo } from '@/components/logo';
import { PageTransition } from '@/components/page-transition';
import { SearchDialog } from '@/components/search-dialog';
import { ThemeSwitcher, ThemeToggle } from '@/components/theme-toggle';
import { btn } from '@/components/ui';
import { FlashToasts } from '@/lib/toast';
import { cn, pathOf } from '@/lib/utils';

export default function SiteLayout({ children }: { children: ReactNode }) {
    const { props, url } = usePage();
    const { site: sharedSite, auth } = props;
    // Halaman galat bisa dirender sebelum props bersama tersedia; pakai nilai cadangan.
    const site = sharedSite ?? { name: 'Tinta', tagline: '', description: '', footer_text: '', favicon: '/favicon.svg', logo: null, social: {}, nav: [] };
    const path = pathOf(url);
    const [searchOpen, setSearchOpen] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 8);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            const typing = /input|textarea|select/i.test((event.target as HTMLElement)?.tagName ?? '');
            if ((event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) || (event.key === '/' && !typing)) {
                event.preventDefault();
                setSearchOpen(true);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    useEffect(() => setMenuOpen(false), [path]);

    const links = [
        { label: 'Beranda', href: '/', active: path === '/' },
        { label: 'Tulisan', href: '/blog', active: path.startsWith('/blog') || path.startsWith('/kategori') || path.startsWith('/tag') },
        ...site.nav.map((page) => ({ label: page.title, href: page.url, active: path === page.url })),
    ];

    const social = [
        { key: 'instagram', href: site.social.instagram, icon: InstagramIcon, label: 'Instagram' },
        { key: 'github', href: site.social.github, icon: GithubIcon, label: 'GitHub' },
        { key: 'x', href: site.social.x, icon: XIcon, label: 'X' },
    ].filter((s) => s.href);

    return (
        <div className="flex min-h-dvh flex-col">
            <a href="#konten" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-110 focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
                Lewati ke konten
            </a>

            <header className={cn('sticky top-0 z-40 border-b bg-paper transition-colors duration-300', scrolled || menuOpen ? 'border-line' : 'border-transparent')}>
                <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5 sm:px-8">
                    <Link href="/" className="rounded-md" aria-label={`${site.name} — beranda`}>
                        {site.logo ? (
                            <img src={site.logo} alt={site.name} className="h-9 w-auto max-w-45 object-contain" />
                        ) : (
                            <Logo name={site.name} />
                        )}
                    </Link>

                    <nav aria-label="Navigasi utama" className="hidden items-center gap-1 md:flex">
                        {links.map((link) => (
                            <Link key={link.href} href={link.href} prefetch className={cn('relative rounded-md px-3 py-2 text-[0.9375rem] font-semibold transition-colors', link.active ? 'text-ink' : 'text-ink-2 hover:text-ink')}>
                                {link.label}
                                {link.active && (
                                    <motion.span layoutId="site-nav-ink" className="pointer-events-none absolute inset-x-3 -bottom-px h-1.25" transition={{ type: 'spring', stiffness: 500, damping: 40 }}>
                                        <span className="ink-layer absolute inset-x-0 top-0 h-0.75 -translate-x-0.5 bg-cyan-ink" />
                                        <span className="ink-layer absolute inset-x-0 top-px h-0.75 translate-x-0.5 bg-magenta-ink" />
                                    </motion.span>
                                )}
                            </Link>
                        ))}
                    </nav>

                    <div className="ml-auto flex items-center gap-1.5">
                        <button type="button" onClick={() => setSearchOpen(true)} className="btn btn-ghost h-10 gap-2.5 px-3 text-ink-2" aria-label="Cari tulisan">
                            <Search className="size-[1.1rem]" aria-hidden />
                            <span className="hidden text-sm font-medium lg:inline">Cari</span>
                            <span className="kbd hidden lg:inline-flex">/</span>
                        </button>
                        <ThemeToggle />
                        {auth?.user ? (
                            <Link href="/admin" className={cn(btn('secondary', 'sm'), 'ml-1 hidden sm:inline-flex')}>
                                Dasbor
                            </Link>
                        ) : (
                            <Link href="/login" className={cn(btn('ghost', 'sm'), 'ml-1 hidden sm:inline-flex')}>
                                Masuk
                            </Link>
                        )}
                        <button type="button" onClick={() => setMenuOpen((v) => !v)} className="btn btn-ghost btn-icon md:hidden" aria-expanded={menuOpen} aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}>
                            {menuOpen ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
                        </button>
                    </div>
                </div>

                <AnimatePresence>
                    {menuOpen && (
                        <motion.nav
                            aria-label="Navigasi seluler"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                            className="overflow-hidden border-t border-line md:hidden"
                        >
                            <ul className="mx-auto max-w-6xl px-5 py-3">
                                {[...links, auth?.user ? { label: 'Dasbor', href: '/admin', active: false } : { label: 'Masuk', href: '/login', active: false }].map((link, i) => (
                                    <motion.li key={link.href} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 * i, duration: 0.25 }}>
                                        <Link href={link.href} className={cn('block border-b border-line py-3.5 text-2xl font-bold tracking-tight', link.active ? 'text-accent' : 'text-ink')}>
                                            {link.label}
                                        </Link>
                                    </motion.li>
                                ))}
                            </ul>
                        </motion.nav>
                    )}
                </AnimatePresence>
            </header>

            <main id="konten" className="flex-1">
                <PageTransition>{children}</PageTransition>
            </main>
            <footer className="mt-28 border-t border-line">
                <div className="mx-auto grid max-w-6xl gap-12 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
                    <div>
                        {site.logo ? (
                            <img src={site.logo} alt={site.name} className="h-10 w-auto max-w-50 object-contain" />
                        ) : (
                            <Logo name={site.name} className="text-2xl" />
                        )}
                        <p className="mt-4 max-w-xs text-[0.9375rem] leading-relaxed text-ink-2">{site.tagline}</p>
                        {social.length > 0 && (
                            <ul className="mt-5 flex gap-1">
                                {social.map((s) => (
                                    <li key={s.key}>
                                        <a href={s.href} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm btn-icon" aria-label={s.label}>
                                            <s.icon className="size-4" aria-hidden />
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                    <div>
                        <h2 className="text-sm font-bold">Jelajahi</h2>
                        <ul className="mt-4 space-y-2.5 text-[0.9375rem] text-ink-2">
                            <li><Link href="/" className="hover:text-ink hover:underline">Beranda</Link></li>
                            <li><Link href="/blog" className="hover:text-ink hover:underline">Semua tulisan</Link></li>
                            <li>
                                <a href="/feed.xml" className="inline-flex items-center gap-1.5 hover:text-ink hover:underline">
                                    <Rss className="size-3.5" aria-hidden /> Umpan RSS
                                </a>
                            </li>
                        </ul>
                    </div>
                    <div>
                        <h2 className="text-sm font-bold">Halaman</h2>
                        <ul className="mt-4 space-y-2.5 text-[0.9375rem] text-ink-2">
                            {site.nav.length === 0 && <li className="text-ink-3">Belum ada halaman.</li>}
                            {site.nav.map((page) => (
                                <li key={page.url}><Link href={page.url} className="hover:text-ink hover:underline">{page.title}</Link></li>
                            ))}
                        </ul>
                    </div>
                    <div>
                        <h2 className="text-sm font-bold">Kolofon</h2>
                        <p className="mt-4 text-[0.9375rem] leading-relaxed text-ink-2">
                            Judul ditata dengan Schibsted Grotesk, tulisan panjang dengan Literata. Dibangun dengan Laravel, Inertia, dan React.
                        </p>
                    </div>
                </div>
                <div className="border-t border-line">
                    <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5 text-sm text-ink-3 sm:px-8">
                        <p>
                            © {new Date().getFullYear()} {site.name}. {site.footer_text}
                        </p>
                        <ThemeSwitcher />
                    </div>
                </div>
            </footer>

            <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
            <FlashToasts />
        </div>
    );
}
