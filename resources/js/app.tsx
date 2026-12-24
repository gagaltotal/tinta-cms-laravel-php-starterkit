import { createInertiaApp } from '@inertiajs/react';
import { MotionConfig } from 'motion/react';
import { PrintProgress } from '@/components/print-progress';
import AdminLayout from '@/layouts/admin-layout';
import AuthLayout from '@/layouts/auth-layout';
import SiteLayout from '@/layouts/site-layout';
import { ThemeProvider } from '@/lib/theme';
import { ToastProvider } from '@/lib/toast';

void createInertiaApp({
    title: (title, page) => {
        const site = (page.props as { site?: { name?: string } }).site?.name ?? 'Tinta';
        return title ? `${title} — ${site}` : site;
    },
    layout: (name) => {
        if (name.startsWith('admin/')) return AdminLayout;
        if (name.startsWith('auth/')) return AuthLayout;
        return SiteLayout;
    },
    // Penanda kemajuan bawaan diganti PrintProgress (tiga pelat tinta) — lihat components/print-progress.tsx.
    progress: false,
    withApp(app) {
        return (
            <ThemeProvider>
                <MotionConfig reducedMotion="user">
                    <ToastProvider>
                        {app}
                        <PrintProgress />
                    </ToastProvider>
                </MotionConfig>
            </ThemeProvider>
        );
    },
});
