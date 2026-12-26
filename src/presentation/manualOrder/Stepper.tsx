import { Minus, Plus } from 'lucide-react';
import { MAX_LINE_QUANTITY } from '../../core/catalog/cart.ts';

interface Props {
  label: string;
  value: number;
  disabled?: boolean;
  onChange: (value: number) => void;
}

export function Stepper({ label, value, disabled = false, onChange }: Props) {
  return (
    <div role="group" aria-label={label} className="flex shrink-0 items-center gap-1">
      <button type="button" className="btn btn-secondary size-12 p-0!" aria-label={`Quitar uno: ${label}`} disabled={value <= 0} onClick={() => onChange(value - 1)}>
        <Minus aria-hidden className="size-5" />
      </button>
      <output aria-live="polite" className={`font-display w-9 text-center text-2xl font-bold ${value === 0 ? 'text-muted' : 'text-ice'}`}>{value}</output>
      <button type="button" className="btn btn-secondary size-12 p-0! text-ice!" aria-label={`Agregar uno: ${label}`}
        disabled={disabled || value >= MAX_LINE_QUANTITY} onClick={() => onChange(value + 1)}>
        <Plus aria-hidden className="size-5" />
      </button>
    </div>
  );
}
