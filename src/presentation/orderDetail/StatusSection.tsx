import { useState } from 'react';
import { Ban, Check, Undo2 } from 'lucide-react';
import type { Order } from '../../core/orders/order.ts';
import { TRANSITIONS } from '../../core/orders/status.ts';
import { STATUS_CONFIG } from '../orders/statusConfig.ts';
import type { useOrderMutation } from '../orders/useOrderMutation.ts';
import { Button } from '../shared/Button.tsx';
import { Dialog } from '../shared/Dialog.tsx';

interface Props {
  order: Order;
  mutation: ReturnType<typeof useOrderMutation>;
}

const STEPS = ['new', 'preparing', 'ready', 'delivered'] as const;

/** Where the order is on its way to the customer, plus the one step back that is allowed. */
export function StatusProgress({ order, mutation }: Props) {
  const { back } = TRANSITIONS[order.status];
  const reached = STEPS.indexOf(order.status as (typeof STEPS)[number]);

  if (order.status === 'cancelled') {
    return (
      <p data-tone="danger" className="notice items-center font-bold text-danger">
        <Ban aria-hidden className="size-6 shrink-0" />
        Este pedido está cancelado.
      </p>
    );
  }

  return (
    <section aria-label="Progreso del pedido" className="panel flex flex-col gap-2 px-2 py-3">
      <ol className="grid grid-cols-4">
        {STEPS.map((status, index) => {
          const { label, icon: Icon } = STATUS_CONFIG[status];
          const done = index < reached;
          const current = index === reached;
          return (
            <li key={status} data-status={status} aria-current={current ? 'step' : undefined}
              className="relative flex flex-col items-center gap-1.5 text-center text-sm">
              {index > 0 && (
                <span aria-hidden className={`absolute top-5 right-1/2 h-1 w-full -translate-y-1/2 ${index <= reached ? 'bg-ok' : 'bg-line'}`} />
              )}
              <span aria-hidden className={`relative z-10 grid size-10 place-items-center rounded-full border-2 ${
                current ? 'border-(--tone) bg-(--tone) text-navy shadow-card' : done ? 'border-ok bg-panel text-ok' : 'border-line bg-sunken text-muted'
              }`}>
                {done ? <Check className="size-5" /> : <Icon className="size-5" />}
              </span>
              <span className={current ? 'font-bold' : 'text-muted'}>{label}</span>
              {done && <span className="sr-only">, hecho</span>}
            </li>
          );
        })}
      </ol>
      {back && (
        <Button variant="ghost" className="self-center" disabled={mutation.isPending}
          onClick={() => mutation.mutate({ type: 'status', status: back })}>
          <Undo2 aria-hidden className="size-4" />
          Volver a {STATUS_CONFIG[back].label.toLowerCase()}
        </Button>
      )}
    </section>
  );
}

/** Kept at the end and apart from the everyday actions: it cannot be undone. */
export function CancelOrder({ order, mutation }: Props) {
  const [confirming, setConfirming] = useState(false);
  if (!TRANSITIONS[order.status].canCancel) return null;

  return (
    <section aria-label="Cancelar" className="mt-4 flex justify-center border-t border-line pt-5">
      <Button variant="danger" disabled={mutation.isPending} onClick={() => setConfirming(true)}>
        <Ban aria-hidden className="size-4" />
        Cancelar pedido
      </Button>
      {confirming && (
        <Dialog variant="modal" title={`¿Cancelar el pedido #${order.number}?`} onClose={() => setConfirming(false)}>
          <p className="mb-4 text-muted">
            No se puede deshacer. El stock reservado vuelve y se anulan las entregas pendientes del Club.
          </p>
          <div className="flex flex-wrap justify-end gap-3">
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
