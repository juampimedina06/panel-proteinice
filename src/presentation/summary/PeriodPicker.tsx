import { PERIOD_LABEL, PERIODS, MAX_DAYS, type Period, type Range } from '../../core/reports/period.ts';
import { Field } from '../shared/Field.tsx';

interface Props {
  period: Period;
  range: Range | null;
  from: string;
  to: string;
  onChange: (name: string, value: string) => void;
}

export function PeriodPicker({ period, range, from, to, onChange }: Props) {
  return (
    <div className="mb-5 flex flex-col gap-3">
      <div role="group" aria-label="Período" className="segmented max-w-3xl">
        {PERIODS.map((key) => (
          <button key={key} type="button" aria-pressed={period === key} onClick={() => onChange('periodo', key)}
            className="segment">
            {PERIOD_LABEL[key]}
          </button>
        ))}
      </div>
      {period === 'rango' && (
        <div className="grid max-w-md grid-cols-2 gap-3">
          {([['Desde', 'desde', from], ['Hasta', 'hasta', to]] as const).map(([label, name, value]) => (
            <Field key={name} label={label}>
              {(aria) => <input {...aria} type="date" className="input" value={value} onChange={(event) => onChange(name, event.target.value)} />}
            </Field>
          ))}
          {!range && (
            <p role="status" data-tone="warn" className="notice col-span-2 text-sm font-bold text-amber">
              Elegí las dos fechas, en orden y con un máximo de {MAX_DAYS} días.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
