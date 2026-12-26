import { useState, type FormEvent } from 'react';
import { LineThumb } from '../shared/PotImage.tsx';
import { comboImages } from '../shared/productArt.ts';
import { checkPrice } from '../../core/products/price.ts';
import { textErrors, type AdminCombo } from '../../core/products/products.ts';
import { Button } from '../shared/Button.tsx';
import { Field } from '../shared/Field.tsx';
import { StaleNotice } from '../shared/StaleNotice.tsx';
import { useEdit } from '../shared/useEdit.ts';
import { AvailabilitySwitch } from './AvailabilitySwitch.tsx';
import { PriceConfirm } from './PriceConfirm.tsx';
import { TextFields } from './TextFields.tsx';
import { useProductMutation } from './useProducts.ts';

export function ComboCard({ combo, canEdit }: { combo: AdminCombo; canEdit: boolean }) {
  const form = useEdit({ name: combo.name, description: combo.description, price: String(combo.price) });
  const [errors, setErrors] = useState<ReturnType<typeof textErrors> & { price?: string }>({});
  const [newPrice, setNewPrice] = useState<number | null>(null);
  const save = useProductMutation();
  const toggle = useProductMutation();

  const send = () => {
    const expected: Record<string, string | number> = {};
    const changes: Record<string, string | number> = {};
    for (const key of form.changed) {
      expected[key] = key === 'price' ? Number(form.base.price) : form.base[key];
      changes[key] = key === 'price' ? checkPrice(form.values.price).price! : form.values[key].trim();
    }
    save.mutate({ table: 'combos', id: combo.id, expected, changes }, {
      onSuccess: form.reset,
      onSettled: () => setNewPrice(null),
    });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const priced = form.changed.includes('price') ? checkPrice(form.values.price) : null;
    const found = { ...textErrors(form.values), ...(priced?.error && { price: priced.error }) };
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    if (priced?.price !== undefined && priced.price !== Number(form.base.price)) setNewPrice(priced.price);
    else send();
  };

  return (
    <article className="panel flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <LineThumb images={comboImages(combo.id)} size={64} />
        <h3 className="min-w-0 text-lg font-bold">{combo.name}</h3>
      </div>
      <AvailabilitySwitch name={combo.name} available={combo.available} canEdit={canEdit} pending={toggle.isPending}
        onToggle={() => toggle.mutate({
          table: 'combos', id: combo.id, expected: { available: combo.available }, changes: { available: !combo.available },
        })} />
      <form noValidate onSubmit={submit} className="flex flex-col gap-3">
        <fieldset disabled={save.isPending} className="flex flex-col gap-3">
          <TextFields values={form.values} errors={errors} readOnly={!canEdit} onChange={form.set} />
          <Field label="Precio ($)" error={errors.price}>
            {(aria) => (
              <input {...aria} inputMode="numeric" className="input" readOnly={!canEdit} value={form.values.price}
                onChange={(event) => form.set('price', event.target.value)} />
            )}
          </Field>
        </fieldset>
        {form.stale.length > 0 && <StaleNotice onReload={form.reset} />}
        {canEdit && form.changed.length > 0 && (
          <Button type="submit" variant="primary" pending={save.isPending}>Guardar {combo.name}</Button>
        )}
      </form>
      {newPrice !== null && (
        <PriceConfirm lines={[{ label: combo.name, from: Number(form.base.price), to: newPrice }]} pending={save.isPending}
          onCancel={() => setNewPrice(null)} onConfirm={send} />
      )}
    </article>
  );
}
