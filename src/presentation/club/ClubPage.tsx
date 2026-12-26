import { Outlet } from 'react-router';
import { CLUB_VIEWS, parseClubView, splitPending, type ClubView } from '../../core/club/club.ts';
import { DELIVERED_PER_PAGE } from '../../core/club/club.actions.ts';
import { today as todayOf } from '../../core/orders/dates.ts';
import { Pager } from '../shared/Pager.tsx';
import { QueryGate } from '../shared/QueryGate.tsx';
import { useNow } from '../shared/useNow.ts';
import { useUrlParams } from '../shared/useUrlParams.ts';
import { DeliveryList } from './DeliveryList.tsx';
import { useDeliveredPage, useDeliveredThisWeek, usePendingDeliveries } from './useClub.ts';

function Delivered({ today, empty }: { today: string; empty: string }) {
  const { page, change } = useUrlParams();
  const delivered = useDeliveredPage(page);
  return (
    <QueryGate query={delivered} label="Cargando entregas…">
      {({ deliveries, total }) => (
        <>
          <DeliveryList deliveries={deliveries} today={today} empty={empty} />
          <Pager page={page} total={total} pageSize={DELIVERED_PER_PAGE} onChange={(next) => change('pagina', String(next))} />
        </>
      )}
    </QueryGate>
  );
}

function Pending({ view, today, empty }: { view: Exclude<ClubView, 'entregadas'>; today: string; empty: string }) {
  const pending = usePendingDeliveries();
  const done = useDeliveredThisWeek(today);
  return (
    <QueryGate query={pending} label="Cargando entregas…">
      {(rows) => {
        const groups = splitPending(rows, today);
        if (view !== 'semana') return <DeliveryList deliveries={groups[view]} today={today} empty={empty} />;
        return (
          <QueryGate query={done}>
            {(delivered) => (
              <>
                {groups.atrasadas.length > 0 && (
                  <p role="status" className="mb-2 font-bold text-amber">Además hay {groups.atrasadas.length} atrasadas.</p>
                )}
                <DeliveryList today={today} empty={empty}
                  deliveries={[...groups.semana, ...delivered].sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date))} />
              </>
            )}
          </QueryGate>
        );
      }}
    </QueryGate>
  );
}

export default function ClubPage() {
  const { params, change } = useUrlParams();
  const view = parseClubView(params.get('ver'));
  const { empty } = CLUB_VIEWS.find((option) => option.id === view)!;
  const today = todayOf(useNow());

  return (
    <>
      <h1 className="mb-2 text-2xl font-bold">Club</h1>
      <p className="mb-3 text-muted">Protenice Club: 4 entregas semanales por suscripción.</p>
      <div role="group" aria-label="Vista" className="mb-3 flex flex-wrap gap-1">
        {CLUB_VIEWS.map((option) => (
          <button key={option.id} type="button" aria-pressed={view === option.id} onClick={() => change('ver', option.id)}
            className={`min-h-11 rounded-lg border px-3 text-sm font-bold ${view === option.id ? 'border-ice bg-raised text-ice' : 'border-line text-muted'}`}>
            {option.label}
          </button>
        ))}
      </div>
      {view === 'entregadas'
        ? <Delivered today={today} empty={empty} />
        : <Pending view={view} today={today} empty={empty} />}
      <Outlet />
    </>
  );
}
