import { CircleCheck, CircleEllipsis, Clock } from 'lucide-react';
import { BankIcon, CashIcon } from '../shared/PixelIcons.tsx';
import { PAYMENT_METHODS, type Order } from '../../core/orders/order.ts';
import { METHOD_LABEL, PAYMENT_LABEL } from '../orders/statusConfig.ts';
import { useOrderMutation } from '../orders/useOrderMutation.ts';
import { Button } from '../shared/Button.tsx';
import { MutationError } from './MutationError.tsx';

const METHOD_ICON = { cash: CashIcon, transfer: BankIcon, other: CircleEllipsis } as const;

export function PaymentSection({ order }: { order: Order }) {
  const mutation = useOrderMutation(order.id);
  const paid = order.payment_status === 'paid';
  const StateIcon = paid ? CircleCheck : Clock;
  return (
    <section className="panel flex flex-col gap-3">
      <h3 data-tone={paid ? 'ok' : 'warn'} className={`notice items-center text-lg font-bold ${paid ? '' : 'border-dashed!'}`}>
        <StateIcon aria-hidden className="size-7 shrink-0 text-(--tone)" />
        <span>
          Pago:{' '}
          <span className="text-(--tone)">
            {PAYMENT_LABEL[order.payment_status]}
            {paid && order.payment_method && ` (${METHOD_LABEL[order.payment_method]})`}
          </span>
        </span>
      </h3>
      <p className="text-sm font-semibold text-muted">{paid ? 'Cambiar el medio de pago:' : 'Marcar como pagado con:'}</p>
      <div className="grid grid-cols-3 gap-2">
        {PAYMENT_METHODS.map((method) => {
          const Icon = METHOD_ICON[method];
          const chosen = paid && order.payment_method === method;
          return (
            <Button key={method} aria-pressed={chosen} disabled={mutation.isPending}
              className={`min-h-18 flex-col gap-1! px-1! text-sm ${chosen ? 'border-ok! text-ok!' : ''}`}
              onClick={() => mutation.mutate({ type: 'payment', status: 'paid', method })}>
              <Icon aria-hidden className="size-6" />
              {METHOD_LABEL[method]}
            </Button>
          );
        })}
      </div>
      {paid && (
        <Button variant="ghost" className="self-start" disabled={mutation.isPending}
          onClick={() => mutation.mutate({ type: 'payment', status: 'pending', method: null })}>
          Marcar como no pagado
        </Button>
      )}
      <MutationError error={mutation.error} />
    </section>
  );
}
