import { Head } from '@inertiajs/react';
import { ProfileTabs } from '@/components/profile-tabs';
import { TwoFactorPanel } from '@/components/two-factor-panel';
import { PageHeader, Section } from '@/components/ui';

export default function Security({ twoFactor }: { twoFactor: { enabled: boolean; pending: boolean } }) {
    return (
        <>
            <Head title="Keamanan akun" />
            <PageHeader title="Akun saya" description="Lindungi akun Anda dari pengambilalihan." />
            <ProfileTabs />

            <div className="max-w-3xl space-y-6">
                <TwoFactorPanel enabled={twoFactor.enabled} pending={twoFactor.pending} />

                <Section title="Perlindungan yang selalu aktif" description="Tanpa perlu diatur, aplikasi ini sudah menerapkan:">
                    <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-2">
                        <li>Pembatasan percobaan masuk dan penundaan setelah beberapa kali gagal.</li>
                        <li>Sesi dienkripsi, cookie hanya dikirim lewat HTTP dan dikunci terhadap permintaan lintas situs.</li>
                        <li>Sesi di perangkat lain berakhir otomatis saat kata sandi diganti.</li>
                        <li>Setiap masuk, keluar, dan perubahan penting dicatat di log aktivitas.</li>
                    </ul>
                </Section>
            </div>
        </>
    );
}
