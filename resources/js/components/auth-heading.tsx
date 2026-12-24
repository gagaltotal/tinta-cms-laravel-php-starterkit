import type { ReactNode } from 'react';

export function AuthHeading({ title, description }: { title: string; description?: ReactNode }) {
    return (
        <div className="mb-8">
            <h1 className="text-4xl font-extrabold tracking-[-0.04em]">{title}</h1>
            {description && <p className="mt-2.5 text-[0.9375rem] leading-relaxed text-ink-2">{description}</p>}
        </div>
    );
}

export function Notice({ children, variant = 'success' }: { children: ReactNode; variant?: 'success' | 'info' | 'warning' | 'danger' }) {
    const styles = { success: 'bg-success-bg text-success', info: 'bg-info-bg text-info', warning: 'bg-warning-bg text-warning', danger: 'bg-danger-bg text-danger' };
    return (
        <div role="status" className={`mb-6 rounded-[10px] px-4 py-3 text-sm font-medium ${styles[variant]}`}>
            {children}
        </div>
    );
}
