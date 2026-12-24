import { Monitor, Moon, Sun } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Segmented } from '@/components/ui';
import { useTheme, type Theme } from '@/lib/theme';
import { cn } from '@/lib/utils';

/** Tombol cepat terang/gelap dengan ikon yang berputar saat berganti. */
export function ThemeToggle({ className }: { className?: string }) {
    const { resolved, toggle } = useTheme();
    const dark = resolved === 'dark';

    return (
        <button
            type="button"
            onClick={toggle}
            className={cn('btn btn-ghost btn-icon relative overflow-hidden', className)}
            aria-label={dark ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'}
            title={dark ? 'Tema terang' : 'Tema gelap'}
        >
            <AnimatePresence mode="wait" initial={false}>
                <motion.span
                    key={resolved}
                    initial={{ y: 14, opacity: 0, rotate: -50 }}
                    animate={{ y: 0, opacity: 1, rotate: 0 }}
                    exit={{ y: -14, opacity: 0, rotate: 50 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="flex"
                >
                    {dark ? <Moon className="size-[1.1rem]" aria-hidden /> : <Sun className="size-[1.1rem]" aria-hidden />}
                </motion.span>
            </AnimatePresence>
        </button>
    );
}

/** Pilihan tiga arah (terang, gelap, ikuti sistem) untuk footer dan menu pengguna. */
export function ThemeSwitcher({ className }: { className?: string }) {
    const { theme, setTheme } = useTheme();

    return (
        <Segmented<Theme>
            id="theme-switcher"
            label="Tema tampilan"
            value={theme}
            onChange={setTheme}
            className={className}
            options={[
                { value: 'light', label: 'Terang', icon: <Sun className="size-3.5" aria-hidden /> },
                { value: 'dark', label: 'Gelap', icon: <Moon className="size-3.5" aria-hidden /> },
                { value: 'system', label: 'Sistem', icon: <Monitor className="size-3.5" aria-hidden /> },
            ]}
        />
    );
}
