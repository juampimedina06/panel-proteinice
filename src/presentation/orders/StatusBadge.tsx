import type { OrderStatus, PaymentStatus } from '../../core/orders/order.ts';
import { Clock, CircleCheck } from 'lucide-react';
import { PAYMENT_LABEL, STATUS_CONFIG } from './statusConfig.ts';

export function StatusBadge({ status }: { status: OrderStatus }) {
  const { label, icon: Icon } = STATUS_CONFIG[status];
  return (
    <span data-status={status} className="chip">
      <Icon aria-hidden className="size-4" />
      {label}
    </span>
  );
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  const paid = status === 'paid';
  const Icon = paid ? CircleCheck : Clock;
  return (
    <span data-tone={paid ? 'ok' : 'warn'} className={`chip ${paid ? '' : 'border-dashed! border-amber!'}`}>
      <Icon aria-hidden className="size-4" />
      {PAYMENT_LABEL[status]}
    </span>
  );
}
