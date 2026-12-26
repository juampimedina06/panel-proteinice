import type { OrderStatus } from '../../core/orders/order.ts';
import { STATUS_CONFIG } from './statusConfig.ts';

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`rounded-full px-2 py-0.5 text-sm font-bold ${STATUS_CONFIG[status].badge}`}>{STATUS_CONFIG[status].label}</span>;
}
