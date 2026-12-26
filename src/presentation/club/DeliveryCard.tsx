import { useState, type ReactNode } from 'react';
import { isOverdue, potsLabel, type ClubDelivery } from '../../core/club/club.ts';
import { formatDay } from '../../core/orders/dates.ts';
import { MutationError } from '../orderDetail/MutationError.tsx';
import { Button } from '../shared/Button.tsx';
import { DeliveryDialog } from './DeliveryDialogs.tsx';
import { useDeliveryMutation } from './useClub.ts';

const STATUS = { pending: 'Pendiente', delivered: 'Entregada', cancelled: 'Cancelada' } as const;

interface Props {
  delivery: ClubDelivery;
  today: string;
  sizeLabel: string;
  /** Who it is for, when the card is shown outside the order. */
  children?: ReactNode;
}

export function DeliveryCard({ delivery, today, sizeLabel, children }: Props) {
  const mutation = useDeliveryMutation(delivery.id);
  const [dialog, setDialog] = useState<'date' | 'note' | 'cancel' | null>(null);
  const { orders: order } = delivery.club_subscriptions;
  const name = `entrega ${delivery.sequence} de ${order.customer_name}, ${formatDay(delivery.scheduled_date)}`;
  const editable = delivery.status !== 'cancelled' && order.status !== 'cancelled';
  const open = (kind: 'date' | 'note' | 'cancel') => {
    mutation.reset();
    setDialog(kind);
  };

  return (
    <li className="panel flex flex-col gap-2">
      {children}
      <p>
        <strong>Entrega {delivery.sequence} · {formatDay(delivery.scheduled_date)}</strong>
        <span className="block">{potsLabel(delivery)} · {sizeLabel}</span>
        <span className={delivery.status === 'delivered' ? 'text-ok' : 'text-muted'}>{STATUS[delivery.status]}</span>
        {isOverdue(delivery, today) && <strong className="text-amber"> · Atrasada</strong>}
      </p>
      {delivery.note && <p className="rounded-lg bg-raised px-2 py-1 text-sm break-words">Nota: {delivery.note}</p>}
      {editable && (
        <div className="flex flex-wrap gap-2">
          {delivery.status === 'pending' ? (
            <Button variant="primary" pending={mutation.isPending && !dialog} aria-label={`Marcar entregada: ${name}`}
              onClick={() => mutation.mutate({ status: 'delivered' })}>Marcar entregada</Button>
          ) : (
            <Button pending={mutation.isPending && !dialog} aria-label={`Deshacer: ${name}`}
              onClick={() => mutation.mutate({ status: 'pending' })}>Deshacer entrega</Button>
          )}
          <Button disabled={mutation.isPending} aria-label={`Reprogramar: ${name}`} onClick={() => open('date')}>Reprogramar</Button>
          <Button variant="ghost" disabled={mutation.isPending} aria-label={`Nota: ${name}`} onClick={() => open('note')}>Nota</Button>
          {delivery.status === 'pending' && (
            <Button variant="danger" disabled={mutation.isPending} aria-label={`Cancelar: ${name}`} onClick={() => open('cancel')}>
              Cancelar
            </Button>
          )}
        </div>
      )}
      {!dialog && <MutationError error={mutation.error} />}
      {dialog && (
        <DeliveryDialog kind={dialog} date={delivery.scheduled_date} note={delivery.note ?? ''} mutation={mutation}
          title={dialog === 'date' ? 'Reprogramar entrega' : dialog === 'note' ? 'Nota de la entrega' : `¿Cancelar la ${name}?`}
          onClose={() => setDialog(null)} />
      )}
    </li>
  );
}
