import { z } from 'zod';
import { toAppError } from '../errors/appError.ts';
import type { Client } from '../supabase/client.ts';
import { ORDER_DETAIL_SELECT, ORDER_SELECT } from './columns.ts';
import { dayBounds } from './dates.ts';
import { PAGE_SIZE, searchExpression, type HistoryFilters } from './filters.ts';
import {
  ACTIVE_STATUSES, liveOrders, orderDetailSchema, orderRowSchema, parseOrderRows,
  type OrderDetail, type OrderList, type OrderRow, type OrderStatus, type PaymentMethod, type PaymentStatus,
} from './order.ts';

/**
 * All active orders, oldest first. Keyset pages by order number so the API row limit,
 * whatever it is, can never silently truncate the board.
 */
export async function fetchActiveOrders(client: Client): Promise<OrderList> {
  const list: OrderList = { orders: [], broken: [] };
  let after = 0;
  for (;;) {
    const { data, error, count } = await client
      .from('orders')
      .select(ORDER_SELECT, { count: 'exact' })
      .in('status', [...ACTIVE_STATUSES])
      .gt('number', after)
      .order('number', { ascending: true });
    if (error) throw toAppError(error);
    const page = parseOrderRows(data);
    list.orders.push(...page.orders);
    list.broken.push(...page.broken);
    const rows = liveOrders(page);
    const last = Math.max(after, ...rows.map((order) => order.number ?? 0));
    if (last === after || (count ?? 0) <= rows.length) return list;
    after = last;
  }
}

export interface HistoryResult extends OrderList {
  total: number;
}

function historyQuery(client: Client, filters: HistoryFilters, head: boolean) {
  let query = client.from('orders').select(head ? 'id' : ORDER_SELECT, { count: 'exact', head });
  if (filters.status) query = query.eq('status', filters.status);
  if (filters.mode) query = query.eq('delivery_mode', filters.mode);
  if (filters.payment) query = query.eq('payment_status', filters.payment);
  const { gte, lt } = dayBounds(filters.from, filters.to);
  if (gte) query = query.gte('created_at', gte);
  if (lt) query = query.lt('created_at', lt);
  const search = searchExpression(filters.search);
  if (search && 'or' in search) query = query.or(search.or);
  else if (search) query = query.ilike('customer_name', search.name);
  return query;
}

export async function fetchHistory(client: Client, filters: HistoryFilters): Promise<HistoryResult> {
  const start = (filters.page - 1) * PAGE_SIZE;
  const { data, error, count } = await historyQuery(client, filters, false)
    .order('number', { ascending: false })
    .range(start, start + PAGE_SIZE - 1);
  // PGRST103: the page is past the last row, e.g. a stale URL. The total still has to be real.
  if (error?.code === 'PGRST103') {
    const counted = await historyQuery(client, filters, true);
    if (counted.error) throw toAppError(counted.error);
    return { orders: [], broken: [], total: counted.count ?? 0 };
  }
  if (error) throw toAppError(error);
  return { ...parseOrderRows(data), total: count ?? 0 };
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

/** Resolves to the saved order row, or null when its shape is unexpected (the refetch covers it). */
export async function changeOrder(client: Client, orderId: string, change: OrderMutation): Promise<OrderRow | null> {
  const { fn, args } = orderRpc(orderId, change);
  const { data, error } = await client.rpc(fn, args);
  if (error) throw toAppError(error);
  return orderRowSchema.safeParse(data).data ?? null;
}
