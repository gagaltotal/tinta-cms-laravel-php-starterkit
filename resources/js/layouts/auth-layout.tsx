import { Link, usePage } from '@inertiajs/react';
import { ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { GenerativeCover } from '@/components/generative-cover';
import { Logo } from '@/components/logo';
import { PageTransition } from '@/components/page-transition';
import { RegisteredText } from '@/components/registered-text';
import { ThemeToggle } from '@/components/theme-toggle';
import { FlashToasts } from '@/lib/toast';

export default function AuthLayout({ children }: { children: ReactNode }) {
    const { site } = usePage().props;

    return (
        <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
            <div className="flex flex-col px-6 py-6 sm:px-12">
                <header className="flex items-center justify-between">
                    <Link href="/" aria-label={`${site.name} — beranda`}>
                        <Logo name={site.name} />
                    </Link>
                    <ThemeToggle />
                </header>

                <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
                    <PageTransition>{children}</PageTransition>
                </main>

                <footer className="text-sm text-ink-3">
                    <Link href="/" className="inline-flex items-center gap-1 underline-offset-4 hover:text-ink hover:underline">
                        <ChevronLeft className="size-4" aria-hidden /> Kembali ke situs
                    </Link>
                </footer>
            </div>

            <aside className="relative hidden overflow-hidden border-l border-line lg:block" aria-hidden>
                <GenerativeCover seed="pintu-masuk" ink="magenta" className="art-drift absolute inset-0" />
                <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-paper via-paper/85 to-transparent p-12 pt-32">
                    <p className="max-w-md text-4xl font-extrabold leading-[1.02] tracking-[-0.04em]">
                        <RegisteredText>{site.tagline}</RegisteredText>
                    </p>
                </div>
            </aside>

            <FlashToasts />
        </div>
    );
}
