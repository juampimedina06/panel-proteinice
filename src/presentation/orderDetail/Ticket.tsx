import { createPortal } from 'react-dom';
import { pesos } from '../../core/money.ts';
import { formatDateTime } from '../../core/orders/dates.ts';
import type { Order } from '../../core/orders/order.ts';
import { MODE_LABEL, PAYMENT_LABEL } from '../orders/statusConfig.ts';
import { shippingLabel } from './AmountsSection.tsx';

/**
 * Only visible on paper: the print stylesheet hides everything else.
 * The ticket can reach the customer, so it never carries staff-only fields.
 */
export function Ticket({ order }: { order: Order }) {
  return createPortal(
    <div className="print-ticket">
      <p><strong>PROTENICE · Pedido #{order.number}</strong></p>
      <p>{formatDateTime(order.created_at)} · {MODE_LABEL[order.delivery_mode]}</p>
      <p>{order.customer_name} · {order.customer_phone}</p>
      {order.customer_address && <p>{order.customer_address}</p>}
      <hr />
      {order.order_items.map((item) => (
        <p key={item.id}>{item.quantity} x {item.name} ({item.detail}) — {pesos(item.line_total)}</p>
      ))}
      <hr />
      {order.delivery_mode === 'd' && <p>Envío: {shippingLabel(order)}</p>}
      {order.discount > 0 && <p>Descuento: {pesos(-order.discount)}</p>}
      <p><strong>Total: {pesos(order.total)}</strong> · {PAYMENT_LABEL[order.payment_status]}</p>
      {order.customer_note && <p>Nota: {order.customer_note}</p>}
    </div>,
    document.body,
  );
}
