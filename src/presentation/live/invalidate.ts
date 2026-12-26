import type { QueryClient } from '@tanstack/react-query';

/**
 * Only `orders` is in Realtime. Creating, cancelling or changing an order also moves stock,
 * production, Club deliveries and customers, so their queries refresh along with it.
 */
export const ORDER_DATA_KEYS = ['orders', 'stock', 'production', 'club', 'customers', 'reports'] as const;

export function invalidateOrderData(queryClient: QueryClient): void {
  for (const key of ORDER_DATA_KEYS) void queryClient.invalidateQueries({ queryKey: [key] });
}
