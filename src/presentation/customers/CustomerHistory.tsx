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
      <dl className="panel mb-3 grid gap-2 sm:grid-cols-3">
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="text-xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      <h2 className="mb-2 text-lg font-bold">Pedidos</h2>
      {list.orders.length === 0 && <Empty>Todavía no tiene pedidos.</Empty>}
      <ul className="flex flex-col gap-2">
        {list.orders.slice(0, shown).map((order) => (
          <li key={order.id} className="relative flex flex-col gap-1 rounded-xl border border-line bg-panel p-3 hover:border-ice">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link to={{ pathname: `/clientes/${customerId}/${order.id}`, search }} className="font-bold after:absolute after:inset-0">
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
