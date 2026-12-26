import { Dot } from 'lucide-react';
import { describeEvent } from '../../core/orders/events.ts';
import { formatDateTime } from '../../core/orders/dates.ts';
import type { OrderEvent, OrderStatus } from '../../core/orders/order.ts';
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
      <h3 className="mb-3 text-lg font-bold">Historial del pedido</h3>
      <ol className="flex flex-col">
        {events.map((event) => {
          const status = event.type === 'status' ? STATUS_CONFIG[event.data.to as OrderStatus] : undefined;
          const Icon = status?.icon ?? Dot;
          return (
            <li key={event.id} data-status={status ? String(event.data.to) : undefined} className="group relative flex gap-3 pb-3 last:pb-0">
              <span aria-hidden className="absolute top-8 bottom-0 left-4 w-0.5 bg-line group-last:hidden" />
              <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full border border-(--tone,var(--color-line-strong)) bg-sunken text-(--tone,var(--color-muted))">
                <Icon className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="font-semibold">{describeEvent(event, LABELS)}</p>
                <p className="text-sm text-muted">{formatDateTime(event.created_at)} · {actor(event.actor)}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
