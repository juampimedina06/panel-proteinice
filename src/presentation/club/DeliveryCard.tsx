import { useState, type ReactNode } from 'react';
import { Ban, CircleCheck, Clock, StickyNote, TriangleAlert } from 'lucide-react';
import { isOverdue, potsLabel, type ClubDelivery } from '../../core/club/club.ts';
import { formatDay } from '../../core/orders/dates.ts';
import { MutationError } from '../orderDetail/MutationError.tsx';
import { Button } from '../shared/Button.tsx';
import { potImage } from '../shared/productArt.ts';
import { LineThumb } from '../shared/PotImage.tsx';
import { DeliveryDialog } from './DeliveryDialogs.tsx';
import { useDeliveryMutation } from './useClub.ts';

const STATUS = {
  pending: { label: 'Pendiente', tone: 'info', icon: Clock },
  delivered: { label: 'Entregada', tone: 'ok', icon: CircleCheck },
  cancelled: { label: 'Cancelada', tone: 'danger', icon: Ban },
} as const;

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
  const { label, tone, icon: StatusIcon } = STATUS[delivery.status];
  const late = isOverdue(delivery, today);
  const pots = [delivery.chocolate_pots > 0 && 'choco', delivery.cookies_pots > 0 && 'cookies'].filter((id) => id !== false);
  const open = (kind: 'date' | 'note' | 'cancel') => {
    mutation.reset();
    setDialog(kind);
  };

  return (
    <li className={`panel flex flex-col gap-3 ${late ? 'border-2 border-amber!' : ''}`}>
      {children}
      <div className="sunken flex items-center gap-3 p-3">
        <LineThumb images={pots.map((id) => potImage(id, delivery.club_subscriptions.size_id))} size={52} />
        <p className="min-w-0">
          <strong className="font-display block text-lg">Entrega {delivery.sequence} · {formatDay(delivery.scheduled_date)}</strong>
          <span className="block text-sm">{potsLabel(delivery)} · {sizeLabel}</span>
        </p>
      </div>
      <p className="flex flex-wrap gap-2">
        <span data-tone={tone} className="chip">
          <StatusIcon aria-hidden className="size-4" />
          {label}
        </span>
        {late && (
          <span data-tone="warn" className="chip bg-amber! text-navy!">
            <TriangleAlert aria-hidden className="size-4" />
            Atrasada
          </span>
        )}
      </p>
      {delivery.note && (
        <p data-tone="info" className="notice gap-2 px-3 py-2 text-sm break-words">
          <StickyNote aria-hidden className="mt-0.5 size-4 shrink-0 text-ice" />
          <span className="min-w-0">Nota: {delivery.note}</span>
        </p>
      )}
      {editable && (
        <div className="mt-auto flex flex-wrap gap-2">
          {delivery.status === 'pending' ? (
            <Button variant="primary" className="btn-lg" pending={mutation.isPending && !dialog} aria-label={`Marcar entregada: ${name}`}
              onClick={() => mutation.mutate({ status: 'delivered' })}>Marcar entregada</Button>
          ) : (
            <Button pending={mutation.isPending && !dialog} aria-label={`Deshacer: ${name}`}
              onClick={() => mutation.mutate({ status: 'pending' })}>Deshacer entrega</Button>
          )}
          <Button disabled={mutation.isPending} aria-label={`Reprogramar: ${name}`} onClick={() => open('date')}>Reprogramar</Button>
          <Button variant="ghost" disabled={mutation.isPending} aria-label={`Nota: ${name}`} onClick={() => open('note')}>Nota</Button>
          {delivery.status === 'pending' && (
            <Button variant="danger" className="ml-auto" disabled={mutation.isPending} aria-label={`Cancelar: ${name}`} onClick={() => open('cancel')}>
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
