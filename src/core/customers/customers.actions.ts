import { z } from 'zod';
import { toAppError } from '../errors/appError.ts';
import { ORDER_SELECT } from '../orders/columns.ts';
import { isNumericSearch, nameTerm, phoneTerm } from '../orders/filters.ts';
import { parseOrderRows, type OrderList } from '../orders/order.ts';
import type { Client } from '../supabase/client.ts';
import { guardedUpdate, type GuardedUpdate } from '../supabase/guardedUpdate.ts';
import { fetchAll, fetchPage } from '../supabase/pages.ts';
import { CUSTOMERS_PER_PAGE, customerSchema, type Customer } from './customers.ts';

export const CUSTOMER_COLUMNS = 'id, phone, name, address, notes';

export async function fetchCustomers(client: Client, search: string, page: number): Promise<{ customers: Customer[]; total: number }> {
  const query = () => {
    let select = client.from('customers').select(CUSTOMER_COLUMNS, { count: 'exact' });
    const digits = search.replace(/\D/g, '');
    if (isNumericSearch(search) && digits) select = select.ilike('phone', `%${phoneTerm(digits)}%`);
    else if (nameTerm(search)) select = select.ilike('name', `%${nameTerm(search)}%`);
    return select.order('name').order('id');
  };
  const { rows, total } = await fetchPage(query, page, CUSTOMERS_PER_PAGE);
  return { customers: customerSchema.array().parse(rows), total };
}

export async function fetchCustomer(client: Client, id: string): Promise<Customer | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const { data, error } = await client.from('customers').select(CUSTOMER_COLUMNS).eq('id', id).maybeSingle();
  if (error) throw toAppError(error);
  return data === null ? null : customerSchema.parse(data);
}

/** The complete history, newest first. */
export async function fetchCustomerOrders(client: Client, customerId: string): Promise<OrderList> {
  const rows = await fetchAll(() => client.from('orders').select(ORDER_SELECT, { count: 'exact' })
    .eq('customer_id', customerId).order('number', { ascending: false }));
  return parseOrderRows(rows);
}

export function updateCustomer(
  client: Client, id: string, { expected, changes }: Pick<GuardedUpdate<unknown>, 'expected' | 'changes'>,
): Promise<Customer> {
  return guardedUpdate(client, {
    table: 'customers', id, columns: CUSTOMER_COLUMNS, schema: customerSchema,
    expected, changes: { ...changes, updated_at: new Date().toISOString() },
  });
}
