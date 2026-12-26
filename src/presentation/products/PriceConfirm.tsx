import { pesos } from '../../core/money.ts';
import { isUnusualChange } from '../../core/products/price.ts';
import { Button } from '../shared/Button.tsx';
import { Dialog } from '../shared/Dialog.tsx';

export interface PriceLine {
  label: string;
  from: number;
  to: number;
}

interface Props {
  lines: PriceLine[];
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function PriceConfirm({ lines, pending, onCancel, onConfirm }: Props) {
  const unusual = lines.some((line) => isUnusualChange(line.from, line.to));
  return (
    <Dialog variant="modal" title="¿Cambiar el precio?" onClose={onCancel}>
      <ul className="mb-3 flex flex-col gap-1">
        {lines.map((line) => (
          <li key={line.label}>
            {line.label}: <span className="text-muted">{pesos(line.from)}</span> → <strong>{pesos(line.to)}</strong>
          </li>
        ))}
      </ul>
      {unusual && (
        <p role="alert" className="mb-3 font-bold text-amber">Es un cambio mucho más grande de lo habitual. Revisá los números.</p>
      )}
      <p className="mb-4 text-sm text-muted">Vale para los pedidos nuevos; los ya cargados no cambian.</p>
      <div className="flex flex-wrap justify-end gap-3">
        <Button autoFocus onClick={onCancel}>No, volver</Button>
        <Button variant="primary" pending={pending} onClick={onConfirm}>Sí, cambiar</Button>
      </div>
    </Dialog>
  );
}
