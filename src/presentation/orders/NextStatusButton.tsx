import { useState } from 'react';
import { pesos } from '../../core/money.ts';
import type { Order } from '../../core/orders/order.ts';
import { TRANSITIONS } from '../../core/orders/status.ts';
import { Button } from '../shared/Button.tsx';
import { Dialog } from '../shared/Dialog.tsx';
import { ADVANCE_ACTION } from './statusConfig.ts';
import type { useOrderMutation } from './useOrderMutation.ts';

interface Props {
  order: Order;
  mutation: ReturnType<typeof useOrderMutation>;
  className?: string;
}

/** Moves an order forward. Delivering is final, so it asks for confirmation first. */
export function NextStatusButton({ order, mutation, className }: Props) {
  const [confirming, setConfirming] = useState(false);
  const { next } = TRANSITIONS[order.status];
  if (!next) return null;
  const action = ADVANCE_ACTION[next];
  const advance = () => mutation.mutate({ type: 'status', status: next }, { onSettled: () => setConfirming(false) });

  return (
    <>
      <Button variant="primary" className={className} pending={mutation.isPending}
        aria-label={`${action}: pedido ${order.number}`}
        onClick={next === 'delivered' ? () => setConfirming(true) : advance}>
        {action}
      </Button>
      {confirming && (
        <Dialog variant="modal" title={`¿Entregaste el pedido #${order.number}?`} onClose={() => setConfirming(false)}>
          <p className="mb-4 text-muted">No se puede deshacer.</p>
          {order.payment_status === 'pending' && (
            <p data-tone="warn" className="notice mb-4 font-bold text-amber">Todavía figura sin cobrar: {pesos(order.total)}.</p>
          )}
          <div className="flex flex-wrap justify-end gap-3">
            <Button autoFocus onClick={() => setConfirming(false)}>No, volver</Button>
            <Button variant="primary" pending={mutation.isPending} onClick={advance}>Sí, entregado</Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
