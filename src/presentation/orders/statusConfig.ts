import type { DeliveryMode, OrderStatus, PaymentMethod, PaymentStatus } from '../../core/orders/order.ts';

interface StatusConfig {
  label: string;
  /** Column and tab title. */
  plural: string;
  /** Button that moves an order INTO this status. */
  action: string;
  badge: string;
  accent: string;
}

export const STATUS_CONFIG: Record<OrderStatus, StatusConfig> = {
  new: { label: 'Nuevo', plural: 'Nuevos', action: 'Volver a nuevo', badge: 'bg-amber text-navy', accent: 'border-l-amber' },
  preparing: { label: 'Preparando', plural: 'Preparando', action: 'Preparar', badge: 'bg-ice text-navy', accent: 'border-l-ice' },
  ready: { label: 'Listo', plural: 'Listos', action: 'Marcar listo', badge: 'bg-ok text-navy', accent: 'border-l-ok' },
  delivered: { label: 'Entregado', plural: 'Entregados', action: 'Marcar entregado', badge: 'bg-raised text-muted', accent: 'border-l-line' },
  cancelled: { label: 'Cancelado', plural: 'Cancelados', action: 'Cancelar pedido', badge: 'bg-danger text-navy', accent: 'border-l-danger' },
};

export const MODE_LABEL: Record<DeliveryMode, string> = { r: 'Retiro', d: 'Delivery' };

export const PAYMENT_LABEL: Record<PaymentStatus, string> = { pending: 'Falta pagar', paid: 'Pagado' };

export const METHOD_LABEL: Record<PaymentMethod, string> = { cash: 'Efectivo', transfer: 'Transferencia', other: 'Otro' };
