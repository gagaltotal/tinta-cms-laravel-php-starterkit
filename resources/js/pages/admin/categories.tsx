import { TaxonomyPage, type TaxonomyItem } from '@/components/taxonomy-page';
import type { InkName, Paginated } from '@/types';

export default function Categories({ items, filters, inks }: { items: Paginated<TaxonomyItem>; filters: { q: string; per_page: number }; inks: InkName[] }) {
    return <TaxonomyPage kind="category" items={items} filters={filters} inks={inks} />;
}
