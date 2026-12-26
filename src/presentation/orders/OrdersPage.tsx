import { Outlet, useSearchParams } from 'react-router';
import { ACTIVE_STATUSES, type ActiveStatus } from '../../core/orders/order.ts';
import { useLiveOrders } from '../live/LiveOrdersProvider.tsx';
import { Empty, ErrorState, Loading } from '../shared/States.tsx';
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

  return (
    <>
      <h1 className="mb-3 text-2xl font-bold">Pedidos</h1>
      {active.isError && <div className="mb-3"><ErrorState error={active.error} onRetry={() => void active.refetch()} /></div>}
      {active.isPending ? (
        !active.isError && <Loading label="Cargando pedidos…" />
      ) : active.data && (
        <>
          <BrokenOrders orders={active.data.broken} />
          <div role="group" aria-label="Estado" className="mb-3 grid grid-cols-3 gap-1 lg:hidden">
            {ACTIVE_STATUSES.map((status) => (
              <button key={status} type="button" aria-pressed={tab === status}
                onClick={() => setParams({ tab: status }, { replace: true })}
                className={`min-h-11 rounded-lg border px-1 text-sm font-bold ${tab === status ? 'border-ice bg-raised text-ice' : 'border-line text-muted'}`}>
                {STATUS_CONFIG[status].plural} ({active.data.orders.filter((order) => order.status === status).length})
              </button>
            ))}
          </div>
          <div className="lg:grid lg:grid-cols-3 lg:gap-4">
            {ACTIVE_STATUSES.map((status) => {
              const orders = active.data.orders.filter((order) => order.status === status);
              return (
                <section key={status} aria-label={STATUS_CONFIG[status].plural}
                  className={`${tab === status ? 'flex' : 'hidden'} min-w-0 flex-col gap-3 lg:flex`}>
                  <h2 className="hidden items-center justify-between font-bold lg:flex">
                    {STATUS_CONFIG[status].plural}
                    <span className={`rounded-full px-2 text-sm ${STATUS_CONFIG[status].badge}`}>{orders.length}</span>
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
