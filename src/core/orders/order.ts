import { z } from 'zod';
import { errorSummary } from '../errors/appError.ts';

export const ORDER_STATUSES = ['new', 'preparing', 'ready', 'delivered', 'cancelled'] as const;
export const ACTIVE_STATUSES = ['new', 'preparing', 'ready'] as const;
export const DELIVERY_MODES = ['r', 'd'] as const;
export const PAYMENT_STATUSES = ['pending', 'paid'] as const;
export const PAYMENT_METHODS = ['cash', 'transfer', 'other'] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type ActiveStatus = (typeof ACTIVE_STATUSES)[number];
export type DeliveryMode = (typeof DELIVERY_MODES)[number];
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const orderItemSchema = z.object({
  id: z.number(),
  cart_key: z.string(),
  name: z.string(),
  detail: z.string(),
  quantity: z.number(),
  unit_price: z.number(),
  line_total: z.number(),
});

export const orderSchema = z.object({
  id: z.string(),
  number: z.number(),
  source: z.enum(['web', 'manual']),
  status: z.enum(ORDER_STATUSES),
  delivery_mode: z.enum(DELIVERY_MODES),
  customer_name: z.string(),
  customer_phone: z.string(),
  customer_address: z.string().nullable(),
  customer_note: z.string().nullable(),
  internal_note: z.string().nullable(),
  subtotal: z.number(),
  shipping_cost: z.number().nullable(),
  discount: z.number(),
  total: z.number(),
  payment_status: z.enum(PAYMENT_STATUSES),
  payment_method: z.enum(PAYMENT_METHODS).nullable(),
  created_at: z.string(),
  order_items: z.array(orderItemSchema),
});

/** An order without its items, as the change functions return it. */
export const orderRowSchema = orderSchema.omit({ order_items: true });

export const orderEventSchema = z.object({
  id: z.number(),
  type: z.string(),
  actor: z.string().nullable(),
  data: z.record(z.string(), z.unknown()),
  created_at: z.string(),
});

export const orderDetailSchema = orderSchema.extend({ order_events: z.array(orderEventSchema) });

export type OrderItem = z.infer<typeof orderItemSchema>;
export type Order = z.infer<typeof orderSchema>;
export type OrderRow = z.infer<typeof orderRowSchema>;
export type OrderEvent = z.infer<typeof orderEventSchema>;
export type OrderDetail = z.infer<typeof orderDetailSchema>;

/** An order row that does not match the expected shape, reduced to what can still be shown. */
export interface BrokenOrder {
  id: string;
  number: number | null;
  source: Order['source'];
  status: OrderStatus;
  customer_name: string;
}

export interface OrderList {
  orders: Order[];
  broken: BrokenOrder[];
}

const reported = new Set<number | null>();

function reportBroken(number: number | null, error: unknown): void {
  if (reported.has(number)) return;
  reported.add(number);
  console.error('[pedidos] malformed order', { number, ...errorSummary(error) });
}

/** Every live row, including the ones that could not be parsed: somebody is waiting for those too. */
export function liveOrders(list: OrderList): (Order | BrokenOrder)[] {
  return [...list.orders, ...list.broken];
}

/** Stable across refetches, so a row without id or number does not ring again on every poll. */
function fallbackId(row: unknown, number: number | null): string {
  if (number !== null) return `broken-${number}`;
  let hash = 0;
  for (const char of JSON.stringify(row) ?? '') hash = (Math.imul(hash, 31) + char.charCodeAt(0)) | 0;
  return `broken-row-${(hash >>> 0).toString(36)}`;
}

/** Row by row, so one malformed order cannot hide the others. */
export function parseOrderRows(rows: unknown): OrderList {
  const list: OrderList = { orders: [], broken: [] };
  for (const row of z.array(z.unknown()).parse(rows)) {
    const parsed = orderSchema.safeParse(row);
    if (parsed.success) {
      list.orders.push(parsed.data);
      continue;
    }
    const raw = (row ?? {}) as Record<string, unknown>;
    const number = typeof raw.number === 'number' ? raw.number : null;
    const source = orderSchema.shape.source.safeParse(raw.source);
    const status = orderSchema.shape.status.safeParse(raw.status);
    let id = typeof raw.id === 'string' ? raw.id : fallbackId(row, number);
    // Identical unidentifiable rows still need their own id.
    while (list.broken.some((order) => order.id === id)) id += '+';
    list.broken.push({
      id,
      number,
      // Unknown values default to what still rings the alert.
      source: source.data ?? 'web',
      status: status.data ?? 'new',
      customer_name: typeof raw.customer_name === 'string' ? raw.customer_name : 'datos incompletos',
    });
    reportBroken(number, parsed.error);
  }
  return list;
}
