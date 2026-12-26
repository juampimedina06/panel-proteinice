import { toAppError } from '../errors/appError.ts';
import type { Client } from '../supabase/client.ts';
import { fetchPage } from '../supabase/pages.ts';
import { movementSchema, stockSchema, type Movement, type Stock } from './stock.ts';

export const STOCK_COLUMNS = 'flavor_id, size_id, pots, tracked';
export const MOVEMENT_COLUMNS = 'id, flavor_id, size_id, delta, balance, reason, actor, note, created_at, order_id';
export const MOVEMENT_SELECT = `${MOVEMENT_COLUMNS}, orders(number)`;
export const MOVEMENTS_PER_PAGE = 20;

export async function fetchStock(client: Client): Promise<Stock[]> {
  const { data, error } = await client.from('stock').select(STOCK_COLUMNS);
  if (error) throw toAppError(error);
  return stockSchema.array().parse(data);
}

/** Newest first; `pot` is a `flavor|size` key or null for all of them. */
export async function fetchMovements(client: Client, page: number, pot: string | null): Promise<{ movements: Movement[]; total: number }> {
  const query = () => {
    let select = client.from('stock_movements').select(MOVEMENT_SELECT, { count: 'exact' });
    if (pot) {
      const [flavorId = '', sizeId = ''] = pot.split('|');
      select = select.eq('flavor_id', flavorId).eq('size_id', sizeId);
    }
    return select.order('id', { ascending: false });
  };
  const { rows, total } = await fetchPage(query, page, MOVEMENTS_PER_PAGE);
  return { movements: movementSchema.array().parse(rows), total };
}

export interface Adjustment {
  flavorId: string;
  sizeId: string;
  /** Added to the current count. Not idempotent: never resend without checking. */
  delta: number;
  tracked?: boolean;
  note?: string;
}

export function adjustStockArgs({ flavorId, sizeId, delta, tracked, note }: Adjustment) {
  return { p_flavor_id: flavorId, p_size_id: sizeId, p_delta: delta, p_tracked: tracked ?? null, p_note: note?.trim() || null };
}

export async function adjustStock(client: Client, adjustment: Adjustment): Promise<Stock> {
  const { data, error } = await client.rpc('adjust_stock', adjustStockArgs(adjustment));
  if (error) throw toAppError(error);
  return stockSchema.parse(data);
}
