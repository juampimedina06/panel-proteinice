import { z } from 'zod';
import { toAppError } from '../errors/appError.ts';
import type { Client } from '../supabase/client.ts';
import { ORDER_DETAIL_SELECT, ORDER_SELECT } from './columns.ts';
import { dayBounds } from './dates.ts';
import { PAGE_SIZE, searchExpression, type HistoryFilters } from './filters.ts';
import {
  ACTIVE_STATUSES, orderDetailSchema, orderSchema,
  type Order, type OrderDetail, type OrderStatus, type PaymentMethod, type PaymentStatus,
} from './order.ts';

const ordersSchema = z.array(orderSchema);

/**
 * All active orders, oldest first. Keyset pages by order number so the API row limit,
 * whatever it is, can never silently truncate the board.
 */
export async function fetchActiveOrders(client: Client): Promise<Order[]> {
  const orders: Order[] = [];
  let after = 0;
  for (;;) {
    const { data, error, count } = await client
      .from('orders')
      .select(ORDER_SELECT, { count: 'exact' })
      .in('status', [...ACTIVE_STATUSES])
      .gt('number', after)
      .order('number', { ascending: true });
    if (error) throw toAppError(error);
    const page = ordersSchema.parse(data);
    orders.push(...page);
    const last = page.at(-1);
    if (!last || (count ?? 0) <= page.length) return orders;
    after = last.number;
  }
}

export interface HistoryPage {
  orders: Order[];
  total: number;
}

export async function fetchHistory(client: Client, filters: HistoryFilters): Promise<HistoryPage> {
  let query = client.from('orders').select(ORDER_SELECT, { count: 'exact' });
  if (filters.status) query = query.eq('status', filters.status);
  if (filters.mode) query = query.eq('delivery_mode', filters.mode);
  if (filters.payment) query = query.eq('payment_status', filters.payment);
  const { gte, lt } = dayBounds(filters.from, filters.to);
  if (gte) query = query.gte('created_at', gte);
  if (lt) query = query.lt('created_at', lt);
  const search = searchExpression(filters.search);
  if (search && 'or' in search) query = query.or(search.or);
  else if (search) query = query.ilike('customer_name', search.name);

  const start = (filters.page - 1) * PAGE_SIZE;
  const { data, error, count } = await query
    .order('number', { ascending: false })
    .range(start, start + PAGE_SIZE - 1);
  // PGRST103: the page is past the last row, e.g. a stale URL.
  if (error?.code === 'PGRST103') return { orders: [], total: count ?? 0 };
  if (error) throw toAppError(error);
  return { orders: ordersSchema.parse(data), total: count ?? 0 };
}

export async function fetchOrder(client: Client, id: string): Promise<OrderDetail | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const { data, error } = await client
    .from('orders')
    .select(ORDER_DETAIL_SELECT)
    .eq('id', id)
    .order('created_at', { referencedTable: 'order_events', ascending: true })
    .order('id', { referencedTable: 'order_items', ascending: true })
    .maybeSingle();
  if (error) throw toAppError(error);
  return data === null ? null : orderDetailSchema.parse(data);
}

export type OrderMutation =
  | { type: 'status'; status: OrderStatus }
  | { type: 'payment'; status: PaymentStatus; method: PaymentMethod | null }
  | { type: 'shipping'; cost: number | null }
  | { type: 'discount'; discount: number }
  | { type: 'note'; note: string };

/** RPC name and arguments for each order change. Checked against the schema in tests. */
export function orderRpc(orderId: string, change: OrderMutation): { fn: string; args: Record<string, unknown> } {
  const id = { p_order_id: orderId };
  switch (change.type) {
    case 'status':
      return { fn: 'set_order_status', args: { ...id, p_status: change.status } };
    case 'payment':
      return { fn: 'set_order_payment', args: { ...id, p_payment_status: change.status, p_payment_method: change.method } };
    case 'shipping':
      return { fn: 'set_order_shipping', args: { ...id, p_shipping_cost: change.cost } };
    case 'discount':
      return { fn: 'set_order_discount', args: { ...id, p_discount: change.discount } };
    case 'note':
      return { fn: 'update_order_internal_note', args: { ...id, p_note: change.note } };
  }
}

export async function changeOrder(client: Client, orderId: string, change: OrderMutation): Promise<void> {
  const { fn, args } = orderRpc(orderId, change);
  const { error } = await client.rpc(fn, args);
  if (error) throw toAppError(error);
}
