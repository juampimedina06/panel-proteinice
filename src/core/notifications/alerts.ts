import type { Order } from '../orders/order.ts';

export const REPEAT_MS = 30_000;

type AlertOrder = Pick<Order, 'id' | 'source' | 'status'>;

/** Web orders still waiting for someone. The seller's own manual orders never alert. */
export function pendingAlerts(orders: readonly AlertOrder[], acknowledged: ReadonlySet<string>): string[] {
  return orders
    .filter((order) => order.source === 'web' && order.status === 'new' && !acknowledged.has(order.id))
    .map((order) => order.id);
}

/** `seen` is null before the first successful load, which is therefore silent. */
export function detectArrivals(
  seen: ReadonlySet<string> | null,
  orders: readonly AlertOrder[],
): { arrivals: string[]; seen: Set<string> } {
  const arrivals = seen ? pendingAlerts(orders, seen) : [];
  const next = new Set(seen ?? []);
  for (const order of orders) next.add(order.id);
  return { arrivals, seen: next };
}

export function shouldRepeat(pending: number, soundOn: boolean, lastRingAt: number, now: number): boolean {
  return soundOn && pending > 0 && now - lastRingAt >= REPEAT_MS;
}
