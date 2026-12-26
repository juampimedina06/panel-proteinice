import { z } from 'zod';
import { fetchPendingDeliveries } from '../club/club.actions.ts';
import type { ClubDelivery } from '../club/club.ts';
import { toAppError } from '../errors/appError.ts';
import { STOCK_COLUMNS } from '../stock/stock.actions.ts';
import { stockSchema, type Stock } from '../stock/stock.ts';
import type { Client } from '../supabase/client.ts';
import { fetchAll } from '../supabase/pages.ts';
import { productionOrderSchema, totalSchema, type PotTotal, type ProductionOrder } from './production.ts';

export const PRODUCTION_ORDER_SELECT =
  'id, number, status, delivery_mode, customer_name, order_items(id, kind, product_id, name, detail, quantity, order_item_pots(flavor_id, size_id, pots))';

export interface Production {
  totals: PotTotal[];
  stock: Stock[];
  orders: ProductionOrder[];
  deliveries: ClubDelivery[];
  /** Combos delivered in several parts, whose pots are counted through their deliveries. */
  clubComboIds: string[];
}

export async function fetchProduction(client: Client, until: string): Promise<Production> {
  const [totals, stock, combos, orders, deliveries] = await Promise.all([
    client.rpc('production_pending', { p_club_until: until }),
    client.from('stock').select(STOCK_COLUMNS),
    client.from('combos').select('id, deliveries'),
    fetchAll(() => client.from('orders').select(PRODUCTION_ORDER_SELECT, { count: 'exact' })
      .in('status', ['new', 'preparing']).order('number')),
    fetchPendingDeliveries(client, until),
  ]);
  for (const result of [totals, stock, combos]) if (result.error) throw toAppError(result.error);
  return {
    totals: totalSchema.array().parse(totals.data),
    stock: stockSchema.array().parse(stock.data),
    clubComboIds: z.array(z.object({ id: z.string(), deliveries: z.number() })).parse(combos.data)
      .filter((combo) => combo.deliveries > 1).map((combo) => combo.id),
    orders: productionOrderSchema.array().parse(orders),
    deliveries,
  };
}
