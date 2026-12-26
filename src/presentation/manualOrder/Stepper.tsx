import { Minus, Plus } from 'lucide-react';
import { MAX_LINE_QUANTITY } from '../../core/catalog/cart.ts';

interface Props {
  label: string;
  value: number;
  disabled?: boolean;
  onChange: (value: number) => void;
}

export function Stepper({ label, value, disabled = false, onChange }: Props) {
  const button = 'grid size-11 place-items-center rounded-lg border border-line bg-raised disabled:opacity-40';
  return (
    <div role="group" aria-label={label} className="flex shrink-0 items-center gap-1">
      <button type="button" className={button} aria-label={`Quitar uno: ${label}`} disabled={value <= 0} onClick={() => onChange(value - 1)}>
        <Minus aria-hidden className="size-4" />
      </button>
      <output aria-live="polite" className="w-8 text-center text-lg font-bold">{value}</output>
      <button type="button" className={button} aria-label={`Agregar uno: ${label}`}
        disabled={disabled || value >= MAX_LINE_QUANTITY} onClick={() => onChange(value + 1)}>
        <Plus aria-hidden className="size-4" />
      </button>
    </div>
  );
}
