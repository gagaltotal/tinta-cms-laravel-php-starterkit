import { Link, usePage } from '@inertiajs/react';
import { cn, pathOf } from '@/lib/utils';

const tabs = [
    { href: '/admin/profile', label: 'Profil dan tampilan' },
    { href: '/admin/profile/security', label: 'Keamanan' },
];

export function ProfileTabs() {
    const path = pathOf(usePage().url);

    return (
        <nav aria-label="Pengaturan akun" className="mb-8 flex gap-1 border-b border-line">
            {tabs.map((tab) => {
                const active = path === tab.href;
                return (
                    <Link key={tab.href} href={tab.href} aria-current={active ? 'page' : undefined} className={cn('-mb-px border-b-2 px-4 pb-3 pt-1 text-sm font-semibold transition-colors', active ? 'border-accent text-ink' : 'border-transparent text-ink-3 hover:text-ink')}>
                        {tab.label}
                    </Link>
                );
            })}
        </nav>
    );
}
