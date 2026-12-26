import type { BrokenOrder } from '../../core/orders/order.ts';
import { STATUS_CONFIG } from './statusConfig.ts';

export function BrokenOrders({ orders }: { orders: readonly BrokenOrder[] }) {
  if (orders.length === 0) return null;
  return (
    <div role="alert" className="panel mb-3 flex flex-col gap-1 border-danger/60">
      <p className="font-bold text-danger">Hay pedidos con datos que no se pueden mostrar. Revisalos en Supabase.</p>
      <ul>
        {orders.map((order) => (
          <li key={order.id}>
            {order.number === null ? 'Pedido sin número' : `Pedido #${order.number}`} · {order.customer_name} ·{' '}
            {STATUS_CONFIG[order.status].label}
          </li>
        ))}
      </ul>
    </div>
  );
}
