import { Link, usePage } from '@inertiajs/react';
import { cn, pathOf } from '@/lib/utils';

const tabs = [
    { href: '/admin/roles', label: 'Peran' },
    { href: '/admin/permissions', label: 'Izin' },
];

/** Tab navigasi antara daftar peran dan daftar izin. */
export function RolePermissionTabs() {
    const path = pathOf(usePage().url);

    return (
        <nav aria-label="Peran dan izin" className="scrollbar-thin -mx-4 mb-8 flex gap-1 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0">
            {tabs.map((tab) => {
                const active = path === tab.href || path.startsWith(`${tab.href}/`);
                return (
                    <Link
                        key={tab.href}
                        href={tab.href}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                            '-mb-px shrink-0 whitespace-nowrap border-b-2 px-4 pb-3 pt-1 text-sm font-semibold transition-colors',
                            active ? 'border-accent text-ink' : 'border-transparent text-ink-3 hover:text-ink',
                        )}
                    >
                        {tab.label}
                    </Link>
                );
            })}
        </nav>
    );
}
