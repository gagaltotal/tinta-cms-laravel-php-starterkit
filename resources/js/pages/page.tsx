import { Head } from '@inertiajs/react';
import { Prose } from '@/components/prose';
import { formatDate } from '@/lib/utils';

export default function Page({ page }: { page: { title: string; html: string; updated_at: string | null } }) {
    return (
        <>
            <Head title={page.title} />
            <article className="mx-auto max-w-3xl px-5 pt-14 sm:px-8 sm:pt-20">
                <h1 className="text-[clamp(2.6rem,6vw,4.4rem)] font-extrabold leading-[1.02] tracking-tighter">{page.title}</h1>
                <Prose html={page.html} className="mt-10" />
                <p className="mt-14 border-t border-line pt-6 text-sm text-ink-3">Terakhir diperbarui {formatDate(page.updated_at)}</p>
            </article>
        </>
    );
}
