import { today } from '../../core/orders/dates.ts';
import { dayCount, parsePeriod, periodRange, previousRange, type Range } from '../../core/reports/period.ts';
import { fillDays, totals } from '../../core/reports/sales.ts';
import { PageHeader } from '../shared/PageHeader.tsx';
import { QueryGate } from '../shared/QueryGate.tsx';
import { RankBones, SalesBones } from '../shared/screenSkeletons.tsx';
import { Empty } from '../shared/States.tsx';
import { useNow } from '../shared/useNow.ts';
import { useUrlParams } from '../shared/useUrlParams.ts';
import { BreakdownSection } from './Breakdown.tsx';
import { DailyChart } from './DailyChart.tsx';
import { PeriodPicker } from './PeriodPicker.tsx';
import { RankList } from './RankList.tsx';
import { StatTiles } from './StatTiles.tsx';
import { useBreakdown, useSales, useVoteTotals } from './useReports.ts';

const against = (range: Range) =>
  dayCount(range) === 1 ? 'el día anterior' : `los ${dayCount(range)} días anteriores`;

export default function SummaryPage() {
  const { params, change } = useUrlParams();
  const period = parsePeriod(params.get('periodo'));
  const from = params.get('desde') ?? '';
  const to = params.get('hasta') ?? '';
  const range = periodRange(period, today(useNow()), from, to);
  const sales = useSales(range);
  const previous = useSales(range && previousRange(range));
  const breakdown = useBreakdown(range);
  const votes = useVoteTotals();

  return (
    <>
      <PageHeader title="Resumen" help="Cuánto se vendió y qué se pidió más." />
      <PeriodPicker period={period} range={range} from={from} to={to} onChange={change} />
      {range && (
        <>
          <QueryGate query={sales} label="Cargando ventas…" skeleton={<SalesBones />}>
            {(rows) => (
              <>
                <StatTiles totals={totals(rows)} previous={previous.data && totals(previous.data)} against={against(range)} />
                {rows.length === 0
                  ? <div className="mb-4"><Empty>No hubo ventas en este período.</Empty></div>
                  : <DailyChart days={fillDays(rows, range)} />}
              </>
            )}
          </QueryGate>
          <details className="panel mb-5 py-2">
            <summary className="flex min-h-11 cursor-pointer items-center font-semibold">Cómo se calculan estos números</summary>
            <ul className="list-disc pl-5 text-sm text-muted">
              <li>Cada pedido cuenta el día en que se hizo (hora de Córdoba). Los cancelados no cuentan.</li>
              <li>Ventas: total de los pedidos, con descuentos. Un envío «a coordinar» no suma hasta que se carga su costo.</li>
              <li>Ticket promedio: ventas divididas por pedidos.</li>
              <li>Cobrado y falta cobrar: según cómo está marcado hoy el pago de esos pedidos.</li>
              <li>La comparación usa la misma cantidad de días justo antes. Si el período incluye hoy, el día todavía no terminó.</li>
            </ul>
          </details>
          <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
            <BreakdownSection query={breakdown} />
            <QueryGate query={votes} label="Cargando votos…" skeleton={<RankBones />}>
              {(rows) => (
                <RankList title="Voto del próximo sabor" note="Votos actuales, sin importar el período." empty="No hay candidatos cargados."
                  items={[...rows].sort((a, b) => b.votes - a.votes).map((row) => ({
                    key: row.candidate_id, label: row.name, value: row.votes, text: `${row.votes} ${row.votes === 1 ? 'voto' : 'votos'}`,
                  }))} />
              )}
            </QueryGate>
          </div>
        </>
      )}
    </>
  );
}
