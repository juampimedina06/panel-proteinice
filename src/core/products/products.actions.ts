import { z } from 'zod';
import { toAppError } from '../errors/appError.ts';
import type { Client } from '../supabase/client.ts';
import { guardedUpdate, type GuardedUpdate } from '../supabase/guardedUpdate.ts';
import { adminComboSchema, adminFlavorSchema, adminSizeSchema, type AdminCombo, type AdminFlavor, type AdminSize } from './products.ts';

export const PRODUCT_COLUMNS = {
  flavors: 'id, name, description, available',
  sizes: 'id, label, price_pickup, price_delivery',
  combos: 'id, name, description, price, available',
} as const;

const SCHEMAS = { flavors: adminFlavorSchema, sizes: adminSizeSchema, combos: adminComboSchema };

export type ProductTable = keyof typeof SCHEMAS;

export interface Products {
  flavors: AdminFlavor[];
  sizes: AdminSize[];
  combos: AdminCombo[];
}

export async function fetchProducts(client: Client): Promise<Products> {
  const read = async <T>(table: ProductTable, schema: z.ZodType<T>): Promise<T[]> => {
    const { data, error } = await client.from(table).select(PRODUCT_COLUMNS[table]).order('sort_order');
    if (error) throw toAppError(error);
    return z.array(schema).parse(data);
  };
  const [flavors, sizes, combos] = await Promise.all([
    read('flavors', adminFlavorSchema),
    read('sizes', adminSizeSchema),
    read('combos', adminComboSchema),
  ]);
  return { flavors, sizes, combos };
}

export type ProductChange = { table: ProductTable; id: string } & Pick<GuardedUpdate<unknown>, 'expected' | 'changes'>;

export function updateProduct(client: Client, change: ProductChange) {
  const schema: z.ZodType<AdminFlavor | AdminSize | AdminCombo> = SCHEMAS[change.table];
  return guardedUpdate(client, { ...change, columns: PRODUCT_COLUMNS[change.table], schema });
}
