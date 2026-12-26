import { useState, type FormEvent } from 'react';
import { PotImage } from '../shared/PotImage.tsx';
import { potImage } from '../shared/productArt.ts';
import { checkPrice } from '../../core/products/price.ts';
import type { AdminSize } from '../../core/products/products.ts';
import { Button } from '../shared/Button.tsx';
import { Field } from '../shared/Field.tsx';
import { StaleNotice } from '../shared/StaleNotice.tsx';
import { useEdit } from '../shared/useEdit.ts';
import { PriceConfirm, type PriceLine } from './PriceConfirm.tsx';
import { useProductMutation } from './useProducts.ts';

const PRICES = [['price_pickup', 'Retiro'], ['price_delivery', 'Delivery']] as const;

export function SizeCard({ size, canEdit }: { size: AdminSize; canEdit: boolean }) {
  const form = useEdit({ price_pickup: String(size.price_pickup), price_delivery: String(size.price_delivery) });
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [lines, setLines] = useState<(PriceLine & { column: string })[] | null>(null);
  const save = useProductMutation();

  const review = (event: FormEvent) => {
    event.preventDefault();
    const found: Record<string, string | undefined> = {};
    const next = PRICES.flatMap(([column, label]) => {
      if (!form.changed.includes(column)) return [];
      const { price, error } = checkPrice(form.values[column]);
      found[column] = error;
      const from = Number(form.base[column]);
      return price === undefined || price === from ? [] : [{ column, label: `${label} ${size.label}`, from, to: price }];
    });
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    // The same amount written differently is not a change.
    if (next.length === 0) return form.reset();
    setLines(next);
  };

  const confirm = () => {
    if (!lines) return;
    const expected = Object.fromEntries(lines.map((line) => [line.column, line.from]));
    const changes = Object.fromEntries(lines.map((line) => [line.column, line.to]));
    save.mutate({ table: 'sizes', id: size.id, expected, changes }, {
      onSuccess: form.reset,
      onSettled: () => setLines(null),
    });
  };

  return (
    <article className="panel flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <PotImage src={potImage('choco', size.id)} size={64} />
        <h3 className="min-w-0 text-lg font-bold">Pote {size.label}</h3>
      </div>
      <form noValidate onSubmit={review} className="flex flex-col gap-3">
        <fieldset disabled={save.isPending} className="grid grid-cols-2 gap-3">
          {PRICES.map(([column, label]) => (
            <Field key={column} label={`Precio ${label.toLowerCase()} ($)`} error={errors[column]}>
              {(aria) => (
                <input {...aria} inputMode="numeric" className="input" readOnly={!canEdit} value={form.values[column]}
                  onChange={(event) => form.set(column, event.target.value)} />
              )}
            </Field>
          ))}
        </fieldset>
        {form.stale.length > 0 && <StaleNotice onReload={form.reset} />}
        {canEdit && form.changed.length > 0 && <Button type="submit" variant="primary">Revisar precios {size.label}</Button>}
      </form>
      {lines && <PriceConfirm lines={lines} pending={save.isPending} onCancel={() => setLines(null)} onConfirm={confirm} />}
    </article>
  );
}
