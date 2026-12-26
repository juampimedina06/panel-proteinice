import { z } from 'zod';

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
export type OrderEvent = z.infer<typeof orderEventSchema>;
export type OrderDetail = z.infer<typeof orderDetailSchema>;
