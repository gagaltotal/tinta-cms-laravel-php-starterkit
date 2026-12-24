import { Head, Link } from '@inertiajs/react';
import { RegisteredText } from '@/components/registered-text';
import { btn } from '@/components/ui';

const messages: Record<number, { title: string; body: string }> = {
    403: { title: 'Akses ditolak', body: 'Akun Anda tidak memiliki izin untuk membuka halaman ini. Jika menurut Anda ini keliru, hubungi administrator.' },
    404: { title: 'Halaman tidak ditemukan', body: 'Alamat yang Anda buka tidak ada, atau tulisannya sudah dipindahkan atau dihapus.' },
    429: { title: 'Terlalu banyak permintaan', body: 'Anda mengirim permintaan terlalu cepat. Tunggu sebentar lalu coba lagi.' },
    500: { title: 'Terjadi kesalahan di server', body: 'Kami sudah mencatat masalah ini. Silakan coba lagi beberapa saat lagi.' },
    503: { title: 'Sedang dalam pemeliharaan', body: 'Situs sedang diperbarui. Silakan kembali beberapa menit lagi.' },
};

export default function ErrorPage({ status }: { status: number }) {
    const message = messages[status] ?? messages[500];

    return (
        <>
            <Head title={message.title} />
            <div className="mx-auto flex min-h-[62vh] max-w-3xl flex-col justify-center px-5 py-20 sm:px-8">
                <p className="text-[clamp(6rem,24vw,14rem)] font-extrabold leading-[0.85] tracking-[-0.06em]" aria-label={`Galat ${status}`}>
                    <RegisteredText settle={false}>{String(status)}</RegisteredText>
                </p>
                <h1 className="mt-10 text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl">{message.title}</h1>
                <p className="mt-3 max-w-lg text-lg leading-relaxed text-ink-2">{message.body}</p>
                <div className="mt-9 flex flex-wrap gap-3">
                    <Link href="/" className={btn('primary', 'lg')}>
                        Kembali ke beranda
                    </Link>
                    <Link href="/blog" className={btn('secondary', 'lg')}>
                        Lihat semua tulisan
                    </Link>
                </div>
            </div>
        </>
    );
}
