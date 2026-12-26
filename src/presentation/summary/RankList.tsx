import { barPercent } from '../../core/reports/sales.ts';
import { PotImage } from '../shared/PotImage.tsx';

export interface RankItem {
  key: string;
  label: string;
  value: number;
  /** What the value reads as: "12 potes", "3 pedidos · $40.000". */
  text: string;
  /** Drawing shown next to the label. */
  image?: string | null;
}

/** Ranked values with a proportional bar; the text carries the number, the bar only compares. */
export function RankList({ title, note, items, empty }: { title: string; note?: string; items: RankItem[]; empty: string }) {
  const max = Math.max(0, ...items.map((item) => item.value));
  return (
    <section aria-label={title} className="panel min-w-0">
      <h2 className="font-display text-xl font-bold">{title}</h2>
      {note && <p className="text-sm text-muted">{note}</p>}
      {items.length === 0 ? <p className="mt-2 text-muted">{empty}</p> : (
        <ol className="mt-3 flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.key} className="flex items-center gap-3">
              {item.image !== undefined && <PotImage src={item.image} size={36} />}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap justify-between gap-x-3">
                  <span className="min-w-0 break-words">{item.label}</span>
                  <span className="font-bold">{item.text}</span>
                </div>
                <div aria-hidden className="mt-1 h-2.5 rounded-[4px] bg-sunken">
                  <div className="h-full rounded-[4px] bg-ice" style={{ width: `${barPercent(item.value, max)}%` }} />
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
