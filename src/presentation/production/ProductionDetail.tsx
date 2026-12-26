import { Link, useLocation } from 'react-router';
import { isOverdue, potsLabel } from '../../core/club/club.ts';
import { formatDay } from '../../core/orders/dates.ts';
import type { Production } from '../../core/production/production.actions.ts';
import { looseOrders } from '../../core/production/production.ts';
import { MODE_LABEL } from '../orders/statusConfig.ts';
import { StatusBadge } from '../orders/StatusBadge.tsx';
import { Section } from '../shared/Section.tsx';
import { Empty } from '../shared/States.tsx';

export function ProductionDetail({ data, today }: { data: Production; today: string }) {
  const { search } = useLocation();
  const open = (orderId: string) => ({ pathname: `/produccion/${orderId}`, search });
  const orders = looseOrders(data.orders, new Set(data.clubComboIds));
  return (
    <>
      <Section title={`Pedidos (${orders.length})`}>
        {orders.length === 0 && <Empty>No hay pedidos para preparar.</Empty>}
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {orders.map((order) => (
            <li key={order.id} className="panel">
              <Link to={open(order.id)} className="inline-block min-h-11 py-2.5 font-bold break-words text-ice underline">
                #{order.number} · {order.customer_name}
              </Link>
              <p className="mb-2 flex items-center gap-2 text-sm text-muted"><StatusBadge status={order.status} /> {MODE_LABEL[order.delivery_mode]}</p>
              <ul>
                {order.order_items.map((item) => <li key={item.id}>{item.quantity} × {item.name} ({item.detail})</li>)}
              </ul>
            </li>
          ))}
        </ul>
      </Section>
      <Section title={`Entregas del Club (${data.deliveries.length})`}>
        {data.deliveries.length === 0 && <Empty>No hay entregas en este período.</Empty>}
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {data.deliveries.map((delivery) => {
            const { order_id: orderId, orders: order } = delivery.club_subscriptions;
            return (
              <li key={delivery.id} className="panel">
                <Link to={open(orderId)} className="inline-block min-h-11 py-2.5 font-bold break-words text-ice underline">
                  #{order.number} · {order.customer_name}
                </Link>
                <p>
                  {formatDay(delivery.scheduled_date)} · {potsLabel(delivery)}
                  {isOverdue(delivery, today) && <strong className="text-amber"> · Atrasada</strong>}
                </p>
              </li>
            );
          })}
        </ul>
      </Section>
    </>
  );
}
