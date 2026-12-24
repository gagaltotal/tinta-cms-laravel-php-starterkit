import { Description, Dialog, DialogBackdrop, DialogPanel, DialogTitle, Switch as HeadlessSwitch } from '@headlessui/react';
import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, Loader2, X } from 'lucide-react';
import { LayoutGroup, motion } from 'motion/react';
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { cn, hashString } from '@/lib/utils';
import type { PageMeta } from '@/types';

/* ---------- Tombol ---------- */
type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

export function btn(variant: Variant = 'secondary', size: Size = 'md', icon = false): string {
    return cn('btn', `btn-${variant}`, size !== 'md' && `btn-${size}`, icon && 'btn-icon');
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: Variant;
    size?: Size;
    icon?: boolean;
    loading?: boolean;
}

export function Button({ variant = 'secondary', size = 'md', icon, loading, className, children, disabled, type = 'button', ...props }: ButtonProps) {
    return (
        <button type={type} className={cn(btn(variant, size, icon), className)} disabled={disabled || loading} {...props}>
            {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {children}
        </button>
    );
}

/* ---------- Formulir ---------- */
interface FieldProps {
    label?: ReactNode;
    htmlFor?: string;
    error?: string;
    hint?: ReactNode;
    optional?: boolean;
    className?: string;
    children: ReactNode;
}

export function Field({ label, htmlFor, error, hint, optional, className, children }: FieldProps) {
    return (
        <div className={className}>
            {label && (
                <label htmlFor={htmlFor} className="label">
                    {label}
                    {optional && <span className="ml-1.5 font-normal text-ink-3">opsional</span>}
                </label>
            )}
            {children}
            {error ? (
                <p className="field-error" role="alert">
                    {error}
                </p>
            ) : hint ? (
                <p className="hint">{hint}</p>
            ) : null}
        </div>
    );
}

export function Input({ className, invalid, ...props }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
    return <input className={cn('input', className)} aria-invalid={invalid || undefined} {...props} />;
}

export function Textarea({ className, invalid, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
    return <textarea className={cn('input', className)} aria-invalid={invalid || undefined} {...props} />;
}

export function Select({ className, invalid, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
    return (
        <select className={cn('input', className)} aria-invalid={invalid || undefined} {...props}>
            {children}
        </select>
    );
}

interface SwitchProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
    label?: ReactNode;
    description?: ReactNode;
    disabled?: boolean;
    id?: string;
}

export function Switch({ checked, onChange, label, description, disabled, id }: SwitchProps) {
    return (
        <div className="flex items-start gap-3">
            <HeadlessSwitch
                id={id}
                checked={checked}
                onChange={onChange}
                disabled={disabled}
                className="group relative mt-0.5 inline-flex h-6 w-10 shrink-0 items-center rounded-full border border-line-strong bg-sunken transition-colors data-checked:border-ink data-checked:bg-ink data-disabled:opacity-50"
            >
                <span className="size-4 translate-x-1 rounded-full bg-ink-3 transition-transform duration-200 group-data-checked:translate-x-5 group-data-checked:bg-paper" />
            </HeadlessSwitch>
            {(label || description) && (
                <label htmlFor={id} className="min-w-0 cursor-pointer">
                    {label && <span className="block text-sm font-semibold">{label}</span>}
                    {description && <span className="hint mt-0 block">{description}</span>}
                </label>
            )}
        </div>
    );
}

interface SegmentedProps<T extends string> {
    id: string;
    value: T;
    onChange: (value: T) => void;
    options: { value: T; label: ReactNode; icon?: ReactNode }[];
    label?: string;
    className?: string;
}

/** Kontrol segmen dengan indikator yang meluncur antar pilihan. */
export function Segmented<T extends string>({ id, value, onChange, options, label, className }: SegmentedProps<T>) {
    return (
        <LayoutGroup id={id}>
            <div role="radiogroup" aria-label={label} className={cn('inline-flex rounded-[10px] border border-line-strong bg-sunken p-0.5', className)}>
                {options.map((option) => {
                    const active = option.value === value;
                    return (
                        <button
                            key={option.value}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => onChange(option.value)}
                            className={cn('relative inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold transition-colors', active ? 'text-ink' : 'text-ink-3 hover:text-ink')}
                        >
                            {active && <motion.span layoutId="segment" className="absolute inset-0 rounded-lg border border-line bg-panel shadow-sm" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
                            <span className="relative flex items-center gap-1.5">
                                {option.icon}
                                {option.label}
                            </span>
                        </button>
                    );
                })}
            </div>
        </LayoutGroup>
    );
}

/* ---------- Tampilan kecil ---------- */
export function Badge({ variant = 'neutral', className, children }: { variant?: 'neutral' | 'success' | 'warning' | 'danger' | 'info'; className?: string; children: ReactNode }) {
    return <span className={cn('badge', variant !== 'neutral' && `badge-${variant}`, className)}>{children}</span>;
}

export function Spinner({ className }: { className?: string }) {
    return <Loader2 className={cn('size-5 animate-spin text-ink-3', className)} aria-label="Memuat" />;
}

export function Skeleton({ className }: { className?: string }) {
    return <div aria-hidden className={cn('animate-pulse rounded-md bg-sunken', className)} />;
}

const avatarInks = ['--ink-cyan', '--ink-magenta', '--ink-yellow', '--ink-green', '--ink-orange', '--ink-violet'];

export function Avatar({ name, initials, className }: { name: string; initials?: string; className?: string }) {
    const text = initials ?? name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('');
    return (
        <span
            aria-hidden
            className={cn('inline-flex size-9 shrink-0 select-none items-center justify-center rounded-full text-[13px] font-bold text-[#0b0d19]', className)}
            style={{ backgroundColor: `var(${avatarInks[hashString(name) % avatarInks.length]})` }}
        >
            {text}
        </span>
    );
}

export function EmptyState({ icon, title, description, action, className }: { icon?: ReactNode; title: string; description?: ReactNode; action?: ReactNode; className?: string }) {
    return (
        <div className={cn('flex flex-col items-center rounded-[14px] border border-dashed border-line-strong px-6 py-14 text-center', className)}>
            {icon && <div className="mb-4 flex size-11 items-center justify-center rounded-full bg-sunken text-ink-2">{icon}</div>}
            <h2 className="text-base font-bold">{title}</h2>
            {description && <p className="mt-1.5 max-w-sm text-sm text-ink-2">{description}</p>}
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}

export function PageHeader({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
    return (
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
                <h1 className="text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-3xl">{title}</h1>
                {description && <p className="mt-1.5 max-w-2xl text-[0.9375rem] text-ink-2">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
    );
}

export function Section({ title, description, children, className }: { title: string; description?: ReactNode; children: ReactNode; className?: string }) {
    return (
        <section className={cn('panel', className)}>
            <header className="border-b border-line px-5 py-4 sm:px-6">
                <h2 className="text-base font-bold">{title}</h2>
                {description && <p className="mt-0.5 text-sm text-ink-2">{description}</p>}
            </header>
            <div className="px-5 py-5 sm:px-6">{children}</div>
        </section>
    );
}

/* ---------- Dialog ---------- */
const widths = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' };

interface ModalProps {
    open: boolean;
    onClose: () => void;
    title: ReactNode;
    description?: ReactNode;
    children: ReactNode;
    footer?: ReactNode;
    size?: keyof typeof widths;
}

export function Modal({ open, onClose, title, description, children, footer, size = 'md' }: ModalProps) {
    return (
        <Dialog open={open} onClose={onClose} className="relative z-80">
            <DialogBackdrop transition className="fixed inset-0 bg-ink/45 transition-opacity duration-200 data-closed:opacity-0" />
            <div className="fixed inset-0 overflow-y-auto">
                <div className="flex min-h-full items-end justify-center p-4 sm:items-center">
                    <DialogPanel
                        transition
                        className={cn(
                            'panel w-full shadow-[6px_6px_0_0_var(--line-strong)] transition duration-200 ease-out data-closed:translate-y-3 data-closed:opacity-0',
                            widths[size],
                        )}
                    >
                        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
                            <div className="min-w-0">
                                <DialogTitle className="text-lg font-bold">{title}</DialogTitle>
                                {description && <Description className="mt-1 text-sm text-ink-2">{description}</Description>}
                            </div>
                            <button type="button" onClick={onClose} aria-label="Tutup" className="btn btn-ghost btn-sm btn-icon -mr-2 shrink-0">
                                <X className="size-4" aria-hidden />
                            </button>
                        </div>
                        <div className="min-w-0 px-5 py-5 sm:px-6">{children}</div>
                        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-4 sm:px-6">{footer}</div>}
                    </DialogPanel>
                </div>
            </div>
        </Dialog>
    );
}

interface ConfirmProps {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    description?: ReactNode;
    confirmLabel?: string;
    processing?: boolean;
    danger?: boolean;
}

export function ConfirmDialog({ open, onClose, onConfirm, title, description, confirmLabel = 'Hapus', processing, danger = true }: ConfirmProps) {
    return (
        <Modal
            open={open}
            onClose={onClose}
            title={title}
            size="sm"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose}>
                        Batal
                    </Button>
                    <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={processing}>
                        {confirmLabel}
                    </Button>
                </>
            }
        >
            {description && <p className="text-sm leading-relaxed text-ink-2">{description}</p>}
        </Modal>
    );
}

/* ---------- Paginasi ---------- */
export const PER_PAGE_OPTIONS = [10, 25, 50, 100];

export function Pagination({
    meta,
    className,
    perPage,
    onPerPageChange,
}: {
    meta: PageMeta;
    className?: string;
    perPage?: number;
    onPerPageChange?: (value: number) => void;
}) {
    const hasSelector = typeof onPerPageChange === 'function';
    if (meta.last_page <= 1 && !hasSelector) return null;

    const item = 'inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2.5 text-sm font-semibold transition-colors';
    const currentPerPage = perPage ?? meta.per_page;
    const options = PER_PAGE_OPTIONS.includes(currentPerPage)
        ? PER_PAGE_OPTIONS
        : [...PER_PAGE_OPTIONS, currentPerPage].sort((a, b) => a - b);

    return (
        <nav
            aria-label="Navigasi halaman"
            className={cn('flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between', className)}
        >
            <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-start">
                <p className="text-sm text-ink-3">
                    {meta.total === 0 ? '0 dari 0' : `${meta.from}–${meta.to} dari ${meta.total}`}
                </p>
                {hasSelector && (
                    <label className="flex items-center gap-2 text-sm text-ink-3">
                        <span className="whitespace-nowrap">Baris</span>
                        <select
                            value={currentPerPage}
                            onChange={(event) => onPerPageChange(Number(event.target.value))}
                            aria-label="Jumlah baris per halaman"
                            className="input h-9 w-19 px-3 text-sm"
                        >
                            {options.map((option) => (
                                <option key={option} value={option}>
                                    {option}
                                </option>
                            ))}
                        </select>
                    </label>
                )}
            </div>
            {meta.last_page > 1 && (
                <div className="flex flex-wrap items-center gap-1">
                    {meta.prev_url ? (
                        <Link href={meta.prev_url} preserveScroll className={cn(item, 'text-ink-2 hover:bg-sunken')} aria-label="Halaman sebelumnya">
                            <ChevronLeft className="size-4" aria-hidden />
                        </Link>
                    ) : (
                        <span className={cn(item, 'text-ink-3 opacity-40')}>
                            <ChevronLeft className="size-4" aria-hidden />
                        </span>
                    )}
                    {meta.pages.map((p, i) =>
                        p === null ? (
                            <span key={`gap-${i}`} className={cn(item, 'text-ink-3')}>
                                …
                            </span>
                        ) : (
                            <Link key={p.page} href={p.url} preserveScroll aria-current={p.current ? 'page' : undefined} className={cn(item, p.current ? 'bg-ink text-paper' : 'text-ink-2 hover:bg-sunken')}>
                                {p.page}
                            </Link>
                        ),
                    )}
                    {meta.next_url ? (
                        <Link href={meta.next_url} preserveScroll className={cn(item, 'text-ink-2 hover:bg-sunken')} aria-label="Halaman berikutnya">
                            <ChevronRight className="size-4" aria-hidden />
                        </Link>
                    ) : (
                        <span className={cn(item, 'text-ink-3 opacity-40')}>
                            <ChevronRight className="size-4" aria-hidden />
                        </span>
                    )}
                </div>
            )}
        </nav>
    );
}
