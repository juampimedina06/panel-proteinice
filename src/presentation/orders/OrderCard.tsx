import { Bike, Store } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { pesos } from '../../core/money.ts';
import { elapsed } from '../../core/orders/dates.ts';
import type { Order } from '../../core/orders/order.ts';
import { TRANSITIONS } from '../../core/orders/status.ts';
import { Button } from '../shared/Button.tsx';
import { MODE_LABEL, PAYMENT_LABEL, STATUS_CONFIG } from './statusConfig.ts';
import { StatusBadge } from './StatusBadge.tsx';
import { useOrderMutation } from './useOrderMutation.ts';

interface Props {
  order: Order;
  now: number;
  /** Route the detail opens under, keeping the current filters. */
  basePath: '/pedidos' | '/historial';
  showStatus?: boolean;
}

export function OrderCard({ order, now, basePath, showStatus = false }: Props) {
  const location = useLocation();
  const mutation = useOrderMutation(order.id);
  const next = TRANSITIONS[order.status].next;
  const ModeIcon = order.delivery_mode === 'd' ? Bike : Store;

  return (
    <article className={`relative flex flex-col gap-2 rounded-xl border border-l-4 border-line bg-panel p-3 hover:border-ice ${STATUS_CONFIG[order.status].accent}`}>
      <div className="flex items-center justify-between gap-2 text-sm text-muted">
        <span>{elapsed(order.created_at, now)}{order.source === 'manual' && ' · manual'}</span>
        <span className="flex items-center gap-1">
          <ModeIcon aria-hidden className="size-4" />
          {MODE_LABEL[order.delivery_mode]}
        </span>
      </div>
      <h3 className="text-lg font-bold">
        {/* The stretched link makes the whole card open the detail. */}
        <Link to={{ pathname: `${basePath}/${order.id}`, search: location.search }} className="break-words after:absolute after:inset-0 after:rounded-xl">
          #{order.number} · {order.customer_name}
        </Link>
      </h3>
      <ul className="text-base">
        {order.order_items.map((item) => (
          <li key={item.id} className="break-words">
            <strong>{item.quantity} ×</strong> {item.name} <span className="text-muted">({item.detail})</span>
          </li>
        ))}
      </ul>
      {order.customer_note && <p className="rounded-lg bg-raised px-2 py-1 text-sm break-words">Nota: {order.customer_note}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xl font-bold">{pesos(order.total)}</span>
        <span className={`text-sm font-bold ${order.payment_status === 'paid' ? 'text-ok' : 'text-amber'}`}>
          {PAYMENT_LABEL[order.payment_status]}
        </span>
        {showStatus && <StatusBadge status={order.status} />}
      </div>
      {next && (
        <Button variant="primary" className="relative z-10" pending={mutation.isPending}
          aria-label={`${STATUS_CONFIG[next].action}: pedido ${order.number}`}
          onClick={() => mutation.mutate({ type: 'status', status: next })}>
          {STATUS_CONFIG[next].action}
        </Button>
      )}
    </article>
  );
}
