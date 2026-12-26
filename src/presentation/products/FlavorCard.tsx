import { useState, type FormEvent } from 'react';
import { PotImage } from '../shared/PotImage.tsx';
import { potImage } from '../shared/productArt.ts';
import { textErrors, type AdminFlavor } from '../../core/products/products.ts';
import { Button } from '../shared/Button.tsx';
import { StaleNotice } from '../shared/StaleNotice.tsx';
import { useEdit } from '../shared/useEdit.ts';
import { AvailabilitySwitch } from './AvailabilitySwitch.tsx';
import { TextFields } from './TextFields.tsx';
import { useProductMutation } from './useProducts.ts';

export function FlavorCard({ flavor, canEdit }: { flavor: AdminFlavor; canEdit: boolean }) {
  const form = useEdit({ name: flavor.name, description: flavor.description });
  const [errors, setErrors] = useState<ReturnType<typeof textErrors>>({});
  const save = useProductMutation();
  const toggle = useProductMutation();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = textErrors(form.values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const expected = Object.fromEntries(form.changed.map((key) => [key, form.base[key]]));
    const changes = Object.fromEntries(form.changed.map((key) => [key, form.values[key].trim()]));
    save.mutate({ table: 'flavors', id: flavor.id, expected, changes }, { onSuccess: form.reset });
  };

  return (
    <article className="panel flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <PotImage src={potImage(flavor.id)} size={64} />
        <h3 className="min-w-0 text-lg font-bold">{flavor.name}</h3>
      </div>
      <AvailabilitySwitch name={flavor.name} available={flavor.available} canEdit={canEdit} pending={toggle.isPending}
        onToggle={() => toggle.mutate({
          table: 'flavors', id: flavor.id, expected: { available: flavor.available }, changes: { available: !flavor.available },
        })} />
      <form noValidate onSubmit={submit} className="flex flex-col gap-3">
        <fieldset disabled={save.isPending} className="flex flex-col gap-3">
          <TextFields values={form.values} errors={errors} readOnly={!canEdit} onChange={form.set} />
        </fieldset>
        {form.stale.length > 0 && <StaleNotice onReload={form.reset} />}
        {canEdit && form.changed.length > 0 && (
          <Button type="submit" variant="primary" pending={save.isPending}>Guardar {flavor.name}</Button>
        )}
      </form>
    </article>
  );
}
