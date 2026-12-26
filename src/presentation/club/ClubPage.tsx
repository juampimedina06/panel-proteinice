import { Outlet } from 'react-router';
import { CLUB_VIEWS, parseClubView, splitPending, type ClubView } from '../../core/club/club.ts';
import { DELIVERED_PER_PAGE } from '../../core/club/club.actions.ts';
import { today as todayOf } from '../../core/orders/dates.ts';
import { PageHeader } from '../shared/PageHeader.tsx';
import { Pager } from '../shared/Pager.tsx';
import { DeliveryBones } from '../shared/screenSkeletons.tsx';
import { QueryGate } from '../shared/QueryGate.tsx';
import { useNow } from '../shared/useNow.ts';
import { useUrlParams } from '../shared/useUrlParams.ts';
import { DeliveryList } from './DeliveryList.tsx';
import { useDeliveredPage, useDeliveredThisWeek, usePendingDeliveries } from './useClub.ts';

function Delivered({ today, empty }: { today: string; empty: string }) {
  const { page, change } = useUrlParams();
  const delivered = useDeliveredPage(page);
  return (
    <QueryGate query={delivered} label="Cargando entregas…" skeleton={<DeliveryBones count={3} />}>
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
    <QueryGate query={pending} label="Cargando entregas…" skeleton={<DeliveryBones count={3} />}>
      {(rows) => {
        const groups = splitPending(rows, today);
        if (view !== 'semana') return <DeliveryList deliveries={groups[view]} today={today} empty={empty} />;
        return (
          <QueryGate query={done} label="Cargando entregas…" skeleton={<DeliveryBones count={3} />}>
            {(delivered) => (
              <>
                {groups.atrasadas.length > 0 && (
                  <p role="status" data-tone="warn" className="notice mb-3 font-bold text-amber">Además hay {groups.atrasadas.length} {groups.atrasadas.length === 1 ? 'atrasada' : 'atrasadas'}.</p>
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
      <PageHeader title="Club" help="Protenice Club: 4 entregas semanales por suscripción." />
      <div role="group" aria-label="Vista" className="segmented mb-4">
        {CLUB_VIEWS.map((option) => (
          <button key={option.id} type="button" aria-pressed={view === option.id} onClick={() => change('ver', option.id)} className="segment">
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
