import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

/**
 * Menampilkan HTML hasil render server. HTML ini SELALU berasal dari
 * App\Support\Markdown (html_input=strip, tautan tidak aman dibuang); jangan
 * pernah meneruskan string yang tidak berasal dari sana ke komponen ini.
 */
export function Prose({ html, className }: { html: string; className?: string }) {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const root = ref.current;
        if (!root) return;

        root.querySelectorAll('pre').forEach((pre) => {
            if (pre.querySelector('.copy-code')) return;

            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'copy-code';
            button.textContent = 'Salin';
            button.setAttribute('aria-label', 'Salin kode');
            button.addEventListener('click', async () => {
                try {
                    await navigator.clipboard.writeText(pre.querySelector('code')?.textContent ?? '');
                    button.textContent = 'Tersalin';
                } catch {
                    button.textContent = 'Gagal';
                }
                window.setTimeout(() => (button.textContent = 'Salin'), 1600);
            });
            pre.appendChild(button);
        });
    }, [html]);

    return <div ref={ref} className={cn('prose-tinta', className)} dangerouslySetInnerHTML={{ __html: html }} />;
}
