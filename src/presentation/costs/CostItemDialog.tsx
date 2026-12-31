import { useState, type FormEvent } from 'react';
import {
  checkCostItem, quantityText, UNITS, UNIT_LABEL, type CostItem, type CostItemForm, type Unit,
} from '../../core/costs/costs.ts';
import type { AdminFlavor, AdminSize } from '../../core/products/products.ts';
import { MutationError } from '../orderDetail/MutationError.tsx';
import { Button } from '../shared/Button.tsx';
import { Dialog } from '../shared/Dialog.tsx';
import { Field } from '../shared/Field.tsx';
import { useCostItemSave } from './useCosts.ts';

interface Props {
  /** Null to add one. */
  item: CostItem | null;
  flavors: AdminFlavor[];
  sizes: AdminSize[];
  onClose: () => void;
}

const initial = (item: CostItem | null): CostItemForm => ({
  name: item?.name ?? '',
  flavorId: item?.flavor_id ?? '',
  price: item ? String(item.purchase_price) : '',
  quantity: item ? quantityText(item.purchase_quantity) : '',
  unit: item?.unit ?? 'g',
  quantityQ: item ? quantityText(item.quantity_q) : '',
  quantityM: item ? quantityText(item.quantity_m) : '',
});

export function CostItemDialog({ item, flavors, sizes, onClose }: Props) {
  const [form, setForm] = useState(() => initial(item));
  const [errors, setErrors] = useState<Partial<Record<keyof CostItemForm, string>>>({});
  const save = useCostItemSave();
  const set = <K extends keyof CostItemForm>(key: K, value: CostItemForm[K]) => {
    // Resetting a save in flight would enable the button again and could add the same row twice.
    if (save.isPending) return;
    setForm((current) => ({ ...current, [key]: value }));
    save.reset();
  };
  const label = (id: 'q' | 'm') => sizes.find((size) => size.id === id)?.label ?? (id === 'q' ? '1/4 kg' : '1/2 kg');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (save.isPending) return;
    const checked = checkCostItem(form, item?.id ?? null);
    setErrors(checked.errors ?? {});
    if (checked.input) save.mutate(checked.input, { onSuccess: onClose });
  };

  const text = (key: 'name' | 'price' | 'quantity' | 'quantityQ' | 'quantityM', caption: string,
    inputMode: 'text' | 'numeric' | 'decimal', hint?: string) => (
    <Field label={caption} error={errors[key]} {...(hint && { hint })}>
      {(aria) => (
        <input {...aria} className="input" inputMode={inputMode} autoComplete="off" value={form[key]}
          {...(key === 'name' && { maxLength: 80, placeholder: 'Leche, pote, stevia…' })}
          onChange={(event) => set(key, event.target.value)} />
      )}
    </Field>
  );

  return (
    <Dialog variant="modal" title={item ? `Editar ${item.name}` : 'Agregar ingrediente o insumo'} onClose={onClose}>
      <form noValidate onSubmit={submit} className="flex flex-col gap-3">
        {text('name', '¿Qué es?', 'text')}
        <Field label="¿Para qué sabor?">
          {(aria) => (
            <select {...aria} className="input" value={form.flavorId} onChange={(event) => set('flavorId', event.target.value)}>
              <option value="">Todos los sabores</option>
              {flavors.map((flavor) => <option key={flavor.id} value={flavor.id}>{flavor.name}</option>)}
            </select>
          )}
        </Field>
        {text('price', '¿Cuánto pagaste? ($)', 'numeric')}
        <div className="grid grid-cols-2 items-start gap-3">
          {text('quantity', '¿Cuánto trae?', 'decimal')}
          <Field label="Medida">
            {(aria) => (
              <select {...aria} className="input" value={form.unit} onChange={(event) => set('unit', event.target.value as Unit)}>
                {UNITS.map((unit) => <option key={unit} value={unit}>{UNIT_LABEL[unit]}</option>)}
              </select>
            )}
          </Field>
        </div>
        {text('quantityQ', `¿Cuánto usás en un pote de ${label('q')}?`, 'decimal', `En ${UNIT_LABEL[form.unit]}. Vacío si no lo usa.`)}
        {text('quantityM', `¿Cuánto usás en un pote de ${label('m')}?`, 'decimal', `En ${UNIT_LABEL[form.unit]}. Vacío si no lo usa.`)}
        <MutationError error={save.error} />
        <div className="flex flex-wrap justify-end gap-3">
          <Button onClick={onClose}>Cancelar</Button>
          <Button type="submit" variant="primary" pending={save.isPending}>Guardar</Button>
        </div>
      </form>
    </Dialog>
  );
}
