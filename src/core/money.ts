/** Integer ARS, same format as the storefront: 33840 -> "$33.840". */
export function pesos(amount: number): string {
  const rounded = Math.round(amount);
  const digits = String(Math.abs(rounded)).replace(/\B(?=(\d{3})+$)/g, '.');
  return rounded < 0 ? `-$${digits}` : `$${digits}`;
}

/** Whole pesos typed by hand, with optional thousands dots and $ sign; null when invalid. */
export function parseAmount(text: string): number | null {
  const clean = text.replace(/[$\s]/g, '');
  if (!/^(\d{1,7}|\d{1,3}(\.\d{3}){1,2})$/.test(clean)) return null;
  return Number(clean.replaceAll('.', ''));
}
