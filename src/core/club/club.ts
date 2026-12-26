import { z } from 'zod';
import { DELIVERY_MODES, ORDER_STATUSES } from '../orders/order.ts';

export const DELIVERY_STATUSES = ['pending', 'delivered', 'cancelled'] as const;

export const clubDeliverySchema = z.object({
  id: z.string(),
  sequence: z.number(),
  scheduled_date: z.string(),
  chocolate_pots: z.number(),
  cookies_pots: z.number(),
  status: z.enum(DELIVERY_STATUSES),
  note: z.string().nullable(),
  club_subscriptions: z.object({
    order_id: z.string(),
    size_id: z.string(),
    orders: z.object({
      number: z.number(),
      status: z.enum(ORDER_STATUSES),
      delivery_mode: z.enum(DELIVERY_MODES),
      customer_id: z.string(),
      customer_name: z.string(),
      customer_phone: z.string(),
    }),
  }),
});

export type ClubDelivery = z.infer<typeof clubDeliverySchema>;

export const isOverdue = (delivery: Pick<ClubDelivery, 'status' | 'scheduled_date'>, today: string) =>
  delivery.status === 'pending' && delivery.scheduled_date < today;

export function potsLabel(delivery: Pick<ClubDelivery, 'chocolate_pots' | 'cookies_pots'>): string {
  return [
    delivery.chocolate_pots > 0 && `${delivery.chocolate_pots} Chocolate`,
    delivery.cookies_pots > 0 && `${delivery.cookies_pots} Cookies & Cream`,
  ].filter(Boolean).join(' y ');
}
