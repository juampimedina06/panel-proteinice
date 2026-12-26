import { z } from 'zod';
import { toAppError } from '../errors/appError.ts';
import type { Client } from '../supabase/client.ts';
import { comboSchema, flavorSchema, sizeSchema, type Catalog } from './catalog.ts';

export const CATALOG_COLUMNS = {
  flavors: 'id, name, available',
  sizes: 'id, label, price_pickup, price_delivery',
  combos: 'id, name, price, size_id, pot_count, allow_mix, available',
} as const;

async function read<T>(client: Client, table: keyof typeof CATALOG_COLUMNS, schema: z.ZodType<T>): Promise<T[]> {
  const { data, error } = await client.from(table).select(CATALOG_COLUMNS[table]).order('sort_order');
  if (error) throw toAppError(error);
  return z.array(schema).parse(data);
}

export async function fetchCatalog(client: Client): Promise<Catalog> {
  const [flavors, sizes, combos] = await Promise.all([
    read(client, 'flavors', flavorSchema),
    read(client, 'sizes', sizeSchema),
    read(client, 'combos', comboSchema),
  ]);
  return { flavors, sizes, combos };
}
