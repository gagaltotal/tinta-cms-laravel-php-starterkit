import { Badge } from '@/components/ui';

export function StatusBadge({ status, label, scheduled }: { status: string; label: string; scheduled?: boolean }) {
    if (scheduled) return <Badge variant="info">Terjadwal</Badge>;
    const variant = status === 'published' ? 'success' : status === 'draft' ? 'warning' : 'neutral';
    return <Badge variant={variant}>{label}</Badge>;
}
