import { useState } from 'react';
import { PlusCircle } from 'lucide-react';
import { useNavigate } from 'react-router';
import type { Customer } from '../../core/customers/customers.ts';
import { EMPTY_ORDER } from '../../core/manualOrder/manualOrder.ts';
import { getOrderDraft } from '../manualOrder/orderDraft.ts';
import { Button } from '../shared/Button.tsx';
import { Dialog } from '../shared/Dialog.tsx';
import { useToast } from '../shared/Toasts.tsx';

/** Opens the manual order with this customer filled in, asking before replacing one in progress. */
export function StartOrderButton({ customer }: { customer: Customer }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);

  const start = () => {
    const filled = getOrderDraft().prefill({ name: customer.name, phone: customer.phone, address: customer.address ?? '' });
    if (filled) void navigate('/pedidos/nuevo');
    else toast({ message: 'Todavía se está guardando otro pedido. Probá en unos segundos.', tone: 'error' });
    setConfirming(false);
  };
  const click = () => {
    const inProgress = JSON.stringify(getOrderDraft().getState().values) !== JSON.stringify(EMPTY_ORDER);
    if (inProgress) setConfirming(true);
    else start();
  };

  return (
    <>
      <Button variant="primary" onClick={click}>
        <PlusCircle aria-hidden className="size-5" />
        Nuevo pedido
      </Button>
      {confirming && (
        <Dialog variant="modal" title="¿Reemplazar el pedido a medio cargar?" onClose={() => setConfirming(false)}>
          <p className="mb-4 text-muted">
            Se borra lo que habías cargado en «Nuevo». Si intentaste guardarlo, revisá en Pedidos que no haya quedado cargado.
          </p>
          <div className="flex flex-wrap justify-end gap-3">
            <Button autoFocus onClick={() => setConfirming(false)}>No, volver</Button>
            <Button variant="danger" onClick={start}>Sí, reemplazar</Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
