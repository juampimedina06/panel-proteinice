import { pesos } from '../money.ts';
import type { Order, OrderStatus } from './order.ts';

export type MessageOrder = Pick<
  Order, 'number' | 'status' | 'delivery_mode' | 'customer_name' | 'customer_phone' | 'shipping_cost' | 'total'
>;

const BODY: Record<OrderStatus, (order: MessageOrder) => string> = {
  new: () => 'recibimos tu pedido y en un ratito lo empezamos a preparar.',
  preparing: () => 'ya estamos preparando tu pedido.',
  ready: (order) =>
    order.delivery_mode === 'd' ? 'tu pedido ya está listo y sale para tu casa.' : 'tu pedido ya está listo para retirar.',
  delivered: () => '¡gracias por tu compra! Que lo disfrutes.',
  cancelled: () => 'te escribimos porque tu pedido quedó cancelado.',
};

export function whatsappMessage(order: MessageOrder): string {
  const first = order.customer_name.trim().split(/\s+/)[0];
  const shipping = order.delivery_mode === 'd' && order.shipping_cost === null ? ' (sin el envío, que coordinamos)' : '';
  const total =
    order.status === 'delivered' || order.status === 'cancelled' ? '' : ` Total: ${pesos(order.total)}${shipping}.`;
  return `Hola ${first}! Soy de PROTENICE, por el pedido #${order.number}: ${BODY[order.status](order)}${total}`;
}

/**
 * Normalized national numbers have 10 digits. Anything else gets a link without a recipient,
 * so WhatsApp asks which contact to use instead of messaging a wrong number.
 */
export function contactLink(phone: string, message: string): { url: string; direct: boolean } {
  const direct = /^\d{10}$/.test(phone);
  const to = direct ? `549${phone}` : '';
  return { url: `https://wa.me/${to}?text=${encodeURIComponent(message)}`, direct };
}

export function whatsappLink(order: MessageOrder): { url: string; direct: boolean } {
  return contactLink(order.customer_phone, whatsappMessage(order));
}

export const greeting = (name: string) => `Hola ${name.trim().split(/\s+/)[0]}! Soy de PROTENICE.`;

export function mapsLink(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${address}, Córdoba, Argentina`)}`;
}
