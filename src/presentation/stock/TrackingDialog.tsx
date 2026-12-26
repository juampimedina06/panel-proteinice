import { Button } from '../shared/Button.tsx';
import { Dialog } from '../shared/Dialog.tsx';

interface Props {
  name: string;
  pots: number;
  tracked: boolean;
  pending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function TrackingDialog({ name, pots, tracked, pending, onClose, onConfirm }: Props) {
  return (
    <Dialog variant="modal" title={`¿${tracked ? 'Desactivar' : 'Activar'} el control de ${name}?`} onClose={onClose}>
      {tracked ? (
        <p className="mb-4 text-muted">Los pedidos dejan de descontar y ya no se rechazan por falta de stock. El número queda guardado.</p>
      ) : (
        <ul className="mb-4 list-disc pl-5 text-muted">
          <li>Cada pedido nuevo, de la web o manual, descuenta de este número.</li>
          <li>Si no alcanza, el pedido se rechaza. Hoy hay {pots} potes.</li>
          <li>Los pedidos ya cargados no se descontaron: restalos con una corrección.</li>
        </ul>
      )}
      <div className="flex flex-wrap justify-end gap-3">
        <Button autoFocus onClick={onClose}>No, volver</Button>
        <Button variant="primary" pending={pending} onClick={onConfirm}>{tracked ? 'Desactivar' : 'Activar'}</Button>
      </div>
    </Dialog>
  );
}
