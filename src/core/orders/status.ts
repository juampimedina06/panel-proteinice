import type { OrderStatus } from './order.ts';

/** Statuses an order can move forward into. */
export type AdvanceStatus = 'preparing' | 'ready' | 'delivered';

export interface Transitions {
  next: AdvanceStatus | null;
  back: OrderStatus | null;
  canCancel: boolean;
}

/** Mirrors set_order_status; the database stays the authority. */
export const TRANSITIONS: Record<OrderStatus, Transitions> = {
  new: { next: 'preparing', back: null, canCancel: true },
  preparing: { next: 'ready', back: 'new', canCancel: true },
  ready: { next: 'delivered', back: 'preparing', canCancel: true },
  delivered: { next: null, back: null, canCancel: false },
  cancelled: { next: null, back: null, canCancel: false },
};
