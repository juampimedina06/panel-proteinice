import { z } from 'zod';
import { shiftDay } from '../orders/dates.ts';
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

export const CLUB_VIEWS = [
  { id: 'semana', label: 'Esta semana', empty: 'No hay entregas en los próximos 7 días.' },
  { id: 'atrasadas', label: 'Atrasadas', empty: 'No hay entregas atrasadas.' },
  { id: 'proximas', label: 'Próximas', empty: 'No hay entregas más adelante.' },
  { id: 'entregadas', label: 'Entregadas', empty: 'Todavía no hay entregas hechas.' },
] as const;

export type ClubView = (typeof CLUB_VIEWS)[number]['id'];

export const parseClubView = (value: string | null): ClubView => CLUB_VIEWS.find((view) => view.id === value)?.id ?? 'semana';

/** "This week" is today and the six days after it. */
export const weekEnd = (today: string) => shiftDay(today, 6);

/** Pending deliveries by urgency. */
export function splitPending<T extends Pick<ClubDelivery, 'status' | 'scheduled_date'>>(deliveries: readonly T[], today: string) {
  const end = weekEnd(today);
  const pending = deliveries.filter((delivery) => delivery.status === 'pending');
  return {
    atrasadas: pending.filter((delivery) => isOverdue(delivery, today)),
    semana: pending.filter((delivery) => delivery.scheduled_date >= today && delivery.scheduled_date <= end),
    proximas: pending.filter((delivery) => delivery.scheduled_date > end),
  };
}

export function potsLabel(delivery: Pick<ClubDelivery, 'chocolate_pots' | 'cookies_pots'>): string {
  return [
    delivery.chocolate_pots > 0 && `${delivery.chocolate_pots} Capuchino`,
    delivery.cookies_pots > 0 && `${delivery.cookies_pots} Cookies & Cream`,
  ].filter(Boolean).join(' y ');
}
