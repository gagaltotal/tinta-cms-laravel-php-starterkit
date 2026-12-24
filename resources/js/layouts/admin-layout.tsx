import { Dialog, DialogBackdrop, DialogPanel, Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import { Link, router, usePage } from '@inertiajs/react';
import { Activity, ChevronsUpDown, ExternalLink, FileText, Folder, Image as ImageIcon, KeyRound, LayoutDashboard, LogOut, Menu as MenuIcon, Newspaper, Settings, ShieldCheck, Tag, UserRound, Users, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { Logo } from '@/components/logo';
import { PageTransition } from '@/components/page-transition';
import { ThemeToggle } from '@/components/theme-toggle';
import { Avatar, ConfirmDialog } from '@/components/ui';
import { FlashToasts } from '@/lib/toast';
import { cn, pathOf } from '@/lib/utils';

interface NavItem {
    label: string;
    href: string;
    icon: ComponentType<{ className?: string }>;
    permission: string;
    /** Awalan path tambahan agar menu tetap aktif di halaman turunan lain. */
    match?: string[];
}

const groups: { title: string | null; items: NavItem[] }[] = [
    { title: null, items: [{ label: 'Dasbor', href: '/admin', icon: LayoutDashboard, permission: 'dashboard.view' }] },
    {
        title: 'Konten',
        items: [
            { label: 'Tulisan', href: '/admin/posts', icon: Newspaper, permission: 'posts.view' },
            { label: 'Halaman', href: '/admin/pages', icon: FileText, permission: 'pages.view' },
            { label: 'Kategori', href: '/admin/categories', icon: Folder, permission: 'categories.manage' },
            { label: 'Tag', href: '/admin/tags', icon: Tag, permission: 'tags.manage' },
            { label: 'Media', href: '/admin/media', icon: ImageIcon, permission: 'media.view' },
        ],
    },
    {
        title: 'Pengguna',
        items: [
            { label: 'Pengguna', href: '/admin/users', icon: Users, permission: 'users.view' },
            { label: 'Peran dan izin', href: '/admin/roles', icon: ShieldCheck, permission: 'roles.manage', match: ['/admin/permissions'] },
        ],
    },
    {
        title: 'Sistem',
        items: [
            { label: 'Pengaturan situs', href: '/admin/settings', icon: Settings, permission: 'settings.manage' },
            { label: 'Log aktivitas', href: '/admin/activity', icon: Activity, permission: 'activity.view' },
        ],
    },
];

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
    const { props, url } = usePage();
    const { auth, site } = props;
    const path = pathOf(url);
    const allowed = new Set(auth.user?.permissions ?? []);

    return (
        <div className="flex h-full flex-col">
            <div className="flex h-14 items-center border-b border-line pl-5 pr-12">
                <Link href="/admin" onClick={onNavigate} aria-label={`${site.name}, ke dasbor`}>
                    <Logo name={site.name} />
                </Link>
            </div>

            <nav aria-label="Menu admin" className="scrollbar-thin flex-1 space-y-6 overflow-y-auto px-3 py-5">
                {groups.map((group) => {
                    const items = group.items.filter((item) => allowed.has(item.permission));
                    if (items.length === 0) return null;

                    return (
                        <div key={group.title ?? 'main'}>
                            {group.title && <p className="mb-1.5 px-3 text-xs font-semibold text-ink-3">{group.title}</p>}
                            <ul className="space-y-0.5">
                                {items.map((item) => {
                                    const active =
                                        item.href === '/admin'
                                            ? path === '/admin'
                                            : path === item.href || path.startsWith(`${item.href}/`) || (item.match ?? []).some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
                                    return (
                                        <li key={item.href}>
                                            <Link href={item.href} onClick={onNavigate} aria-current={active ? 'page' : undefined} className={cn('relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-colors', active ? 'text-ink' : 'text-ink-2 hover:text-ink')}>
                                                {active && (
                                                    <motion.span layoutId="admin-nav-active" className="absolute inset-0 rounded-lg bg-sunken" transition={{ type: 'spring', stiffness: 500, damping: 40 }}>
                                                        <span className="absolute inset-y-2 left-0 w-0.75 rounded-full bg-accent" />
                                                    </motion.span>
                                                )}
                                                <item.icon className="relative size-[1.05rem] shrink-0" aria-hidden />
                                                <span className="relative">{item.label}</span>
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    );
                })}
            </nav>

            <div className="border-t border-line p-3">
                <a href="/" target="_blank" rel="noopener" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold text-ink-2 hover:bg-sunken hover:text-ink">
                    <ExternalLink className="size-[1.05rem]" aria-hidden /> Lihat situs
                </a>
            </div>
        </div>
    );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
    const { props, url } = usePage();
    const [drawer, setDrawer] = useState(false);
    const [logoutOpen, setLogoutOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const user = props.auth.user;

    useEffect(() => setDrawer(false), [url]);

    return (
        <div className="min-h-dvh bg-paper lg:pl-64">
            <aside aria-label="Menu samping" className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-panel lg:block">
                <SidebarNav />
            </aside>

            <Dialog open={drawer} onClose={setDrawer} className="relative z-70 lg:hidden">
                <DialogBackdrop transition className="fixed inset-0 bg-ink/45 transition-opacity duration-200 data-closed:opacity-0" />
                <DialogPanel transition className="fixed inset-y-0 left-0 w-72 max-w-[85vw] border-r border-line bg-panel transition duration-250 ease-out data-closed:-translate-x-full">
                    <button type="button" onClick={() => setDrawer(false)} className="btn btn-ghost btn-sm btn-icon absolute right-3 top-3" aria-label="Tutup menu">
                        <X className="size-4" aria-hidden />
                    </button>
                    <SidebarNav onNavigate={() => setDrawer(false)} />
                </DialogPanel>
            </Dialog>

            <div className="flex min-h-dvh min-w-0 flex-col">
                <header className="sticky top-0 z-20 flex h-14 min-w-0 items-center gap-3 border-b border-line bg-paper px-4 sm:px-8">
                    <button type="button" onClick={() => setDrawer(true)} className="btn btn-ghost btn-icon -ml-2 lg:hidden" aria-label="Buka menu">
                        <MenuIcon className="size-5" aria-hidden />
                    </button>

                    <div className="ml-auto flex items-center gap-1.5">
                        <ThemeToggle />
                        {user && (
                            <Menu as="div" className="relative">
                                <MenuButton className="flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-2 transition-colors hover:bg-sunken data-open:bg-sunken">
                                    <Avatar name={user.name} initials={user.initials} className="size-8" />
                                    <span className="hidden text-left sm:block">
                                        <span className="block text-[13px] font-semibold leading-tight">{user.name}</span>
                                        <span className="block text-xs leading-tight text-ink-3">{user.roles[0]?.label ?? 'Pengguna'}</span>
                                    </span>
                                    <ChevronsUpDown className="hidden size-4 text-ink-3 sm:block" aria-hidden />
                                </MenuButton>
                                <MenuItems
                                    transition
                                    anchor="bottom end"
                                    className="panel z-50 mt-2 w-60 origin-top-right p-1.5 shadow-[4px_4px_0_0_var(--line-strong)] outline-none transition duration-150 ease-out data-closed:scale-95 data-closed:opacity-0 [--anchor-gap:6px]"
                                >
                                    <div className="px-3 py-2">
                                        <p className="truncate text-sm font-semibold">{user.name}</p>
                                        <p className="truncate text-xs text-ink-3">{user.email}</p>
                                    </div>
                                    <div className="my-1 h-px bg-line" />
                                    <MenuItem>
                                        <Link href="/admin/profile" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium data-focus:bg-sunken">
                                            <UserRound className="size-4 text-ink-3" aria-hidden /> Profil saya
                                        </Link>
                                    </MenuItem>
                                    <MenuItem>
                                        <Link href="/admin/profile/security" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium data-focus:bg-sunken">
                                            <KeyRound className="size-4 text-ink-3" aria-hidden /> Keamanan akun
                                        </Link>
                                    </MenuItem>
                                    <div className="my-1 h-px bg-line" />
                                    <MenuItem>
                                        <button type="button" onClick={() => setLogoutOpen(true)} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-danger data-focus:bg-danger-bg">
                                            <LogOut className="size-4" aria-hidden /> Keluar
                                        </button>
                                    </MenuItem>
                                </MenuItems>
                            </Menu>
                        )}
                    </div>
                </header>

                <main className="mx-auto w-full min-w-0 max-w-295 flex-1 px-4 py-8 sm:px-8 sm:py-10">
                    <PageTransition>{children}</PageTransition>
                </main>

                <footer className="border-t border-line px-4 py-6 text-center text-sm text-ink-3 sm:px-8">
                    <p>
                        © {new Date().getFullYear()} {props.site?.name ?? 'Tinta'}. Hak cipta dilindungi.
                    </p>
                </footer>
            </div>

            <ConfirmDialog
                open={logoutOpen}
                onClose={() => !loggingOut && setLogoutOpen(false)}
                onConfirm={() =>
                    router.post(
                        '/logout',
                        {},
                        {
                            onStart: () => setLoggingOut(true),
                            onFinish: () => {
                                setLoggingOut(false);
                                setLogoutOpen(false);
                            },
                        },
                    )
                }
                title="Keluar dari akun?"
                description="Anda akan keluar dan sesi berakhir. Bila tetap di sini, sesi Anda tidak berubah."
                confirmLabel="Keluar"
                processing={loggingOut}
                danger={false}
            />

            <FlashToasts />
        </div>
    );
}
