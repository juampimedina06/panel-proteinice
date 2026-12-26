import { parseAmount } from '../money.ts';

/** A change beyond this share of the old price is worth a second look. */
export const UNUSUAL_PRICE_CHANGE = 0.3;

export type PriceCheck = { price: number; error?: never } | { price?: never; error: string };

/** Whole pesos above zero. Empty, negative and decimal input is rejected, never rounded. */
export function checkPrice(text: string): PriceCheck {
  const price = parseAmount(text);
  if (price === null || price <= 0) return { error: 'Ingresá un precio en pesos enteros, mayor que cero.' };
  return { price };
}

export function isUnusualChange(previous: number, next: number): boolean {
  if (previous <= 0) return next > 0;
  return Math.abs(next - previous) / previous > UNUSUAL_PRICE_CHANGE;
}
