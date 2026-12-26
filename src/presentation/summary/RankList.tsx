import { barPercent } from '../../core/reports/sales.ts';

export interface RankItem {
  key: string;
  label: string;
  value: number;
  /** What the value reads as: "12 potes", "3 pedidos · $40.000". */
  text: string;
}

/** Ranked values with a proportional bar; the text carries the number, the bar only compares. */
export function RankList({ title, note, items, empty }: { title: string; note?: string; items: RankItem[]; empty: string }) {
  const max = Math.max(0, ...items.map((item) => item.value));
  return (
    <section aria-label={title} className="panel min-w-0">
      <h2 className="text-lg font-bold">{title}</h2>
      {note && <p className="text-sm text-muted">{note}</p>}
      {items.length === 0 ? <p className="mt-2 text-muted">{empty}</p> : (
        <ol className="mt-2 flex flex-col gap-2">
          {items.map((item) => (
            <li key={item.key}>
              <div className="flex flex-wrap justify-between gap-x-3">
                <span className="min-w-0 break-words">{item.label}</span>
                <span className="font-bold">{item.text}</span>
              </div>
              <div aria-hidden className="mt-1 h-2 rounded-sm bg-raised">
                <div className="h-full rounded-r-sm bg-ice" style={{ width: `${barPercent(item.value, max)}%` }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
