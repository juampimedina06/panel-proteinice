import type { Catalog } from '../../core/catalog/catalog.ts';
import { potKey } from '../../core/stock/stock.ts';

/** `flavor|size` -> "Chocolate 1/4 kg", in catalog order. */
export function potNames(catalog: Pick<Catalog, 'flavors' | 'sizes'>): Map<string, string> {
  return new Map(catalog.flavors.flatMap((flavor) =>
    catalog.sizes.map((size) => [potKey(flavor.id, size.id), `${flavor.name} ${size.label}`] as const)));
}
