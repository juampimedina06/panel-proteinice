import { useState } from 'react';
import type { Order } from '../../core/orders/order.ts';
import { TRANSITIONS } from '../../core/orders/status.ts';
import { STATUS_CONFIG } from '../orders/statusConfig.ts';
import { useOrderMutation } from '../orders/useOrderMutation.ts';
import { Button } from '../shared/Button.tsx';
import { Dialog } from '../shared/Dialog.tsx';
import { MutationError } from './MutationError.tsx';

export function StatusSection({ order }: { order: Order }) {
  const mutation = useOrderMutation(order.id);
  const [confirming, setConfirming] = useState(false);
  const { next, back, canCancel } = TRANSITIONS[order.status];
  if (!next && !back && !canCancel) return null;

  return (
    <section aria-label="Cambiar estado" className="flex flex-col gap-2">
      {next && (
        <Button variant="primary" pending={mutation.isPending} onClick={() => mutation.mutate({ type: 'status', status: next })}>
          {STATUS_CONFIG[next].action}
        </Button>
      )}
      <div className="flex flex-wrap justify-between gap-2">
        {back && (
          <Button variant="ghost" disabled={mutation.isPending} onClick={() => mutation.mutate({ type: 'status', status: back })}>
            Volver a {STATUS_CONFIG[back].label.toLowerCase()}
          </Button>
        )}
        {canCancel && (
          <Button variant="danger" className="ml-auto" disabled={mutation.isPending} onClick={() => setConfirming(true)}>
            Cancelar pedido
          </Button>
        )}
      </div>
      <MutationError error={mutation.error} />
      {confirming && (
        <Dialog variant="modal" title={`¿Cancelar el pedido #${order.number}?`} onClose={() => setConfirming(false)}>
          <p className="mb-4 text-muted">
            No se puede deshacer. El stock reservado vuelve y se anulan las entregas pendientes del Club.
          </p>
          <div className="flex justify-end gap-2">
            <Button autoFocus onClick={() => setConfirming(false)}>No, volver</Button>
            <Button variant="danger" pending={mutation.isPending}
              onClick={() => mutation.mutate({ type: 'status', status: 'cancelled' }, { onSettled: () => setConfirming(false) })}>
              Sí, cancelar
            </Button>
          </div>
        </Dialog>
      )}
    </section>
  );
}
