import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  deleteCostItem, deleteExpense, fetchCostItems, fetchExpenses, saveCostItem, saveExpense,
} from '../../core/costs/costs.actions.ts';
import type { CostItemInput, ExpenseInput } from '../../core/costs/costs.ts';
import { getClient } from '../../core/supabase/client.ts';
import { useToast } from '../shared/Toasts.tsx';

export function useCostItems() {
  return useQuery({ queryKey: ['costs', 'items'], queryFn: () => fetchCostItems(getClient()) });
}

export function useExpenses(month: string) {
  return useQuery({ queryKey: ['costs', 'expenses', month], queryFn: () => fetchExpenses(getClient(), month) });
}

/** Errors are shown inside the open dialog; either way the lists are read again. */
function useCostWrite<V>(write: (variables: V) => Promise<unknown>, done: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: write,
    onSuccess: () => toast({ message: done, tone: 'success' }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['costs'] }),
  });
}

export const useCostItemSave = () =>
  useCostWrite((input: CostItemInput) => saveCostItem(getClient(), input), 'Ingrediente guardado.');

export const useCostItemDelete = () =>
  useCostWrite((id: string) => deleteCostItem(getClient(), id), 'Ingrediente borrado.');

export const useExpenseSave = () =>
  useCostWrite((input: ExpenseInput) => saveExpense(getClient(), input), 'Gasto guardado.');

export const useExpenseDelete = () =>
  useCostWrite((id: string) => deleteExpense(getClient(), id), 'Gasto borrado.');
