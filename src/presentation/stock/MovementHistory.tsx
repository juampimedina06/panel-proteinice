import { Link } from 'react-router';
import { formatDateTime } from '../../core/orders/dates.ts';
import { MOVEMENTS_PER_PAGE } from '../../core/stock/stock.actions.ts';
import { MOVEMENT_LABEL, potKey } from '../../core/stock/stock.ts';
import { useStaffList } from '../orderDetail/useOrder.ts';
import { Field } from '../shared/Field.tsx';
import { Pager } from '../shared/Pager.tsx';
import { RowListBones } from '../shared/screenSkeletons.tsx';
import { QueryGate } from '../shared/QueryGate.tsx';
import { Empty } from '../shared/States.tsx';
import { useUrlParams } from '../shared/useUrlParams.ts';
import { useMovements } from './useStock.ts';

export function MovementHistory({ names }: { names: ReadonlyMap<string, string> }) {
  const { params, change, page } = useUrlParams();
  const requested = params.get('pote');
  const pot = requested && names.has(requested) ? requested : null;
  const movements = useMovements(page, pot);
  const staff = useStaffList();
  const actor = (id: string | null) =>
    id === null ? 'Web' : (staff.data?.find((member) => member.user_id === id)?.full_name ?? 'Equipo');

  return (
    <>
      <div className="mb-3 max-w-xs">
        <Field label="Filtrar por pote">
          {(aria) => (
            <select {...aria} className="input" value={pot ?? ''} onChange={(event) => change('pote', event.target.value)}>
              <option value="">Todos</option>
              {[...names].map(([key, name]) => <option key={key} value={key}>{name}</option>)}
            </select>
          )}
        </Field>
      </div>
      <QueryGate query={movements} label="Cargando historial…" skeleton={<RowListBones />}>
        {({ movements: rows, total }) => (
          <>
            {rows.length === 0 ? (
              <Empty>Todavía no hay movimientos.</Empty>
            ) : (
              <ul className="flex flex-col gap-2">
                {rows.map((movement) => (
                  <li key={movement.id} className="panel flex flex-wrap items-center justify-between gap-x-3 py-3">
                    <p className="min-w-0 break-words">
                      <strong data-tone={movement.delta > 0 ? 'ok' : 'quiet'} className="chip font-display mr-2 min-w-12 justify-center text-lg">{movement.delta > 0 ? `+${movement.delta}` : movement.delta}</strong>{' '}
                      {names.get(potKey(movement.flavor_id, movement.size_id)) ?? movement.flavor_id} · quedaron {movement.balance}
                      <span className="block">
                        {MOVEMENT_LABEL[movement.reason]}
                        {movement.order_id && (
                          <> <Link to={`/pedidos/${movement.order_id}`} className="inline-flex min-h-11 min-w-11 items-center justify-center font-bold text-ice underline">
                            #{movement.orders?.number ?? '?'}
                          </Link></>
                        )}
                        {movement.note && `: ${movement.note}`}
                      </span>
                    </p>
                    <p className="text-sm text-muted">{formatDateTime(movement.created_at)} · {actor(movement.actor)}</p>
                  </li>
                ))}
              </ul>
            )}
            <Pager page={page} total={total} pageSize={MOVEMENTS_PER_PAGE} onChange={(next) => change('pagina', String(next))} />
          </>
        )}
      </QueryGate>
    </>
  );
}
