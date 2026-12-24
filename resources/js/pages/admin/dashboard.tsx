import { Deferred, Head, Link, usePage } from '@inertiajs/react';
import { ShieldAlert } from 'lucide-react';
import { AreaChart } from '@/components/area-chart';
import { Count } from '@/components/count';
import { StatusBadge } from '@/components/status-badge';
import { btn, Skeleton } from '@/components/ui';
import { cn, formatNumber, timeAgo } from '@/lib/utils';

interface Props {
    stats: {
        posts_total: number;
        posts_published: number;
        posts_scheduled: number;
        posts_draft: number;
        views_current: number;
        views_previous: number;
        categories: number;
        users: number | null;
        media: number | null;
    };
    days: number;
    chart?: { labels: string[]; current: number[]; previous: number[] };
    top_posts?: { id: number; title: string; views: number; url: string | null }[];
    recent_posts: { id: number; title: string; status: string; status_label: string; scheduled: boolean; category: string | null; updated_at: string | null; url: string | null }[];
    activity: { id: number; description: string; user: string | null; created_at: string | null }[] | null;
}

function Delta({ current, previous }: { current: number; previous: number }) {
    if (previous === 0) return <span className="text-ink-3">{current > 0 ? 'Data baru' : 'Belum ada data'}</span>;
    const pct = Math.round(((current - previous) / previous) * 100);
    return (
        <span className={pct >= 0 ? 'text-success' : 'text-danger'}>
            {pct >= 0 ? '+' : ''}
            {pct}% dari periode sebelumnya
        </span>
    );
}

function Metric({ label, value, note }: { label: string; value: number; note: React.ReactNode }) {
    return (
        <div className="min-w-0 bg-panel p-4 sm:p-6">
            <p className="wrap-break-word text-sm font-medium text-ink-2">{label}</p>
            <p className="mt-2 wrap-break-word text-3xl font-extrabold leading-none tracking-[-0.04em] tabular-nums sm:text-[2.6rem]">
                <Count value={value} />
            </p>
            <p className="mt-2.5 wrap-break-word text-[13px] text-ink-3">{note}</p>
        </div>
    );
}

export default function Dashboard({ stats, days, chart, top_posts, recent_posts, activity }: Props) {
    const { auth } = usePage().props;
    const user = auth.user!;
    const can = (permission: string) => user.permissions.includes(permission);
    const firstName = user.name.split(' ')[0];
    const maxViews = Math.max(1, ...(top_posts ?? []).map((p) => p.views));

    return (
        <>
            <Head title="Dasbor" />

            <div className="mb-8 flex min-w-0 flex-wrap items-end justify-between gap-4">
                <div className="min-w-0">
                    <h1 className="wrap-break-word text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-3xl">Halo, {firstName}</h1>
                    <p className="mt-1.5 text-[0.9375rem] text-ink-2">Ringkasan {days} hari terakhir.</p>
                </div>
                {can('posts.create') && (
                    <Link href="/admin/posts/create" className={btn('primary')}>
                        Tulis baru
                    </Link>
                )}
            </div>

            {!user.two_factor_enabled && (
                <div className="mb-6 flex min-w-0 flex-wrap items-center gap-4 rounded-[14px] border border-line bg-info-bg px-5 py-4 text-info">
                    <ShieldAlert className="size-5 shrink-0" aria-hidden />
                    <p className="min-w-0 flex-1 wrap-break-word text-sm font-medium">Akun Anda belum memakai autentikasi dua langkah. Aktifkan agar akun tetap aman walau kata sandi bocor.</p>
                    <Link href="/admin/profile/security" className="btn btn-sm border-current text-info hover:bg-panel/50">
                        Aktifkan sekarang
                    </Link>
                </div>
            )}

            <div className="grid grid-cols-1 gap-px overflow-hidden rounded-[14px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
                <Metric label="Tulisan terbit" value={stats.posts_published} note={`${stats.posts_scheduled} terjadwal`} />
                <Metric label="Draf" value={stats.posts_draft} note="Belum diterbitkan" />
                <Metric label={`Pembaca ${days} hari`} value={stats.views_current} note={<Delta current={stats.views_current} previous={stats.views_previous} />} />
                <Metric
                    label="Kategori"
                    value={stats.categories}
                    note={[stats.users !== null && `${stats.users} pengguna`, stats.media !== null && `${stats.media} berkas media`].filter(Boolean).join(', ') || 'Pengelompokan tulisan'}
                />
            </div>

            <div className="mt-6 grid min-w-0 gap-6 lg:grid-cols-5">
                <section className="panel flex min-w-0 flex-col overflow-hidden p-4 sm:p-6 lg:col-span-3">
                    <div className="mb-5 flex shrink-0 flex-wrap items-center justify-between gap-3">
                        <h2 className="text-base font-bold">Pembaca per hari</h2>
                        <div className="flex flex-wrap gap-x-4 gap-y-2 text-[13px] text-ink-2">
                            <span className="inline-flex items-center gap-1.5">
                                <span className="size-2.5 shrink-0 rounded-full bg-magenta-ink" /> {days} hari terakhir
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <span className="size-2.5 shrink-0 rounded-full bg-cyan-ink" /> Sebelumnya
                            </span>
                        </div>
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col justify-center">
                        <Deferred data="chart" fallback={<Skeleton className="h-65 w-full" />}>
                            {chart && (
                                <AreaChart
                                    labels={chart.labels}
                                    series={[
                                        { name: 'Sebelumnya', values: chart.previous, ink: 'cyan' },
                                        { name: `${days} hari terakhir`, values: chart.current, ink: 'magenta' },
                                    ]}
                                />
                            )}
                        </Deferred>
                    </div>
                </section>

                <section className="panel flex min-w-0 flex-col overflow-hidden p-4 sm:p-6 lg:col-span-2">
                    <h2 className="mb-4 shrink-0 text-base font-bold">Paling banyak dibaca</h2>
                    <div className="flex min-w-0 flex-1 flex-col">
                        <Deferred data="top_posts" fallback={<div className="space-y-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-10" />)}</div>}>
                            {top_posts && top_posts.length > 0 ? (
                                <ol className="flex flex-1 flex-col justify-between gap-4">
                                    {top_posts.map((post, index) => (
                                        <li key={post.id} className="flex min-w-0 items-start gap-3">
                                            <span className="w-5 shrink-0 pt-0.5 text-lg font-extrabold leading-none tabular-nums text-ink-3">{index + 1}</span>
                                            <div className="min-w-0 flex-1">
                                                {post.url ? (
                                                    <Link href={post.url} className="line-clamp-2 wrap-break-word text-sm font-semibold leading-snug hover:underline">
                                                        {post.title}
                                                    </Link>
                                                ) : (
                                                    <p className="line-clamp-2 wrap-break-word text-sm font-semibold leading-snug">{post.title}</p>
                                                )}
                                                <div className="mt-2 flex min-w-0 items-center gap-3">
                                                    <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-sunken">
                                                        <div className="h-full rounded-full bg-magenta-ink" style={{ width: `${(post.views / maxViews) * 100}%` }} />
                                                    </div>
                                                    <span className="shrink-0 text-xs font-semibold tabular-nums text-ink-2">{formatNumber(post.views)}</span>
                                                </div>
                                            </div>
                                        </li>
                                    ))}
                                </ol>
                            ) : (
                                <p className="py-6 text-sm wrap-break-word text-ink-3">Belum ada data pembaca. Angka akan muncul begitu tulisan dibaca pengunjung.</p>
                            )}
                        </Deferred>
                    </div>
                </section>
            </div>

            <div className={cn('mt-6 grid min-w-0 items-stretch gap-6', activity && 'lg:grid-cols-5')}>
                <section className={cn('panel flex min-w-0 flex-col overflow-hidden', activity && 'lg:col-span-3')}>
                    <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 pt-5 sm:px-6">
                        <h2 className="text-base font-bold">Terakhir diubah</h2>
                        {can('posts.view') && (
                            <Link href="/admin/posts" className="shrink-0 text-sm font-semibold text-accent underline-offset-4 hover:underline">
                                Semua tulisan
                            </Link>
                        )}
                    </div>
                    {recent_posts.length === 0 ? (
                        <p className="flex-1 px-5 py-10 text-sm wrap-break-word text-ink-3 sm:px-6">Belum ada tulisan.</p>
                    ) : (
                        <ul className="mt-3 flex flex-1 flex-col divide-y divide-line">
                            {recent_posts.map((post) => (
                                <li key={post.id} className="flex flex-1 items-center gap-3 px-5 py-3.5 sm:gap-4 sm:px-6">
                                    <div className="min-w-0 flex-1">
                                        {post.url ? (
                                            <Link href={post.url} className="line-clamp-2 wrap-break-word text-sm font-semibold hover:underline">
                                                {post.title}
                                            </Link>
                                        ) : (
                                            <p className="line-clamp-2 wrap-break-word text-sm font-semibold">{post.title}</p>
                                        )}
                                        <p className="wrap-break-word text-xs text-ink-3">
                                            {post.category ?? 'Tanpa kategori'}, diubah {timeAgo(post.updated_at)}
                                        </p>
                                    </div>
                                    <span className="max-w-[45%] shrink-0 [&>span]:h-auto [&>span]:min-h-6 [&>span]:max-w-full [&>span]:whitespace-normal [&>span]:py-px [&>span]:text-center [&>span]:leading-tight">
                                        <StatusBadge status={post.status} label={post.status_label} scheduled={post.scheduled} />
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                {activity && (
                    <section className="panel flex min-w-0 flex-col overflow-hidden lg:col-span-2">
                        <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 pt-5 sm:px-6">
                            <h2 className="text-base font-bold">Aktivitas</h2>
                            <Link href="/admin/activity" className="shrink-0 text-sm font-semibold text-accent underline-offset-4 hover:underline">
                                Selengkapnya
                            </Link>
                        </div>
                        <ul className="mt-3 flex flex-1 flex-col divide-y divide-line">
                            {activity.map((item) => (
                                <li key={item.id} className="flex flex-1 flex-col justify-center px-5 py-3.5 sm:px-6">
                                    <p className="wrap-break-word text-sm leading-snug">{item.description}</p>
                                    <p className="mt-0.5 wrap-break-word text-xs text-ink-3">
                                        {item.user ?? 'Sistem'}, {timeAgo(item.created_at)}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>
        </>
    );
}
