import { pesos } from '../money.ts';
import type { OrderEvent } from './order.ts';

export interface EventLabels {
  status: Record<string, string>;
  payment: Record<string, string>;
  method: Record<string, string>;
}

/** One line of history in Spanish for each event type written by the database. */
export function describeEvent(event: Pick<OrderEvent, 'type' | 'data'>, labels: EventLabels): string {
  const data = event.data;
  const text = (key: string) => String(data[key] ?? '');
  const label = (map: Record<string, string>, key: string) => map[text(key)] ?? text(key);
  switch (event.type) {
    case 'created':
      return 'Pedido creado';
    case 'status':
      return `Estado: ${label(labels.status, 'from')} → ${label(labels.status, 'to')}`;
    case 'payment':
      return data.method
        ? `Pago: ${label(labels.payment, 'status')} (${label(labels.method, 'method')})`
        : `Pago: ${label(labels.payment, 'status')}`;
    case 'shipping':
      return typeof data.cost === 'number' ? `Envío: ${pesos(data.cost)}` : 'Envío: a coordinar';
    case 'discount':
      return `Descuento: ${pesos(Number(data.discount ?? 0))}`;
    case 'internal_note':
      return 'Se actualizó la nota interna';
    case 'club_delivery':
      return `Entrega ${text('sequence')} del Club actualizada`;
    default:
      return 'Cambio en el pedido';
  }
}
