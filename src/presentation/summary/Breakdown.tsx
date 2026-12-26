import { toAppError } from '../../core/errors/appError.ts';
import { pesos } from '../../core/money.ts';
import type { Breakdown } from '../../core/reports/breakdown.ts';
import { MODE_LABEL } from '../orders/statusConfig.ts';
import { potImage } from '../shared/productArt.ts';
import { loadError } from '../shared/loadError.ts';
import { RankBones } from '../shared/screenSkeletons.tsx';
import { SkeletonRegion } from '../shared/Skeleton.tsx';
import { ErrorState } from '../shared/States.tsx';
import { RankList } from './RankList.tsx';
import type { useBreakdown } from './useReports.ts';

const SOURCE_LABEL = { web: 'Web', manual: 'Cargados a mano' } as const;
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

function lists({ flavors, sizes, combos, delivery, source }: Breakdown) {
  const pots = (rows: Breakdown['flavors']) =>
    rows.map((row) => ({ key: row.id, label: row.name, value: row.pots, text: plural(row.pots, 'pote', 'potes') }));
  const split = <K extends string>(rows: { id: K; orders: number; total: number }[], label: Record<K, string>) =>
    rows.map((row) => ({
      key: row.id, label: label[row.id], value: row.orders,
      text: `${plural(row.orders, 'pedido', 'pedidos')} · ${pesos(row.total)}`,
    }));
  return [
    { title: 'Sabores más pedidos', note: 'Potes, sueltos y de combos.', items: pots(flavors).map((item) => ({ ...item, image: potImage(item.key) })) },
    { title: 'Tamaños más pedidos', note: 'Potes, sueltos y de combos.', items: pots(sizes) },
    {
      title: 'Combos', note: 'Unidades vendidas e importe.',
      items: combos.map((row) => ({
        key: row.id, label: row.name, value: row.units, text: `${plural(row.units, 'unidad', 'unidades')} · ${pesos(row.total)}`,
      })),
    },
    { title: 'Retiro o delivery', items: split(delivery, MODE_LABEL) },
    { title: 'Web o a mano', items: split(source, SOURCE_LABEL) },
  ];
}

/** Needs a newer database function than the rest of the summary, so it fails on its own. */
export function BreakdownSection({ query }: { query: ReturnType<typeof useBreakdown> }) {
  if (query.data === undefined) {
    const error = loadError(query);
    if (error === null) {
      return (
        <SkeletonRegion label="Cargando lo más vendido…" className="md:col-span-2">
          <div className="grid gap-4 md:grid-cols-2"><RankBones /><RankBones /></div>
        </SkeletonRegion>
      );
    }
    if (toAppError(error).code !== 'missing_function') {
      return <ErrorState error={error} onRetry={() => void query.refetch()} />;
    }
    return (
      <p role="status" data-tone="warn" className="notice flex-col">
        <strong className="block">Lo más vendido y las divisiones por entrega y origen todavía no se pueden ver.</strong>
        <span className="text-muted">{toAppError(error).message}</span>
      </p>
    );
  }
  return (
    <>
      {query.isError && <ErrorState error={query.error} onRetry={() => void query.refetch()} />}
      {lists(query.data).map((list) => (
        <RankList key={list.title} {...list} empty="Sin ventas en este período." />
      ))}
    </>
  );
}
