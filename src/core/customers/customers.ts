import { z } from 'zod';
import { ERROR_MESSAGES } from '../errors/errorMessages.ts';
import type { Order } from '../orders/order.ts';

export const customerSchema = z.object({
  id: z.string(),
  phone: z.string(),
  name: z.string(),
  address: z.string().nullable(),
  notes: z.string().nullable(),
});

export type Customer = z.infer<typeof customerSchema>;

export const CUSTOMERS_PER_PAGE = 25;

/** Bought (cancelled orders excluded) and the latest order. Needs the customer's complete history. */
export function summarize(orders: readonly Pick<Order, 'status' | 'total' | 'created_at'>[]) {
  const bought = orders.filter((order) => order.status !== 'cancelled');
  return {
    total: bought.reduce((sum, order) => sum + order.total, 0),
    orders: bought.length,
    lastOrderAt: orders.reduce<string | null>(
      (last, order) => (last === null || Date.parse(order.created_at) > Date.parse(last) ? order.created_at : last), null),
  };
}

export interface CustomerForm {
  name: string;
  address: string;
  notes: string;
}

export const customerForm = (customer: Customer): CustomerForm => ({
  name: customer.name, address: customer.address ?? '', notes: customer.notes ?? '',
});

export function customerErrors(values: CustomerForm): Partial<Record<keyof CustomerForm, string>> {
  const name = values.name.trim();
  const address = values.address.trim();
  return {
    ...((name.length < 2 || name.length > 80) && { name: ERROR_MESSAGES.invalid_name }),
    ...(address !== '' && (address.length < 5 || address.length > 200) && { address: 'La dirección va de 5 a 200 caracteres.' }),
    ...(values.notes.trim().length > 1000 && { notes: ERROR_MESSAGES.note_too_long }),
  };
}

/** Stored value of an edited field: an emptied address or note becomes null. */
export function storedValue(key: keyof CustomerForm, text: string): string | null {
  return key === 'name' ? text.trim() : text.trim() || null;
}
