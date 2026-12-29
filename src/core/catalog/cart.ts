import type { DeliveryMode } from '../orders/order.ts';
import type { Catalog, Combo } from './catalog.ts';

/** Storefront cart: `h|<flavor>|<size>` and `c|<combo>|<chocolate count>` -> quantity. */
export type Cart = Record<string, number>;

export const MAX_LINE_QUANTITY = 50;
export const MAX_UNITS = 200;

export const flavorKey = (flavorId: string, sizeId: string) => `h|${flavorId}|${sizeId}`;
export const comboKey = (comboId: string, chocolatePots: number) => `c|${comboId}|${chocolatePots}`;

/** Chocolate counts a combo accepts; the remaining pots are Cookies & Cream. */
export function comboSplits(combo: Combo): number[] {
  if (!combo.allow_mix) return [Math.floor(combo.pot_count / 2)];
  return Array.from({ length: combo.pot_count + 1 }, (_, index) => combo.pot_count - index);
}

export function isSplitAvailable(catalog: Catalog, combo: Combo, chocolatePots: number): boolean {
  const available = (id: string) => catalog.flavors.some((flavor) => flavor.id === id && flavor.available);
  return (
    combo.available &&
    (chocolatePots === 0 || available('choco')) &&
    (chocolatePots === combo.pot_count || available('cookies'))
  );
}

export function splitLabel(combo: Combo, chocolatePots: number): string {
  const cookies = combo.pot_count - chocolatePots;
  return [chocolatePots > 0 && `${chocolatePots} Capuchino`, cookies > 0 && `${cookies} Cookies & Cream`]
    .filter(Boolean)
    .join(' y ');
}

/** Sets a line quantity, clamped to the allowed range; zero removes the line. */
export function setQuantity(cart: Cart, key: string, quantity: number): Cart {
  const next = { ...cart };
  const clamped = Math.min(MAX_LINE_QUANTITY, Math.max(0, Math.trunc(quantity) || 0));
  if (clamped === 0) delete next[key];
  else next[key] = clamped;
  return next;
}

export interface EstimateLine {
  key: string;
  name: string;
  detail: string;
  quantity: number;
  lineTotal: number;
}

export interface Estimate {
  lines: EstimateLine[];
  units: number;
  total: number;
  /** Combo delivery is agreed later and is not part of the estimate. */
  shippingToAgree: boolean;
}

/** Preview only: the database computes the real total from its own prices. */
export function estimate(catalog: Catalog, cart: Cart, mode: DeliveryMode): Estimate {
  const lines: EstimateLine[] = [];
  let hasCombo = false;
  for (const [key, quantity] of Object.entries(cart)) {
    const [kind, id, variant = ''] = key.split('|');
    let name: string;
    let detail: string;
    let price: number;
    if (kind === 'h') {
      const flavor = catalog.flavors.find((item) => item.id === id);
      const size = catalog.sizes.find((item) => item.id === variant);
      if (!flavor || !size) continue;
      name = flavor.name;
      detail = size.label;
      price = mode === 'r' ? size.price_pickup : size.price_delivery;
    } else {
      const combo = catalog.combos.find((item) => item.id === id);
      if (!combo) continue;
      hasCombo = true;
      name = combo.name;
      detail = splitLabel(combo, Number(variant));
      price = combo.price;
    }
    lines.push({ key, name, detail, quantity, lineTotal: price * quantity });
  }
  return {
    lines,
    units: lines.reduce((sum, line) => sum + line.quantity, 0),
    total: lines.reduce((sum, line) => sum + line.lineTotal, 0),
    shippingToAgree: mode === 'd' && hasCombo,
  };
}
