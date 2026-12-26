import { AlarmClock, Clock, StickyNote } from 'lucide-react';
import { DoorIcon, ScooterIcon } from '../shared/PixelIcons.tsx';
import { Link, useLocation } from 'react-router';
import { pesos } from '../../core/money.ts';
import { elapsed } from '../../core/orders/dates.ts';
import type { Order } from '../../core/orders/order.ts';
import { lineImages } from '../shared/productArt.ts';
import { LineThumb } from '../shared/PotImage.tsx';
import { NextStatusButton } from './NextStatusButton.tsx';
import { isWaitingTooLong, MODE_LABEL } from './statusConfig.ts';
import { PaymentBadge, StatusBadge } from './StatusBadge.tsx';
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
  const ModeIcon = order.delivery_mode === 'd' ? ScooterIcon : DoorIcon;
  const late = isWaitingTooLong(order, now);
  const TimeIcon = late ? AlarmClock : Clock;
  // Only an order that has just come in slides in.
  const fresh = order.status === 'new' && now - Date.parse(order.created_at) < 60_000;

  return (
    <article data-status={order.status}
      className={`panel panel-link relative flex flex-col gap-3 border-t-4 border-t-(--tone) p-3 ${fresh ? 'enter' : ''}`}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="min-w-0 flex-1">
          {/* The stretched link makes the whole card open the detail. */}
          <Link to={{ pathname: `${basePath}/${order.id}`, search: location.search }} className="break-words after:absolute after:inset-0 after:rounded-2xl">
            <span className="font-display block text-4xl leading-none font-bold">#{order.number}</span>
            <span className="sr-only"> · </span>
            <span className="mt-2 block text-lg leading-snug font-bold">{order.customer_name}</span>
          </Link>
        </h3>
        <span data-tone={late ? 'danger' : 'quiet'} className={`chip -ml-32 mt-1 shrink-0 ${late ? 'bg-danger! text-navy!' : ''}`}>
          <TimeIcon aria-hidden className="size-4" />
          {elapsed(order.created_at, now)}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold">
        <span className="flex items-center gap-1.5">
          <ModeIcon className="size-6 text-ice" />
          {MODE_LABEL[order.delivery_mode]}
        </span>
        {order.source === 'manual' && (
          <span className="flex items-center gap-1.5 text-muted">
            manual
          </span>
        )}
        {showStatus && <StatusBadge status={order.status} />}
      </div>
      <ul className="sunken flex flex-col gap-2 p-2">
        {order.order_items.map((item) => (
          <li key={item.id} className="flex items-center gap-2.5">
            <LineThumb images={lineImages(item.cart_key)} size={40} />
            <span className="font-display min-w-8 text-xl font-bold">{item.quantity} ×</span>
            <span className="min-w-0 leading-snug break-words">
              <span className="font-bold">{item.name}</span> <span className="block text-sm text-muted">{item.detail}</span>
            </span>
          </li>
        ))}
      </ul>
      {order.customer_note && (
        <p data-tone="info" className="notice gap-2 px-3 py-2 text-sm break-words">
          <StickyNote aria-hidden className="mt-0.5 size-4 shrink-0 text-ice" />
          <span className="min-w-0">Nota: {order.customer_note}</span>
        </p>
      )}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
        <span className="font-display text-2xl font-bold">{pesos(order.total)}</span>
        <PaymentBadge status={order.payment_status} />
      </div>
      <NextStatusButton order={order} mutation={mutation} className="btn-lg relative z-10" />
    </article>
  );
}
