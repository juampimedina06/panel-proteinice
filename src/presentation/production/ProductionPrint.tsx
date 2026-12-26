import { potsLabel } from '../../core/club/club.ts';
import { formatDay } from '../../core/orders/dates.ts';
import type { Production } from '../../core/production/production.actions.ts';
import { looseOrders } from '../../core/production/production.ts';
import { potKey } from '../../core/stock/stock.ts';
import { PrintSheet } from '../shared/PrintSheet.tsx';

interface Props {
  data: Production;
  names: ReadonlyMap<string, string>;
  today: string;
  until: string;
}

export function ProductionPrint({ data, names, today, until }: Props) {
  return (
    <PrintSheet>
      <h1><strong>PROTENICE · Producción al {formatDay(today)}</strong></h1>
      <p>Club hasta el {formatDay(until)}</p>
      <hr />
      {data.totals.map((total) => (
        <p key={potKey(total.flavor_id, total.size_id)}>
          <strong>{total.pots}</strong> × {names.get(potKey(total.flavor_id, total.size_id))}
        </p>
      ))}
      <hr />
      {looseOrders(data.orders, new Set(data.clubComboIds)).map((order) => (
        <p key={order.id}>
          #{order.number} {order.customer_name}: {order.order_items.map((item) => `${item.quantity} × ${item.name} (${item.detail})`).join(', ')}
        </p>
      ))}
      {data.deliveries.map((delivery) => (
        <p key={delivery.id}>
          Club {formatDay(delivery.scheduled_date)} · #{delivery.club_subscriptions.orders.number}{' '}
          {delivery.club_subscriptions.orders.customer_name}: {potsLabel(delivery)}
        </p>
      ))}
    </PrintSheet>
  );
}
