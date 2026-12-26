import { Outlet, useSearchParams } from 'react-router';
import { ACTIVE_STATUSES, type ActiveStatus } from '../../core/orders/order.ts';
import { useLiveOrders } from '../live/LiveOrdersProvider.tsx';
import { PageHeader } from '../shared/PageHeader.tsx';
import { loadError } from '../shared/loadError.ts';
import { BoardBones } from '../shared/screenSkeletons.tsx';
import { SkeletonRegion } from '../shared/Skeleton.tsx';
import { Empty, ErrorState } from '../shared/States.tsx';
import { useNow } from '../shared/useNow.ts';
import { BrokenOrders } from './BrokenOrders.tsx';
import { OrderCard } from './OrderCard.tsx';
import { STATUS_CONFIG } from './statusConfig.ts';

/** Board by status on desktop, one tab at a time on phones. */
export function OrdersPage() {
  const { active } = useLiveOrders();
  const [params, setParams] = useSearchParams();
  const tab: ActiveStatus = ACTIVE_STATUSES.find((status) => status === params.get('tab')) ?? 'new';
  const now = useNow();
  const error = loadError(active);

  return (
    <>
      <PageHeader title="Pedidos" help="El botón amarillo pasa cada pedido al paso siguiente." />
      {error !== null && <div className="mb-3"><ErrorState error={error} onRetry={() => void active.refetch()} /></div>}
      {active.isPending ? (
        error === null && <SkeletonRegion label="Cargando pedidos…"><BoardBones /></SkeletonRegion>
      ) : active.data && (
        <>
          <BrokenOrders orders={active.data.broken} />
          <div role="group" aria-label="Estado" className="segmented mb-4 flex-nowrap! lg:hidden">
            {ACTIVE_STATUSES.map((status) => {
              const { plural, icon: Icon } = STATUS_CONFIG[status];
              return (
                <button key={status} type="button" aria-pressed={tab === status} data-status={status}
                  onClick={() => setParams({ tab: status }, { replace: true })}
                  className="segment min-h-16 min-w-0 flex-col gap-0.5! px-1!">
                  <span className="flex items-center gap-1.5">
                    <Icon aria-hidden className="size-5 text-(--tone)" />
                    <span className="font-display min-w-6 rounded-md bg-(--tone) px-1.5 text-base text-navy">
                      <span className="sr-only">{plural} (</span>
                      {active.data.orders.filter((order) => order.status === status).length}
                      <span className="sr-only">)</span>
                    </span>
                  </span>
                  <span aria-hidden>{plural}</span>
                </button>
              );
            })}
          </div>
          <div className="lg:grid lg:min-h-[calc(100dvh-11rem)] lg:grid-cols-3 lg:gap-4">
            {ACTIVE_STATUSES.map((status) => {
              const orders = active.data.orders.filter((order) => order.status === status);
              const { plural, icon: Icon } = STATUS_CONFIG[status];
              return (
                <section key={status} aria-label={plural} data-status={status}
                  className={`${tab === status ? 'cards' : 'hidden'} min-w-0 lg:flex lg:flex-col lg:gap-4 lg:rounded-3xl lg:bg-sunken/70 lg:p-3`}>
                  <h2 className="hidden items-center gap-2 border-b-2 border-(--tone) px-1 pb-2 text-lg font-bold lg:flex">
                    <Icon aria-hidden className="size-5 text-(--tone)" />
                    {plural}
                    <span className="font-display ml-auto min-w-8 rounded-lg bg-(--tone) px-2 text-center text-navy">{orders.length}</span>
                  </h2>
                  {orders.length === 0 && <Empty>No hay pedidos acá.</Empty>}
                  {orders.map((order) => <OrderCard key={order.id} order={order} now={now} basePath="/pedidos" />)}
                </section>
              );
            })}
          </div>
        </>
      )}
      <Outlet />
    </>
  );
}
