/** Integer ARS, same format as the storefront: 33840 -> "$33.840". */
export function pesos(amount: number): string {
  const rounded = Math.round(amount);
  const digits = String(Math.abs(rounded)).replace(/\B(?=(\d{3})+$)/g, '.');
  return rounded < 0 ? `-$${digits}` : `$${digits}`;
}
