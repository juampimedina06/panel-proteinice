import { describeEvent } from '../../core/orders/events.ts';
import { formatDateTime } from '../../core/orders/dates.ts';
import type { OrderEvent } from '../../core/orders/order.ts';
import { METHOD_LABEL, PAYMENT_LABEL, STATUS_CONFIG } from '../orders/statusConfig.ts';
import { useStaffList } from './useOrder.ts';

const LABELS = {
  status: Object.fromEntries(Object.entries(STATUS_CONFIG).map(([key, config]) => [key, config.label])),
  payment: PAYMENT_LABEL,
  method: METHOD_LABEL,
};

export function Timeline({ events }: { events: OrderEvent[] }) {
  const staff = useStaffList();
  const actor = (id: string | null) =>
    id === null ? 'Web' : (staff.data?.find((member) => member.user_id === id)?.full_name ?? 'Equipo');
  return (
    <section className="panel">
      <h3 className="mb-2 font-bold">Historial del pedido</h3>
      <ol className="flex flex-col gap-2">
        {events.map((event) => (
          <li key={event.id} className="border-l-2 border-line pl-3">
            <p>{describeEvent(event, LABELS)}</p>
            <p className="text-sm text-muted">{formatDateTime(event.created_at)} · {actor(event.actor)}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
