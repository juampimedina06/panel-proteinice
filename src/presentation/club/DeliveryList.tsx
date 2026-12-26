import { Link, useLocation } from 'react-router';
import type { ClubDelivery } from '../../core/club/club.ts';
import { useCatalog } from '../manualOrder/useCatalog.ts';
import { Empty } from '../shared/States.tsx';
import { DeliveryCard } from './DeliveryCard.tsx';

interface Props {
  deliveries: ClubDelivery[];
  today: string;
  empty: string;
}

export function DeliveryList({ deliveries, today, empty }: Props) {
  const catalog = useCatalog();
  const { search } = useLocation();
  if (deliveries.length === 0) return <Empty>{empty}</Empty>;
  return (
    <ul className="cards">
      {deliveries.map((delivery) => {
        const { order_id: orderId, size_id: sizeId, orders: order } = delivery.club_subscriptions;
        return (
          <DeliveryCard key={delivery.id} delivery={delivery} today={today}
            sizeLabel={catalog.data?.sizes.find((size) => size.id === sizeId)?.label ?? sizeId}>
            <div className="flex flex-wrap items-center justify-between gap-x-3">
              <h3 className="text-lg font-bold break-words">
                <Link to={`/clientes/${order.customer_id}`} className="inline-flex min-h-11 min-w-11 items-center text-ice underline">{order.customer_name}</Link>
              </h3>
              <Link to={{ pathname: `/club/${orderId}`, search }} className="inline-flex min-h-11 items-center text-ice underline">
                Pedido #{order.number}
              </Link>
            </div>
          </DeliveryCard>
        );
      })}
    </ul>
  );
}
