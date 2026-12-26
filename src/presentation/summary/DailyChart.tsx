import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { pesos } from '../../core/money.ts';
import { formatDay } from '../../core/orders/dates.ts';
import { axisMax, barPercent, type SalesRow } from '../../core/reports/sales.ts';

const describe = (row: SalesRow) =>
  `${formatDay(row.day)}: ${pesos(row.total)} en ${row.orders} ${row.orders === 1 ? 'pedido' : 'pedidos'}`;

/** One series of daily sales: hand-written bars, a readout instead of a tooltip, and a table. */
export function DailyChart({ days }: { days: SalesRow[] }) {
  const [picked, setPicked] = useState<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const index = picked !== null && picked < days.length ? picked : days.length - 1;
  const max = axisMax(Math.max(0, ...days.map((day) => day.total)));

  // Long ranges scroll; start on the most recent days.
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, [days.length]);

  const move = (event: KeyboardEvent) => {
    const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: days.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const clamped = Math.max(0, Math.min(days.length - 1, next));
    setPicked(clamped);
    scroller.current?.querySelector(`[data-bar="${clamped}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  return (
    <section aria-labelledby="daily-title" className="panel mb-5 min-w-0">
      <h2 id="daily-title" className="font-display text-xl font-bold">Ventas por día</h2>
      <p aria-live="polite" className="mb-4 font-semibold text-muted">{describe(days[index]!)}</p>
      <div className="flex gap-2">
        <div aria-hidden className="flex h-44 flex-col justify-between text-right text-xs text-muted">
          <span>{pesos(max)}</span>
          <span>{max > 1 ? pesos(max / 2) : ''}</span>
          <span>$0</span>
        </div>
        <div ref={scroller} className="min-w-0 flex-1 overflow-x-auto">
          <div tabIndex={0} role="group" aria-label="Gráfico de ventas por día. Con las flechas se recorren los días."
            onKeyDown={move} className="relative flex h-44 items-stretch gap-0.5"
            style={{ minWidth: `${days.length * 8}px` }}>
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-full border-y border-line/70">
              <div className="h-1/2 border-b border-line/50" />
            </div>
            {days.map((day, i) => (
              <div key={day.day} data-bar={i} onPointerEnter={() => setPicked(i)} onClick={() => setPicked(i)}
                className={`relative flex min-w-1.5 flex-1 items-end justify-center ${i === index ? 'bg-raised' : ''}`}>
                <div className={`w-full max-w-6 rounded-t-[4px] ${i === index ? 'bg-ink' : 'bg-ice'}`}
                  style={{ height: `${barPercent(day.total, max)}%` }} />
              </div>
            ))}
          </div>
          <div aria-hidden className="flex justify-between text-xs text-muted">
            <span>{formatDay(days[0]!.day)}</span>
            {days.length > 1 && <span>{formatDay(days.at(-1)!.day)}</span>}
          </div>
        </div>
      </div>
      <details className="mt-3">
        <summary className="flex min-h-11 cursor-pointer items-center font-bold text-ice">Ver como tabla</summary>
        <div className="max-h-80 overflow-auto" tabIndex={0} role="region" aria-label="Tabla de ventas por día">
          <table className="w-full text-right text-sm whitespace-nowrap">
            <thead className="text-muted">
              <tr>
                <th scope="col" className="p-2 text-left">Día</th>
                <th scope="col" className="p-2">Pedidos</th>
                <th scope="col" className="p-2">Ventas</th>
                <th scope="col" className="p-2">Cobrado</th>
                <th scope="col" className="p-2">Falta cobrar</th>
              </tr>
            </thead>
            <tbody>
              {days.map((day) => (
                <tr key={day.day} className="border-t border-line">
                  <th scope="row" className="p-2 text-left font-normal">{formatDay(day.day)}</th>
                  <td className="p-2">{day.orders}</td>
                  <td className="p-2">{pesos(day.total)}</td>
                  <td className="p-2">{pesos(day.paid_total)}</td>
                  <td className="p-2">{pesos(day.pending_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
