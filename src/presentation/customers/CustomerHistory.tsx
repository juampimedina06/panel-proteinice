import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { summarize } from '../../core/customers/customers.ts';
import { pesos } from '../../core/money.ts';
import { formatDateTime } from '../../core/orders/dates.ts';
import type { OrderList } from '../../core/orders/order.ts';
import { BrokenOrders } from '../orders/BrokenOrders.tsx';
import { StatusBadge } from '../orders/StatusBadge.tsx';
import { Button } from '../shared/Button.tsx';
import { Empty } from '../shared/States.tsx';

const STEP = 20;

export function CustomerHistory({ customerId, list }: { customerId: string; list: OrderList }) {
  const [shown, setShown] = useState(STEP);
  const { search } = useLocation();
  const summary = summarize(list.orders);
  const stats = [
    ['Total comprado', pesos(summary.total)],
    ['Pedidos (sin cancelados)', String(summary.orders)],
    ['Último pedido', summary.lastOrderAt ? formatDateTime(summary.lastOrderAt) : '—'],
  ];
  return (
    <section aria-label="Historial de pedidos">
      <BrokenOrders orders={list.broken} />
      {list.broken.length > 0 && <p className="mb-2 text-amber">Los totales no incluyen esos pedidos.</p>}
      <dl className="panel cards mb-4 gap-3! [--card-min:12rem]">
        {stats.map(([label, value]) => (
          <div key={label} className="sunken p-3">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="font-display text-xl font-bold [overflow-wrap:normal]">{value}</dd>
          </div>
        ))}
      </dl>
      <h2 className="mb-2 text-lg font-bold">Pedidos</h2>
      {list.orders.length === 0 && <Empty>Todavía no tiene pedidos.</Empty>}
      <ul className="flex flex-col gap-3">
        {list.orders.slice(0, shown).map((order) => (
          <li key={order.id} data-status={order.status} className="panel panel-link relative flex flex-col gap-1 border-l-4 border-l-(--tone) p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link to={{ pathname: `/clientes/${customerId}/${order.id}`, search }} className="font-display text-xl font-bold after:absolute after:inset-0 after:rounded-2xl">
                #{order.number} · {pesos(order.total)}
              </Link>
              <StatusBadge status={order.status} />
            </div>
            <p className="text-sm text-muted">{formatDateTime(order.created_at)}</p>
            <p className="break-words">{order.order_items.map((item) => `${item.quantity} × ${item.name} (${item.detail})`).join(', ')}</p>
          </li>
        ))}
      </ul>
      {list.orders.length > shown && <Button className="mt-3" onClick={() => setShown(shown + STEP)}>Ver más</Button>}
    </section>
  );
}
