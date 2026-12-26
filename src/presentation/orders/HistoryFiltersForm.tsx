import { Search, X } from 'lucide-react';
import type { HistoryFilters } from '../../core/orders/filters.ts';
import { DELIVERY_MODES, ORDER_STATUSES, PAYMENT_STATUSES } from '../../core/orders/order.ts';
import { Button } from '../shared/Button.tsx';
import { Field } from '../shared/Field.tsx';
import { MODE_LABEL, PAYMENT_LABEL, STATUS_CONFIG } from './statusConfig.ts';

interface Props {
  filters: HistoryFilters;
  onChange: (name: string, value: string) => void;
  onClear: () => void;
}

export function HistoryFiltersForm({ filters, onChange, onClear }: Props) {
  const select = (label: string, name: string, value: string | null, options: [string, string][]) => (
    <Field label={label}>
      {(aria) => (
        <select {...aria} className="input" value={value ?? ''} onChange={(event) => onChange(name, event.target.value)}>
          <option value="">Todos</option>
          {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
        </select>
      )}
    </Field>
  );
  const date = (label: string, name: string, value: string | null) => (
    <Field label={label}>
      {(aria) => <input {...aria} type="date" className="input" value={value ?? ''} onChange={(event) => onChange(name, event.target.value)} />}
    </Field>
  );

  return (
    <div className="panel mb-5 flex flex-col gap-3">
      <form role="search" className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          onChange('q', String(new FormData(event.currentTarget).get('q') ?? '').trim());
        }}>
        <div className="flex-1">
          <Field label="Buscar por número, nombre o teléfono">
            {(aria) => <input {...aria} key={filters.search} name="q" type="search" defaultValue={filters.search} className="input" />}
          </Field>
        </div>
        <Button type="submit" aria-label="Buscar"><Search aria-hidden className="size-5" /></Button>
      </form>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {select('Estado', 'estado', filters.status, ORDER_STATUSES.map((key) => [key, STATUS_CONFIG[key].label]))}
        {select('Entrega', 'entrega', filters.mode, DELIVERY_MODES.map((key) => [key, MODE_LABEL[key]]))}
        {select('Pago', 'pago', filters.payment, PAYMENT_STATUSES.map((key) => [key, PAYMENT_LABEL[key]]))}
        {date('Desde', 'desde', filters.from)}
        {date('Hasta', 'hasta', filters.to)}
      </div>
      <Button variant="ghost" className="self-start" onClick={onClear}>
        <X aria-hidden className="size-4" />Limpiar filtros</Button>
    </div>
  );
}
