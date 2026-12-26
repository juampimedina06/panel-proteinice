import { ACTIVE_STATUSES, type Order, type OrderDetail, type OrderList, type OrderRow } from './order.ts';

/**
 * Applies a saved order row to whatever an `orders` query holds (the live board, a history page or
 * a detail). Items and events are kept: the row does not carry them.
 */
export function applyOrderRow(data: unknown, row: OrderRow): unknown {
  if (!data || typeof data !== 'object') return data;
  if (!('orders' in data)) {
    const detail = data as OrderDetail;
    return detail.id === row.id ? { ...detail, ...row } : data;
  }
  const list = data as OrderList & { total?: number };
  if (!list.orders.some((order) => order.id === row.id)) return data;
  let orders: Order[] = list.orders.map((order) => (order.id === row.id ? { ...order, ...row } : order));
  // The live board (no total) only holds active orders.
  if (list.total === undefined && !ACTIVE_STATUSES.some((status) => status === row.status)) {
    orders = orders.filter((order) => order.id !== row.id);
  }
  return { ...list, orders };
}
