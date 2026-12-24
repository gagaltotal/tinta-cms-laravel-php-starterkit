function xsrfToken(): string {
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
}

export class HttpError extends Error {
    constructor(
        public status: number,
        public body: { message?: string; errors?: Record<string, string[]> } | null,
    ) {
        super(body?.message ?? `HTTP ${status}`);
    }

    get firstError(): string {
        const errors = this.body?.errors;
        if (errors) {
            const first = Object.values(errors)[0];
            if (first?.length) return first[0];
        }
        return this.body?.message ?? 'Terjadi kesalahan. Coba lagi.';
    }
}

/** fetch JSON dengan token CSRF — untuk endpoint non-halaman (pratinjau, pustaka media, 2FA). */
export async function http<T>(url: string, options: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
    const isForm = options.body instanceof FormData;
    const response = await fetch(url, {
        method: options.method ?? (options.body ? 'POST' : 'GET'),
        credentials: 'same-origin',
        signal: options.signal,
        headers: {
            Accept: 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-XSRF-TOKEN': xsrfToken(),
            ...(options.body && !isForm ? { 'Content-Type': 'application/json' } : {}),
        },
        body: options.body ? (isForm ? (options.body as FormData) : JSON.stringify(options.body)) : undefined,
    });

    if (!response.ok) {
        throw new HttpError(response.status, await response.json().catch(() => null));
    }

    return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
}
