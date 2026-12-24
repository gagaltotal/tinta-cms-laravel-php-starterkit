import { X } from 'lucide-react';
import { useId, useMemo, useState, type KeyboardEvent } from 'react';
import { cn } from '@/lib/utils';

interface Props {
    value: string[];
    onChange: (tags: string[]) => void;
    suggestions?: string[];
    max?: number;
    invalid?: boolean;
}

export function TagInput({ value, onChange, suggestions = [], max = 10, invalid }: Props) {
    const [text, setText] = useState('');
    const [focused, setFocused] = useState(false);
    const listId = useId();

    const add = (raw: string) => {
        const tag = raw.trim().replace(/\s+/g, ' ');
        if (tag.length < 2 || tag.length > 40 || value.length >= max) return;
        if (value.some((t) => t.toLowerCase() === tag.toLowerCase())) return;
        onChange([...value, tag]);
        setText('');
    };

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter' || event.key === ',') {
            event.preventDefault();
            add(text);
        } else if (event.key === 'Backspace' && text === '' && value.length > 0) {
            onChange(value.slice(0, -1));
        }
    };

    const matches = useMemo(() => {
        const q = text.trim().toLowerCase();
        return suggestions.filter((s) => !value.some((t) => t.toLowerCase() === s.toLowerCase()) && (q === '' || s.toLowerCase().includes(q))).slice(0, 6);
    }, [suggestions, value, text]);

    return (
        <div className="relative">
            <div className={cn('flex min-h-10 flex-wrap items-center gap-1.5 rounded-[10px] border bg-panel px-2 py-1.5 focus-within:border-accent focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--accent)_22%,transparent)]', invalid ? 'border-danger' : 'border-line-strong')}>
                {value.map((tag) => (
                    <span key={tag} className="inline-flex items-center gap-1 rounded-md bg-sunken py-1 pl-2.5 pr-1 text-[13px] font-semibold">
                        {tag}
                        <button type="button" onClick={() => onChange(value.filter((t) => t !== tag))} className="rounded p-0.5 text-ink-3 hover:bg-line hover:text-ink" aria-label={`Hapus tag ${tag}`}>
                            <X className="size-3.5" aria-hidden />
                        </button>
                    </span>
                ))}
                <input
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    onKeyDown={onKeyDown}
                    onFocus={() => setFocused(true)}
                    onBlur={() => (setFocused(false), add(text))}
                    disabled={value.length >= max}
                    placeholder={value.length === 0 ? 'Ketik tag lalu tekan Enter' : value.length >= max ? '' : 'Tambah tag'}
                    aria-label="Tambah tag"
                    aria-controls={focused && matches.length > 0 ? listId : undefined}
                    maxLength={40}
                    className="min-w-28 flex-1 bg-transparent px-1.5 py-1 text-sm outline-none placeholder:text-ink-3"
                />
            </div>
            {focused && matches.length > 0 && (
                <ul id={listId} className="panel absolute inset-x-0 top-full z-20 mt-1.5 max-h-48 overflow-y-auto p-1 shadow-[4px_4px_0_0_var(--line-strong)]">
                    {matches.map((s) => (
                        <li key={s}>
                            <button type="button" onMouseDown={(event) => (event.preventDefault(), add(s))} className="w-full rounded-md px-3 py-1.5 text-left text-sm font-medium hover:bg-sunken">
                                {s}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            <p className="hint">Maksimal {max} tag. Pisahkan dengan Enter atau koma.</p>
        </div>
    );
}
