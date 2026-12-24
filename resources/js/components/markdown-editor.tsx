import { Bold, Code, Heading2, Image as ImageIcon, Italic, Link2, List, ListOrdered, Quote } from 'lucide-react';
import { useEffect, useImperativeHandle, useRef, useState, type KeyboardEvent, type Ref } from 'react';
import { Prose } from '@/components/prose';
import { Segmented, Spinner } from '@/components/ui';
import { http, HttpError } from '@/lib/http';
import { cn } from '@/lib/utils';

export interface EditorHandle {
    insert: (text: string) => void;
}

interface Props {
    value: string;
    onChange: (value: string) => void;
    error?: string;
    onPickImage?: () => void;
    ref?: Ref<EditorHandle>;
    minHeight?: number;
}

type Edit = { text: string; from: number; to: number };

export function MarkdownEditor({ value, onChange, error, onPickImage, ref, minHeight = 460 }: Props) {
    const area = useRef<HTMLTextAreaElement>(null);
    const [mode, setMode] = useState<'write' | 'preview'>('write');
    const [html, setHtml] = useState('');
    const [loading, setLoading] = useState(false);
    const [previewError, setPreviewError] = useState<string | null>(null);

    /** Terapkan perubahan pada teks, lalu pulihkan fokus dan seleksi. */
    const commit = ({ text, from, to }: Edit) => {
        onChange(text);
        requestAnimationFrame(() => {
            area.current?.focus();
            area.current?.setSelectionRange(from, to);
        });
    };

    const selection = () => {
        const el = area.current;
        const start = el?.selectionStart ?? value.length;
        const end = el?.selectionEnd ?? value.length;
        return { start, end, selected: value.slice(start, end) };
    };

    const wrap = (before: string, after: string, placeholder: string) => {
        const { start, end, selected } = selection();
        const inner = selected || placeholder;
        commit({ text: value.slice(0, start) + before + inner + after + value.slice(end), from: start + before.length, to: start + before.length + inner.length });
    };

    const prefixLines = (prefix: (index: number) => string) => {
        const { start, end } = selection();
        const lineStart = value.lastIndexOf('\n', start - 1) + 1;
        const lineEndIdx = value.indexOf('\n', end);
        const lineEnd = lineEndIdx === -1 ? value.length : lineEndIdx;
        const block = value.slice(lineStart, lineEnd).split('\n').map((line, i) => prefix(i) + line).join('\n');
        commit({ text: value.slice(0, lineStart) + block + value.slice(lineEnd), from: lineStart, to: lineStart + block.length });
    };

    const insert = (text: string) => {
        const { start, end } = selection();
        const needsBreak = start > 0 && value[start - 1] !== '\n';
        const chunk = (needsBreak ? '\n\n' : '') + text + '\n\n';
        const caret = start + chunk.length;
        commit({ text: value.slice(0, start) + chunk + value.slice(end), from: caret, to: caret });
    };

    useImperativeHandle(ref, () => ({ insert }));

    const code = () => {
        const { selected } = selection();
        if (selected.includes('\n')) wrap('```\n', '\n```', '');
        else wrap('`', '`', 'kode');
    };

    const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if (!(event.ctrlKey || event.metaKey)) return;
        const key = event.key.toLowerCase();
        if (key === 'b') (event.preventDefault(), wrap('**', '**', 'teks tebal'));
        else if (key === 'i') (event.preventDefault(), wrap('*', '*', 'teks miring'));
        else if (key === 'k') (event.preventDefault(), wrap('[', '](https://)', 'teks tautan'));
    };

    // Pratinjau memakai pengubah Markdown yang sama dengan situs publik (lewat server).
    useEffect(() => {
        if (mode !== 'preview') return;

        const controller = new AbortController();
        setLoading(true);
        setPreviewError(null);

        const timer = window.setTimeout(async () => {
            try {
                const data = await http<{ html: string }>('/admin/preview', { method: 'POST', body: { content: value }, signal: controller.signal });
                setHtml(data.html);
                setLoading(false);
            } catch (e) {
                if ((e as Error).name === 'AbortError') return;
                setPreviewError(e instanceof HttpError ? e.firstError : 'Pratinjau gagal dimuat.');
                setLoading(false);
            }
        }, 200);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [mode, value]);

    const words = (value.match(/[\p{L}\p{N}']+/gu) ?? []).length;

    const tools = [
        { label: 'Subjudul', icon: Heading2, run: () => prefixLines(() => '## ') },
        { label: 'Tebal (Ctrl+B)', icon: Bold, run: () => wrap('**', '**', 'teks tebal') },
        { label: 'Miring (Ctrl+I)', icon: Italic, run: () => wrap('*', '*', 'teks miring') },
        { label: 'Tautan (Ctrl+K)', icon: Link2, run: () => wrap('[', '](https://)', 'teks tautan') },
        { label: 'Kutipan', icon: Quote, run: () => prefixLines(() => '> ') },
        { label: 'Kode', icon: Code, run: code },
        { label: 'Daftar poin', icon: List, run: () => prefixLines(() => '- ') },
        { label: 'Daftar bernomor', icon: ListOrdered, run: () => prefixLines((i) => `${i + 1}. `) },
    ];

    return (
        <div>
            <div className={cn('panel overflow-hidden', error && 'border-danger')}>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-sunken/60 px-2 py-1.5">
                    <div className="flex flex-wrap items-center gap-0.5" role="toolbar" aria-label="Pemformatan teks">
                        {tools.map((tool) => (
                            <button key={tool.label} type="button" onClick={tool.run} disabled={mode === 'preview'} title={tool.label} aria-label={tool.label} className="btn btn-ghost btn-sm btn-icon">
                                <tool.icon className="size-4" aria-hidden />
                            </button>
                        ))}
                        {onPickImage && (
                            <button type="button" onClick={onPickImage} disabled={mode === 'preview'} title="Sisipkan gambar dari pustaka media" aria-label="Sisipkan gambar" className="btn btn-ghost btn-sm btn-icon">
                                <ImageIcon className="size-4" aria-hidden />
                            </button>
                        )}
                    </div>
                    <Segmented
                        id="editor-mode"
                        label="Mode editor"
                        value={mode}
                        onChange={setMode}
                        options={[
                            { value: 'write', label: 'Tulis' },
                            { value: 'preview', label: 'Pratinjau' },
                        ]}
                    />
                </div>

                {mode === 'write' ? (
                    <textarea
                        ref={area}
                        value={value}
                        onChange={(event) => onChange(event.target.value)}
                        onKeyDown={onKeyDown}
                        spellCheck
                        aria-label="Isi tulisan (Markdown)"
                        placeholder="Mulai menulis… Gunakan Markdown: ## subjudul, **tebal**, [tautan](https://…)"
                        style={{ minHeight }}
                        className="block w-full resize-y bg-panel p-5 font-mono text-[0.9rem] leading-7 outline-none placeholder:text-ink-3"
                    />
                ) : (
                    <div style={{ minHeight }} className="bg-panel p-6">
                        {loading && !html ? (
                            <div className="flex justify-center py-16">
                                <Spinner />
                            </div>
                        ) : previewError ? (
                            <p className="field-error">{previewError}</p>
                        ) : html ? (
                            <Prose html={html} />
                        ) : (
                            <p className="text-sm text-ink-3">Belum ada isi untuk dipratinjau.</p>
                        )}
                    </div>
                )}

                <div className="flex items-center justify-between border-t border-line bg-sunken/60 px-4 py-2 text-xs text-ink-3">
                    <span>{words.toLocaleString('id-ID')} kata, sekitar {Math.max(1, Math.ceil(words / 200))} menit baca</span>
                    <span>Markdown didukung</span>
                </div>
            </div>
            {error && (
                <p className="field-error" role="alert">
                    {error}
                </p>
            )}
        </div>
    );
}
