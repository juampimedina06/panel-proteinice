import { z } from 'zod';
import { shiftDay } from '../orders/dates.ts';
import { dayCount, type Range } from './period.ts';

/** A row of `sales_summary`: only days with orders are returned. */
export const salesRowSchema = z.object({
  day: z.string(),
  orders: z.number(),
  total: z.number(),
  paid_total: z.number(),
  pending_total: z.number(),
});

export type SalesRow = z.infer<typeof salesRowSchema>;

export interface Totals {
  orders: number;
  total: number;
  paid: number;
  pending: number;
  /** Null without orders: there is no average of nothing. */
  average: number | null;
}

export function totals(rows: readonly SalesRow[]): Totals {
  const sum = (pick: (row: SalesRow) => number) => rows.reduce((acc, row) => acc + pick(row), 0);
  const orders = sum((row) => row.orders);
  const total = sum((row) => row.total);
  return {
    orders,
    total,
    paid: sum((row) => row.paid_total),
    pending: sum((row) => row.pending_total),
    average: orders === 0 ? null : Math.round(total / orders),
  };
}

/** One row per day of the range, with zeros where nothing was sold. */
export function fillDays(rows: readonly SalesRow[], range: Range): SalesRow[] {
  const byDay = new Map(rows.map((row) => [row.day, row]));
  return Array.from({ length: dayCount(range) }, (_, index) => {
    const day = shiftDay(range.from, index);
    return byDay.get(day) ?? { day, orders: 0, total: 0, paid_total: 0, pending_total: 0 };
  });
}

/** Top of the value axis: 1, 2 or 5 times a power of ten that holds `max`. */
export function axisMax(max: number): number {
  if (max <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 5, 10].map((step) => step * power).find((value) => value >= max)!;
}

/** Height in percent. A day with sales never rounds down to invisible. */
export function barPercent(value: number, max: number): number {
  if (value <= 0 || max <= 0) return 0;
  return Math.min(100, Math.max(1, (value / max) * 100));
}

/** Whole percentage against the previous period; null when there is nothing to compare with. */
export function changePercent(current: number, previous: number): number | null {
  return previous === 0 ? null : Math.round(((current - previous) / previous) * 100);
}
