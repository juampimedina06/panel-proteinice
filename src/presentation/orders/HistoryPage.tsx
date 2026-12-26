import { useMemo } from 'react';
import { Outlet, useSearchParams } from 'react-router';
import { PAGE_SIZE, parseFilters } from '../../core/orders/filters.ts';
import { Button } from '../shared/Button.tsx';
import { PageHeader } from '../shared/PageHeader.tsx';
import { loadError } from '../shared/loadError.ts';
import { OrderGridBones } from '../shared/screenSkeletons.tsx';
import { SkeletonRegion } from '../shared/Skeleton.tsx';
import { Empty, ErrorState } from '../shared/States.tsx';
import { useNow } from '../shared/useNow.ts';
import { BrokenOrders } from './BrokenOrders.tsx';
import { HistoryFiltersForm } from './HistoryFiltersForm.tsx';
import { OrderCard } from './OrderCard.tsx';
import { useHistory } from './useHistory.ts';

export function HistoryPage() {
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => parseFilters(params), [params]);
  const history = useHistory(filters);
  const now = useNow();
  const error = loadError(history);
  const pages = Math.max(1, Math.ceil((history.data?.total ?? 0) / PAGE_SIZE));

  const change = (name: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    if (name !== 'pagina') next.delete('pagina');
    setParams(next, { replace: name !== 'pagina' });
  };

  return (
    <>
      <PageHeader title="Historial" help="Todos los pedidos. Tocá uno para ver el detalle." />
      <HistoryFiltersForm filters={filters} onChange={change} onClear={() => setParams({}, { replace: true })} />
      {error !== null && <div className="mb-3"><ErrorState error={error} onRetry={() => void history.refetch()} /></div>}
      {history.isPending && error === null && <SkeletonRegion label="Cargando pedidos…"><OrderGridBones /></SkeletonRegion>}
      {history.data && (
        <>
          <p role="status" className="mb-3 font-bold">{history.data.total} pedidos</p>
          <BrokenOrders orders={history.data.broken} />
          {history.data.orders.length === 0 && history.data.broken.length === 0 ? (
            <Empty>{history.data.total > 0 ? 'Esta página no tiene pedidos.' : 'No hay pedidos con esos filtros.'}</Empty>
          ) : (
            <div className={`grid gap-4 md:grid-cols-2 xl:grid-cols-3 ${history.isPlaceholderData ? 'opacity-60' : ''}`}>
              {history.data.orders.map((order) => <OrderCard key={order.id} order={order} now={now} basePath="/historial" showStatus />)}
            </div>
          )}
          <nav aria-label="Páginas" className="mt-6 flex items-center justify-center gap-3">
            <Button disabled={filters.page <= 1} onClick={() => change('pagina', String(Math.min(filters.page - 1, pages)))}>Anterior</Button>
            <span className="text-muted">Página {filters.page} de {pages}</span>
            <Button disabled={filters.page >= pages} onClick={() => change('pagina', String(filters.page + 1))}>Siguiente</Button>
          </nav>
        </>
      )}
      <Outlet />
    </>
  );
}
