import { CircleCheck, Clock, Receipt, ShoppingBag, type LucideIcon } from 'lucide-react';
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
  const tiles: { label: string; value: string; note: string | null; icon?: LucideIcon; tone?: string }[] = [
    { label: 'Ventas', value: pesos(totals.total), note: change(totals.total, previous?.total, against) },
    { label: 'Pedidos', value: String(totals.orders), note: change(totals.orders, previous?.orders, against), icon: ShoppingBag, tone: 'info' },
    { label: 'Ticket promedio', value: totals.average === null ? '—' : pesos(totals.average), note: null, icon: Receipt, tone: 'info' },
    { label: 'Cobrado', value: pesos(totals.paid), note: null, icon: CircleCheck, tone: 'ok' },
    { label: 'Falta cobrar', value: pesos(totals.pending), note: null, icon: Clock, tone: 'warn' },
  ];
  return (
    <dl className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiles.map(({ label, value, note, icon: Icon, tone }, index) => (
        <div key={label} data-tone={tone}
          className={`panel flex min-w-0 flex-col ${index === 0 ? 'col-span-2 justify-center border-ice/60! lg:row-span-2 lg:p-6' : 'p-3'}`}>
          <dt className={`flex items-center gap-2 font-semibold text-muted ${index === 0 ? 'text-lg' : 'text-sm'}`}>
            {Icon && <Icon aria-hidden className="size-4 text-(--tone)" />}
            {label}
          </dt>
          <dd className={`font-display font-bold break-words ${index === 0 ? 'text-5xl lg:text-6xl' : 'text-2xl sm:text-3xl'}`}>{value}</dd>
          {note && <dd className="text-sm text-muted">{note}</dd>}
        </div>
      ))}
    </dl>
  );
}
