import { z } from 'zod';
import { parseAmount } from '../money.ts';

export const UNITS = ['g', 'ml', 'u'] as const;
export type Unit = (typeof UNITS)[number];

export const UNIT_LABEL: Record<Unit, string> = { g: 'gramos', ml: 'mililitros', u: 'unidades' };

export const costItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  flavor_id: z.string().nullable(),
  purchase_price: z.number(),
  purchase_quantity: z.number(),
  unit: z.enum(UNITS),
  quantity_q: z.number(),
  quantity_m: z.number(),
});
export type CostItem = z.infer<typeof costItemSchema>;

/** A new line has no id. */
export type CostItemInput = Omit<CostItem, 'id'> & { id: string | null };

/** The pot sizes: 1/4 kg and 1/2 kg. */
export type SizeId = 'q' | 'm';

const usedQuantity = (item: CostItem, size: SizeId) => (size === 'q' ? item.quantity_q : item.quantity_m);

/** The lines of one flavor: the ones for every flavor plus its own. */
export function itemsFor(items: readonly CostItem[], flavorId: string): CostItem[] {
  return items.filter((item) => item.flavor_id === null || item.flavor_id === flavorId);
}

/** What a line costs in one pot, unrounded; null when that size does not use it. */
export function lineCost(item: CostItem, size: SizeId): number | null {
  const used = usedQuantity(item, size);
  // Multiplying first keeps exact results exact.
  return used > 0 ? (item.purchase_price * used) / item.purchase_quantity : null;
}

/** Whole pesos to make one pot, rounding only the total; null when nothing is loaded for that size. */
export function potCost(items: readonly CostItem[], flavorId: string, size: SizeId): number | null {
  const costs = itemsFor(items, flavorId).flatMap((item) => lineCost(item, size) ?? []);
  return costs.length === 0 ? null : Math.round(costs.reduce((sum, cost) => sum + cost, 0));
}

const MAX_QUANTITY = 1_000_000;
const MAX_PRICE = 100_000_000;
const MAX_AMOUNT = 1_000_000_000;

/** A quantity typed by hand: "0,5", "0.5" or "1.000" (a thousand). Null when it is not one. */
export function parseQuantity(text: string): number | null {
  const clean = text.replace(/\s/g, '');
  let value: number;
  if (/^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(clean)) value = Number(clean.replaceAll('.', '').replace(',', '.'));
  else if (/^\d+([.,]\d+)?$/.test(clean)) value = Number(clean.replace(',', '.'));
  else return null;
  return value <= MAX_QUANTITY ? value : null;
}

/** A saved quantity as it is typed back into a field. */
export const quantityText = (value: number) => String(value).replace('.', ',');

export interface CostItemForm {
  name: string;
  /** Empty: every flavor. */
  flavorId: string;
  price: string;
  quantity: string;
  unit: Unit;
  quantityQ: string;
  quantityM: string;
}

type Errors<T> = Partial<Record<keyof T, string>>;
export type Checked<Input, Form> = { input: Input; errors?: never } | { input?: never; errors: Errors<Form> };

const QUANTITY_ERROR = 'Escribí solo el número, por ejemplo 250 o 0,5.';

export function checkCostItem(form: CostItemForm, id: string | null): Checked<CostItemInput, CostItemForm> {
  const errors: Errors<CostItemForm> = {};
  const name = form.name.trim();
  if (name.length < 2 || name.length > 80) errors.name = 'El nombre tiene que tener entre 2 y 80 caracteres.';
  const price = parseAmount(form.price);
  if (price === null || price > MAX_PRICE) errors.price = 'Ingresá el precio en pesos enteros, hasta $100.000.000.';
  const quantity = parseQuantity(form.quantity);
  if (quantity === null || quantity <= 0) errors.quantity = 'Escribí cuánto trae, mayor que cero.';
  // An empty field means that pot does not use it.
  const used = (text: string) => (text.trim() === '' ? 0 : parseQuantity(text));
  const q = used(form.quantityQ);
  const m = used(form.quantityM);
  if (q === null) errors.quantityQ = QUANTITY_ERROR;
  if (m === null) errors.quantityM = QUANTITY_ERROR;
  if (q === 0 && m === 0) errors.quantityQ = 'Completá cuánto usás en al menos uno de los dos potes.';
  if (Object.keys(errors).length > 0) return { errors };
  return {
    input: {
      id, name, flavor_id: form.flavorId || null, purchase_price: price!, purchase_quantity: quantity!,
      unit: form.unit, quantity_q: q!, quantity_m: m!,
    },
  };
}

export const expenseSchema = z.object({ id: z.string(), spent_on: z.string(), description: z.string(), amount: z.number() });
export type Expense = z.infer<typeof expenseSchema>;
export type ExpenseInput = Omit<Expense, 'id'> & { id: string | null };

export interface ExpenseForm {
  date: string;
  description: string;
  amount: string;
}

export function checkExpense(form: ExpenseForm, id: string | null): Checked<ExpenseInput, ExpenseForm> {
  const errors: Errors<ExpenseForm> = {};
  if (!/^(20\d\d|2100)-\d\d-\d\d$/.test(form.date)) errors.date = 'Elegí la fecha.';
  const description = form.description.trim();
  if (description.length < 2 || description.length > 120) errors.description = 'Escribí en qué gastaste (de 2 a 120 caracteres).';
  const amount = parseAmount(form.amount);
  if (amount === null || amount < 1 || amount > MAX_AMOUNT) errors.amount = 'Ingresá el monto en pesos enteros, mayor que cero.';
  if (Object.keys(errors).length > 0) return { errors };
  return { input: { id, spent_on: form.date, description, amount: amount! } };
}

export const expenseTotal = (expenses: readonly Expense[]) => expenses.reduce((sum, expense) => sum + expense.amount, 0);
