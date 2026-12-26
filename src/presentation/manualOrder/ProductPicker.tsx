import { useState } from 'react';
import { comboKey, comboSplits, flavorKey, isSplitAvailable, setQuantity, splitLabel, type Cart } from '../../core/catalog/cart.ts';
import type { Catalog, Combo } from '../../core/catalog/catalog.ts';
import { pesos } from '../../core/money.ts';
import type { DeliveryMode } from '../../core/orders/order.ts';
import { Button } from '../shared/Button.tsx';
import { comboImages, potImage } from '../shared/productArt.ts';
import { LineThumb, PotImage } from '../shared/PotImage.tsx';
import { Field } from '../shared/Field.tsx';
import { Stepper } from './Stepper.tsx';

interface Props {
  catalog: Catalog;
  cart: Cart;
  mode: DeliveryMode;
  onChange: (cart: Cart) => void;
}

function ComboRow({ catalog, combo, cart, onChange }: Omit<Props, 'mode'> & { combo: Combo }) {
  const splits = comboSplits(combo).filter((split) => isSplitAvailable(catalog, combo, split));
  const [choice, setChoice] = useState(Math.floor(combo.pot_count / 2));
  const split = splits.includes(choice) ? choice : splits[0];
  const added = comboSplits(combo).filter((option) => cart[comboKey(combo.id, option)]);
  const set = (option: number, quantity: number) => onChange(setQuantity(cart, comboKey(combo.id, option), quantity));

  return (
    <li className="sunken flex flex-col gap-3 p-3">
      <div className="flex items-center gap-3">
        <LineThumb images={comboImages(combo.id)} size={52} />
        <p className="min-w-0 flex-1 text-lg font-bold">
          {combo.name} <span className="font-display block text-ice">{pesos(combo.price)}</span>
        </p>
      </div>
      {split === undefined ? (
        <p className="text-sm text-muted">No disponible.</p>
      ) : (
        <div className="flex flex-wrap items-end gap-2">
          {splits.length > 1 ? (
            <div className="min-w-64 flex-1">
              <Field label={`Sabores de ${combo.name}`}>
                {(aria) => (
                  <select {...aria} className="input" value={split} onChange={(event) => setChoice(Number(event.target.value))}>
                    {splits.map((option) => <option key={option} value={option}>{splitLabel(combo, option)}</option>)}
                  </select>
                )}
              </Field>
            </div>
          ) : (
            <p className="flex-1 text-sm text-muted">{splitLabel(combo, split)}</p>
          )}
          <Button className="max-sm:w-full" aria-label={`Agregar ${combo.name}`} onClick={() => set(split, (cart[comboKey(combo.id, split)] ?? 0) + 1)}>
            Agregar
          </Button>
        </div>
      )}
      {added.map((option) => (
        <div key={option} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-raised px-3 py-2">
          <span className="font-bold">{splitLabel(combo, option)}</span>
          <Stepper label={`${combo.name}, ${splitLabel(combo, option)}`} value={cart[comboKey(combo.id, option)] ?? 0}
            onChange={(quantity) => set(option, quantity)} />
        </div>
      ))}
    </li>
  );
}

export function ProductPicker({ catalog, cart, mode, onChange }: Props) {
  return (
    <>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-2 2xl:grid-cols-3">
        {catalog.flavors.flatMap((flavor) =>
          catalog.sizes.map((size) => {
            const key = flavorKey(flavor.id, size.id);
            const value = cart[key] ?? 0;
            // Unavailable flavors stay hidden unless already in the cart, so they can be removed.
            if (!flavor.available && value === 0) return null;
            return (
              <li key={key} className={`flex flex-col items-center justify-between gap-2 rounded-2xl border-2 p-2 text-center transition ${
                value > 0 ? 'border-ice bg-raised shadow-card' : 'border-transparent bg-sunken shadow-sunken'
              }`}>
                <PotImage src={potImage(flavor.id, size.id)} size={72} />
                <span className="min-w-0 leading-snug">
                  <strong>{flavor.name}</strong> <span className="font-display whitespace-nowrap text-ice">{size.label}</span>
                  <span className="block text-sm text-muted">
                    {pesos(mode === 'r' ? size.price_pickup : size.price_delivery)}
                    {!flavor.available && ' · no disponible'}
                  </span>
                </span>
                <Stepper label={`${flavor.name} ${size.label}`} value={value} disabled={!flavor.available}
                  onChange={(quantity) => onChange(setQuantity(cart, key, quantity))} />
              </li>
            );
          }),
        )}
      </ul>
      <h3 className="mt-2 text-lg font-bold">Combos</h3>
      <ul className="flex flex-col gap-3">
        {catalog.combos.map((combo) => <ComboRow key={combo.id} catalog={catalog} combo={combo} cart={cart} onChange={onChange} />)}
      </ul>
    </>
  );
}
