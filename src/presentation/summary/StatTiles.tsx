import { pesos } from '../../core/money.ts';
import { changePercent, type Totals } from '../../core/reports/sales.ts';

interface Props {
  totals: Totals;
  /** Undefined until the previous period has loaded. */
  previous: Totals | undefined;
  /** "ayer (día completo)", "los 7 días anteriores". */
  against: string;
}

function change(current: number, previous: number | undefined, against: string): string | null {
  if (previous === undefined) return null;
  const percent = changePercent(current, previous);
  if (percent === null) return `Sin ventas en ${against}`;
  if (percent === 0) return `Igual que ${against}`;
  return `${percent > 0 ? '▲' : '▼'} ${Math.abs(percent)} % ${percent > 0 ? 'más' : 'menos'} que ${against}`;
}

export function StatTiles({ totals, previous, against }: Props) {
  const tiles = [
    { label: 'Ventas', value: pesos(totals.total), note: change(totals.total, previous?.total, against) },
    { label: 'Pedidos', value: String(totals.orders), note: change(totals.orders, previous?.orders, against) },
    { label: 'Ticket promedio', value: totals.average === null ? '—' : pesos(totals.average), note: null },
    { label: 'Cobrado', value: pesos(totals.paid), note: null },
    { label: 'Falta cobrar', value: pesos(totals.pending), note: null },
  ];
  return (
    <dl className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      {tiles.map(({ label, value, note }, index) => (
        <div key={label} className={`panel min-w-0 ${index === 0 ? 'col-span-2 md:col-span-1' : ''}`}>
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="text-2xl font-bold break-words">{value}</dd>
          {note && <dd className="text-sm text-muted">{note}</dd>}
        </div>
      ))}
    </dl>
  );
}
