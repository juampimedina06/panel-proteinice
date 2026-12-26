import { z } from 'zod';
import type { ClubDelivery } from '../club/club.ts';
import { shiftDay } from '../orders/dates.ts';
import { DELIVERY_MODES, ORDER_STATUSES } from '../orders/order.ts';
import { potKey } from '../stock/stock.ts';

/** How far ahead Club deliveries count. `days` is added to today. */
export const HORIZONS = [
  { days: 0, label: 'Hasta hoy' },
  { days: 6, label: 'Próximos 7 días' },
  { days: 13, label: 'Próximos 14 días' },
  { days: 27, label: 'Próximas 4 semanas' },
] as const;

export const DEFAULT_HORIZON = 6;

export function parseHorizon(value: string | null): number {
  return HORIZONS.find((option) => String(option.days) === value)?.days ?? DEFAULT_HORIZON;
}

export const clubUntil = (today: string, horizon: number) => shiftDay(today, horizon);

export const totalSchema = z.object({ flavor_id: z.string(), size_id: z.string(), pots: z.number() });

export const productionOrderSchema = z.object({
  id: z.string(),
  number: z.number(),
  status: z.enum(ORDER_STATUSES),
  delivery_mode: z.enum(DELIVERY_MODES),
  customer_name: z.string(),
  order_items: z.array(z.object({
    id: z.number(),
    kind: z.enum(['h', 'c']),
    product_id: z.string(),
    name: z.string(),
    detail: z.string(),
    quantity: z.number(),
    order_item_pots: z.array(totalSchema),
  })),
});

export type PotTotal = z.infer<typeof totalSchema>;
export type ProductionOrder = z.infer<typeof productionOrderSchema>;

/** Orders with only Club lines are counted through their deliveries, not here. */
export function looseOrders(orders: readonly ProductionOrder[], clubComboIds: ReadonlySet<string>): ProductionOrder[] {
  return orders
    .map((order) => ({
      ...order,
      order_items: order.order_items.filter((item) => !(item.kind === 'c' && clubComboIds.has(item.product_id))),
    }))
    .filter((order) => order.order_items.length > 0);
}

/** Pots per `flavor|size` behind the listed orders and deliveries; mirrors production_pending. */
export function sumPots(
  orders: readonly ProductionOrder[], deliveries: readonly ClubDelivery[], clubComboIds: ReadonlySet<string>,
): Map<string, number> {
  const totals = new Map<string, number>();
  const add = (key: string, pots: number) => {
    if (pots > 0) totals.set(key, (totals.get(key) ?? 0) + pots);
  };
  for (const order of looseOrders(orders, clubComboIds)) {
    for (const item of order.order_items) {
      for (const pot of item.order_item_pots) add(potKey(pot.flavor_id, pot.size_id), pot.pots);
    }
  }
  for (const delivery of deliveries) {
    add(potKey('choco', delivery.club_subscriptions.size_id), delivery.chocolate_pots);
    add(potKey('cookies', delivery.club_subscriptions.size_id), delivery.cookies_pots);
  }
  return totals;
}
