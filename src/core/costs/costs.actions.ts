import { toAppError } from '../errors/appError.ts';
import type { Client } from '../supabase/client.ts';
import { fetchAll } from '../supabase/pages.ts';
import { costItemSchema, expenseSchema, type CostItem, type CostItemInput, type Expense, type ExpenseInput } from './costs.ts';
import { monthRange } from './month.ts';

export const COST_ITEM_COLUMNS = 'id, name, flavor_id, purchase_price, purchase_quantity, unit, quantity_q, quantity_m';
export const EXPENSE_COLUMNS = 'id, spent_on, description, amount';

export async function fetchCostItems(client: Client): Promise<CostItem[]> {
  const rows = await fetchAll(() => client.from('cost_items').select(COST_ITEM_COLUMNS, { count: 'exact' })
    .order('name').order('id'));
  return costItemSchema.array().parse(rows);
}

/** Every expense of a month, newest first, so its total is complete. */
export async function fetchExpenses(client: Client, month: string): Promise<Expense[]> {
  const { from, before } = monthRange(month);
  const rows = await fetchAll(() => client.from('expenses').select(EXPENSE_COLUMNS, { count: 'exact' })
    .gte('spent_on', from).lt('spent_on', before)
    .order('spent_on', { ascending: false }).order('id'));
  return expenseSchema.array().parse(rows);
}

export async function saveCostItem(client: Client, input: CostItemInput): Promise<CostItem> {
  const { data, error } = await client.rpc('save_cost_item', {
    p_id: input.id,
    p_name: input.name,
    p_flavor_id: input.flavor_id,
    p_purchase_price: input.purchase_price,
    p_purchase_quantity: input.purchase_quantity,
    p_unit: input.unit,
    p_quantity_q: input.quantity_q,
    p_quantity_m: input.quantity_m,
  });
  if (error) throw toAppError(error);
  return costItemSchema.parse(data);
}

export async function deleteCostItem(client: Client, id: string): Promise<void> {
  const { error } = await client.rpc('delete_cost_item', { p_id: id });
  if (error) throw toAppError(error);
}

export async function saveExpense(client: Client, input: ExpenseInput): Promise<Expense> {
  const { data, error } = await client.rpc('save_expense', {
    p_id: input.id,
    p_spent_on: input.spent_on,
    p_description: input.description,
    p_amount: input.amount,
  });
  if (error) throw toAppError(error);
  return expenseSchema.parse(data);
}

export async function deleteExpense(client: Client, id: string): Promise<void> {
  const { error } = await client.rpc('delete_expense', { p_id: id });
  if (error) throw toAppError(error);
}
