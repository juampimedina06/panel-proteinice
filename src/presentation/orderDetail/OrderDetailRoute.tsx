import { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { DoorIcon, ScooterIcon } from '../shared/PixelIcons.tsx';
import { useLocation, useNavigate, useParams } from 'react-router';
import { elapsed, formatDateTime } from '../../core/orders/dates.ts';
import { AlertBanner } from '../layout/AlertBanner.tsx';
import { useLiveOrders } from '../live/LiveOrdersProvider.tsx';
import { TRANSITIONS } from '../../core/orders/status.ts';
import { NextStatusButton } from '../orders/NextStatusButton.tsx';
import { MODE_LABEL } from '../orders/statusConfig.ts';
import { useOrderMutation } from '../orders/useOrderMutation.ts';
import { StatusBadge } from '../orders/StatusBadge.tsx';
import { Button } from '../shared/Button.tsx';
import { Dialog } from '../shared/Dialog.tsx';
import { loadError } from '../shared/loadError.ts';
import { DetailBones } from '../shared/screenSkeletons.tsx';
import { SkeletonRegion } from '../shared/Skeleton.tsx';
import { Empty, ErrorState } from '../shared/States.tsx';
import { useNow } from '../shared/useNow.ts';
import { AmountsSection } from './AmountsSection.tsx';
import { ClubSection } from './ClubSection.tsx';
import { CustomerSection } from './CustomerSection.tsx';
import { NoteSection } from './NoteSection.tsx';
import { PaymentSection } from './PaymentSection.tsx';
import { MutationError } from './MutationError.tsx';
import { CancelOrder, StatusProgress } from './StatusSection.tsx';
import { Ticket } from './Ticket.tsx';
import { Timeline } from './Timeline.tsx';
import { useOrder } from './useOrder.ts';

function OrderDetailDrawer({ orderId }: { orderId: string }) {
  const navigate = useNavigate();
  const location = useLocation();
  const query = useOrder(orderId);
  const { pending, acknowledge } = useLiveOrders();
  const now = useNow();
  const order = query.data;
  // Opened by its own address there is no list to come from, so it takes the whole screen.
  const [direct] = useState(() => location.key === 'default');
  const error = loadError(query);
  // One mutation for every status change, so they cannot overlap.
  const mutation = useOrderMutation(orderId);

  // Opening an order counts as attending it.
  useEffect(() => {
    if (pending.includes(orderId)) acknowledge([orderId]);
  }, [pending, orderId, acknowledge]);

  const close = () =>
    void navigate({ pathname: location.pathname.slice(0, location.pathname.lastIndexOf('/')), search: location.search });

  return (
    <Dialog variant={direct ? 'full' : 'drawer'} title={order ? `Pedido #${order.number}` : 'Pedido'} onClose={close}
      footer={order && (TRANSITIONS[order.status].next || mutation.error) ? (
        <div className="flex flex-col gap-2">
          <NextStatusButton order={order} mutation={mutation} className="btn-lg" />
          <MutationError error={mutation.error} />
        </div>
      ) : undefined}>
      <AlertBanner />
      {error !== null && <div className="mb-3"><ErrorState error={error} onRetry={() => void query.refetch()} /></div>}
      {query.isPending && error === null && <SkeletonRegion label="Cargando pedido…"><DetailBones /></SkeletonRegion>}
      {order === null && <Empty>No encontramos ese pedido.</Empty>}
      {order && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={order.status} />
            <span data-tone="info" className="chip">
              {order.delivery_mode === 'd' ? <ScooterIcon className="size-4" /> : <DoorIcon className="size-4" />}
              {MODE_LABEL[order.delivery_mode]}
            </span>
            <span className="text-sm text-muted">
              {formatDateTime(order.created_at)} · {elapsed(order.created_at, now)} · {order.source === 'web' ? 'Web' : 'Manual'}
            </span>
          </div>
          <StatusProgress order={order} mutation={mutation} />
          <div className="grid items-start gap-4 @3xl:grid-cols-2 @6xl:grid-cols-3">
          <div className="flex min-w-0 flex-col gap-4">
          <CustomerSection order={order} />
          <ClubSection orderId={order.id} expected={order.order_items.some((item) => item.cart_key.startsWith('c|club|'))} />
          </div>
          <div className="flex min-w-0 flex-col gap-4">
          <AmountsSection order={order} />
          <PaymentSection order={order} />
          </div>
          <div className="flex min-w-0 flex-col gap-4 @3xl:col-span-2 @6xl:col-span-1">
          <NoteSection order={order} />
          <Timeline events={order.order_events} />
          <Button onClick={() => window.print()}>
            <Printer aria-hidden className="size-5" />
            Imprimir ticket
          </Button>
          <CancelOrder order={order} mutation={mutation} />
          </div>
          </div>
          <Ticket order={order} />
        </div>
      )}
    </Dialog>
  );
}

export function OrderDetailRoute() {
  const { orderId = '' } = useParams();
  // The key resets drafts and errors when jumping between orders.
  return <OrderDetailDrawer key={orderId} orderId={orderId} />;
}
