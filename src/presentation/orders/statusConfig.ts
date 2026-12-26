import type { DeliveryMode, OrderStatus, PaymentMethod, PaymentStatus } from '../../core/orders/order.ts';
import type { AdvanceStatus } from '../../core/orders/status.ts';

interface StatusConfig {
  label: string;
  /** Column and tab title. */
  plural: string;
  badge: string;
  accent: string;
}

export const STATUS_CONFIG: Record<OrderStatus, StatusConfig> = {
  new: { label: 'Nuevo', plural: 'Nuevos', badge: 'bg-amber text-navy', accent: 'border-l-amber' },
  preparing: { label: 'Preparando', plural: 'Preparando', badge: 'bg-ice text-navy', accent: 'border-l-ice' },
  ready: { label: 'Listo', plural: 'Listos', badge: 'bg-ok text-navy', accent: 'border-l-ok' },
  delivered: { label: 'Entregado', plural: 'Entregados', badge: 'bg-raised text-muted', accent: 'border-l-line' },
  cancelled: { label: 'Cancelado', plural: 'Cancelados', badge: 'bg-danger text-navy', accent: 'border-l-danger' },
};

/** Button that moves an order forward INTO each status. */
export const ADVANCE_ACTION: Record<AdvanceStatus, string> = {
  preparing: 'Preparar',
  ready: 'Marcar listo',
  delivered: 'Marcar entregado',
};

export const MODE_LABEL: Record<DeliveryMode, string> = { r: 'Retiro', d: 'Delivery' };

export const PAYMENT_LABEL: Record<PaymentStatus, string> = { pending: 'Falta pagar', paid: 'Pagado' };

export const METHOD_LABEL: Record<PaymentMethod, string> = { cash: 'Efectivo', transfer: 'Transferencia', other: 'Otro' };
