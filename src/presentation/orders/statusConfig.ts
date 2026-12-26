import { Ban, CheckCheck, type LucideIcon } from 'lucide-react';
import { BagIcon, BellIcon, ScoopIcon, type Icon } from '../shared/PixelIcons.tsx';
import type { DeliveryMode, Order, OrderStatus, PaymentMethod, PaymentStatus } from '../../core/orders/order.ts';
import type { AdvanceStatus } from '../../core/orders/status.ts';

interface StatusConfig {
  label: string;
  /** Column and tab title. */
  plural: string;
  icon: Icon | LucideIcon;
}

/** Minutes a new order can wait before its age is shown as urgent. */
const WAIT_LIMIT_MIN = 10;

export const isWaitingTooLong = (order: Pick<Order, 'status' | 'created_at'>, now: number) =>
  order.status === 'new' && now - Date.parse(order.created_at) >= WAIT_LIMIT_MIN * 60_000;

export const STATUS_CONFIG: Record<OrderStatus, StatusConfig> = {
  new: { label: 'Nuevo', plural: 'Nuevos', icon: BellIcon },
  preparing: { label: 'Preparando', plural: 'Preparando', icon: ScoopIcon },
  ready: { label: 'Listo', plural: 'Listos', icon: BagIcon },
  delivered: { label: 'Entregado', plural: 'Entregados', icon: CheckCheck },
  cancelled: { label: 'Cancelado', plural: 'Cancelados', icon: Ban },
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
