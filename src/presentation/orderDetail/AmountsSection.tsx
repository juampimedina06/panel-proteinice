import { useState, type FormEvent } from 'react';
import { ERROR_MESSAGES } from '../../core/errors/errorMessages.ts';
import { parseAmount, pesos } from '../../core/money.ts';
import type { Order, OrderDetail } from '../../core/orders/order.ts';
import { useOrderMutation } from '../orders/useOrderMutation.ts';
import { Button } from '../shared/Button.tsx';
import { Field } from '../shared/Field.tsx';
import { MutationError } from './MutationError.tsx';
import { useDraft } from './useDraft.ts';

function AmountForm({ order, kind }: { order: Order; kind: 'shipping' | 'discount' }) {
  const current = kind === 'shipping' ? order.shipping_cost : order.discount;
  const { value: text, edit, sent } = useDraft(current === null ? '' : String(current));
  const [invalid, setInvalid] = useState<string>();
  const mutation = useOrderMutation(order.id);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const amount = parseAmount(text);
    setInvalid(amount === null ? ERROR_MESSAGES[kind === 'shipping' ? 'invalid_shipping' : 'invalid_discount'] : undefined);
    if (amount === null) return;
    mutation.mutate(kind === 'shipping' ? { type: 'shipping', cost: amount } : { type: 'discount', discount: amount }, {
      onSuccess: () => sent(String(amount)),
    });
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-2">
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <Field label={kind === 'shipping' ? 'Costo de envío' : 'Descuento'} error={invalid}>
            {(aria) => <input {...aria} inputMode="numeric" className="input" value={text} onChange={(event) => edit(event.target.value)} />}
          </Field>
        </div>
        <Button type="submit" pending={mutation.isPending}>Guardar</Button>
        {kind === 'shipping' && order.shipping_cost !== null && (
          <Button variant="ghost" disabled={mutation.isPending}
            onClick={() => mutation.mutate({ type: 'shipping', cost: null }, { onSuccess: () => sent('') })}>
            A coordinar
          </Button>
        )}
      </div>
      <MutationError error={mutation.error} />
    </form>
  );
}

export function shippingLabel(order: Pick<Order, 'shipping_cost'>): string {
  return order.shipping_cost === null ? 'A coordinar' : pesos(order.shipping_cost);
}

export function AmountsSection({ order }: { order: OrderDetail }) {
  const rows: [string, string][] = [['Subtotal', pesos(order.subtotal)]];
  if (order.delivery_mode === 'd') rows.push(['Envío', shippingLabel(order)]);
  if (order.discount > 0) rows.push(['Descuento', pesos(-order.discount)]);
  return (
    <section className="panel flex flex-col gap-3">
      <h3 className="font-bold">Productos</h3>
      <ul className="flex flex-col gap-1">
        {order.order_items.map((item) => (
          <li key={item.id} className="flex justify-between gap-3">
            <span className="min-w-0 break-words">
              <strong>{item.quantity} ×</strong> {item.name} <span className="text-muted">({item.detail})</span>
            </span>
            <span>{pesos(item.line_total)}</span>
          </li>
        ))}
      </ul>
      <dl className="border-t border-line pt-2">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between text-muted"><dt>{label}</dt><dd>{value}</dd></div>
        ))}
        <div className="flex justify-between text-xl font-bold"><dt>Total</dt><dd>{pesos(order.total)}</dd></div>
      </dl>
      {order.status !== 'cancelled' && (
        <details>
          <summary className="min-h-11 cursor-pointer py-2 font-semibold text-ice">Editar envío o descuento</summary>
          <div className="flex flex-col gap-3 pt-1">
            {order.delivery_mode === 'd' && <AmountForm order={order} kind="shipping" />}
            <AmountForm order={order} kind="discount" />
          </div>
        </details>
      )}
    </section>
  );
}
