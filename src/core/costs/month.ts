/* Calendar months as YYYY-MM strings, free of time zones. */

export const FIRST_MONTH = '2000-01';
export const LAST_MONTH = '2100-12';

const NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

export function shiftMonth(month: string, months: number): string {
  const [year, index] = month.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(year, index - 1 + months, 1)).toISOString().slice(0, 7);
}

/** The month in the address, or the one of `today` when it is missing or not a usable month. */
export function parseMonth(value: string | null, today: string): string {
  const valid = value !== null && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && value >= FIRST_MONTH && value <= LAST_MONTH;
  return valid ? value : today.slice(0, 7);
}

/** The first day of the month and of the next one: a half-open range of dates. */
export function monthRange(month: string): { from: string; before: string } {
  return { from: `${month}-01`, before: `${shiftMonth(month, 1)}-01` };
}

/** "Diciembre 2026". */
export function monthLabel(month: string): string {
  const [year, index] = month.split('-').map(Number) as [number, number];
  return `${NAMES[index - 1]} ${year}`;
}

/** Today while browsing the current month, otherwise the first day of the browsed one. */
export function defaultExpenseDate(month: string, today: string): string {
  return today.startsWith(month) ? today : `${month}-01`;
}
