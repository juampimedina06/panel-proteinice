import { FALLBACK_POLL_MS } from '../../core/orders/polling.ts';
import { useLiveOrders } from '../live/LiveOrdersProvider.tsx';
import type { Connection } from '../live/useRealtimeOrders.ts';

const CONNECTION: Record<Connection, { label: string; dot: string }> = {
  live: { label: 'En vivo', dot: 'bg-ok' },
  connecting: { label: 'Conectando…', dot: 'bg-amber' },
  polling: { label: `Actualizando cada ${FALLBACK_POLL_MS / 1000} s`, dot: 'bg-amber' },
  offline: { label: 'Sin conexión', dot: 'bg-danger' },
};

export function ConnectionIndicator() {
  const { connection, active } = useLiveOrders();
  const state = active.isError && connection !== 'offline' ? { label: 'Error al actualizar', dot: 'bg-danger' } : CONNECTION[connection];
  return (
    <p role="status" className="flex items-center gap-2 px-2 text-sm font-semibold text-muted">
      <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${state.dot}`} />
      {state.label}
    </p>
  );
}
