import { today as todayOf } from '../../core/orders/dates.ts';
import { DeliveryCard } from '../club/DeliveryCard.tsx';
import { useOrderDeliveries } from '../club/useClub.ts';
import { useCatalog } from '../manualOrder/useCatalog.ts';
import { loadError } from '../shared/loadError.ts';
import { DeliveryBones } from '../shared/screenSkeletons.tsx';
import { SkeletonRegion } from '../shared/Skeleton.tsx';
import { ErrorState } from '../shared/States.tsx';
import { useNow } from '../shared/useNow.ts';

/** Club deliveries of this order; nothing for orders without the Club. */
export function ClubSection({ orderId, expected }: { orderId: string; expected: boolean }) {
  const deliveries = useOrderDeliveries(orderId);
  const catalog = useCatalog();
  const today = todayOf(useNow());
  const error = loadError(deliveries);
  if (error !== null && !deliveries.data) {
    return <ErrorState error={error} onRetry={() => void deliveries.refetch()} />;
  }
  if (!deliveries.data && expected) {
    return <SkeletonRegion label="Cargando entregas del Club…"><DeliveryBones /></SkeletonRegion>;
  }
  if (!deliveries.data?.length) return null;
  return (
    <section aria-label="Entregas del Club" className="flex flex-col gap-3">
      <h3 className="text-lg font-bold">Entregas del Club</h3>
      <ul className="flex flex-col gap-3">
        {deliveries.data.map((delivery) => {
          const sizeId = delivery.club_subscriptions.size_id;
          return (
            <DeliveryCard key={delivery.id} delivery={delivery} today={today}
              sizeLabel={catalog.data?.sizes.find((size) => size.id === sizeId)?.label ?? sizeId} />
          );
        })}
      </ul>
    </section>
  );
}
