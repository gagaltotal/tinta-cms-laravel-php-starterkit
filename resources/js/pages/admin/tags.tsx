import { TaxonomyPage, type TaxonomyItem } from '@/components/taxonomy-page';
import type { Paginated } from '@/types';

export default function Tags({ items, filters }: { items: Paginated<TaxonomyItem>; filters: { q: string; per_page: number } }) {
    return <TaxonomyPage kind="tag" items={items} filters={filters} />;
}
