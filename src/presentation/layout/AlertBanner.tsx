import { BellRing } from 'lucide-react';
import { Link } from 'react-router';
import { useLiveOrders } from '../live/LiveOrdersProvider.tsx';
import { Button } from '../shared/Button.tsx';

export function AlertBanner() {
  const { pending, acknowledge, soundOn } = useLiveOrders();
  if (pending.length === 0) return null;
  return (
    <div role="status" data-tone="warn" className="notice enter mb-4 flex-wrap items-center shadow-card">
      <BellRing aria-hidden className="size-7 animate-pulse text-amber" />
      <p className="min-w-48 flex-1 font-bold">
        {pending.length === 1 ? '1 pedido web sin atender' : `${pending.length} pedidos web sin atender`}
      </p>
      <Link to="/pedidos?tab=new" className="inline-flex min-h-11 items-center font-semibold text-ice underline">Ver nuevos</Link>
      <Button variant="primary" onClick={() => acknowledge(pending)}>{soundOn ? 'Silenciar aviso' : 'Marcar como visto'}</Button>
    </div>
  );
}
