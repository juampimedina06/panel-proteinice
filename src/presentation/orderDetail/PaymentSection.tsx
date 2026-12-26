import { PAYMENT_METHODS, type Order } from '../../core/orders/order.ts';
import { METHOD_LABEL, PAYMENT_LABEL } from '../orders/statusConfig.ts';
import { useOrderMutation } from '../orders/useOrderMutation.ts';
import { Button } from '../shared/Button.tsx';
import { MutationError } from './MutationError.tsx';

export function PaymentSection({ order }: { order: Order }) {
  const mutation = useOrderMutation(order.id);
  const paid = order.payment_status === 'paid';
  return (
    <section className="panel flex flex-col gap-2">
      <h3 className="font-bold">
        Pago:{' '}
        <span className={paid ? 'text-ok' : 'text-amber'}>
          {PAYMENT_LABEL[order.payment_status]}
          {paid && order.payment_method && ` (${METHOD_LABEL[order.payment_method]})`}
        </span>
      </h3>
      <p className="text-sm text-muted">{paid ? 'Cambiar el medio de pago:' : 'Marcar como pagado con:'}</p>
      <div className="flex flex-wrap gap-2">
        {PAYMENT_METHODS.map((method) => (
          <Button key={method} aria-pressed={paid && order.payment_method === method} disabled={mutation.isPending}
            className={paid && order.payment_method === method ? 'border-ok text-ok' : ''}
            onClick={() => mutation.mutate({ type: 'payment', status: 'paid', method })}>
            {METHOD_LABEL[method]}
          </Button>
        ))}
        {paid && (
          <Button variant="ghost" disabled={mutation.isPending}
            onClick={() => mutation.mutate({ type: 'payment', status: 'pending', method: null })}>
            Marcar como no pagado
          </Button>
        )}
      </div>
      <MutationError error={mutation.error} />
    </section>
  );
}
