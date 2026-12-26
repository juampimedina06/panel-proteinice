import { useEffect } from 'react';
import { Printer } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { elapsed, formatDateTime } from '../../core/orders/dates.ts';
import { AlertBanner } from '../layout/AlertBanner.tsx';
import { useLiveOrders } from '../live/LiveOrdersProvider.tsx';
import { MODE_LABEL } from '../orders/statusConfig.ts';
import { StatusBadge } from '../orders/StatusBadge.tsx';
import { Button } from '../shared/Button.tsx';
import { Dialog } from '../shared/Dialog.tsx';
import { Empty, ErrorState, Loading } from '../shared/States.tsx';
import { useNow } from '../shared/useNow.ts';
import { AmountsSection } from './AmountsSection.tsx';
import { ClubSection } from './ClubSection.tsx';
import { CustomerSection } from './CustomerSection.tsx';
import { NoteSection } from './NoteSection.tsx';
import { PaymentSection } from './PaymentSection.tsx';
import { StatusSection } from './StatusSection.tsx';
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

  // Opening an order counts as attending it.
  useEffect(() => {
    if (pending.includes(orderId)) acknowledge([orderId]);
  }, [pending, orderId, acknowledge]);

  const close = () =>
    void navigate({ pathname: location.pathname.slice(0, location.pathname.lastIndexOf('/')), search: location.search });

  return (
    <Dialog variant="drawer" title={order ? `Pedido #${order.number}` : 'Pedido'} onClose={close}>
      <AlertBanner />
      {query.isError && <ErrorState error={query.error} onRetry={() => void query.refetch()} />}
      {query.isPending && !query.isError && <Loading />}
      {order === null && <Empty>No encontramos ese pedido.</Empty>}
      {order && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={order.status} />
            <span className="font-bold">{MODE_LABEL[order.delivery_mode]}</span>
            <span className="text-sm text-muted">
              {formatDateTime(order.created_at)} · {elapsed(order.created_at, now)} · {order.source === 'web' ? 'Web' : 'Manual'}
            </span>
          </div>
          <StatusSection order={order} />
          <CustomerSection order={order} />
          <ClubSection orderId={order.id} />
          <AmountsSection order={order} />
          <PaymentSection order={order} />
          <NoteSection order={order} />
          <Timeline events={order.order_events} />
          <Button onClick={() => window.print()}>
            <Printer aria-hidden className="size-5" />
            Imprimir ticket
          </Button>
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
