import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchCustomer, fetchCustomerOrders, fetchCustomers, updateCustomer } from '../../core/customers/customers.actions.ts';
import { toAppError } from '../../core/errors/appError.ts';
import { getClient } from '../../core/supabase/client.ts';
import type { GuardedUpdate } from '../../core/supabase/guardedUpdate.ts';
import { useToast } from '../shared/Toasts.tsx';

export function useCustomers(search: string, page: number) {
  return useQuery({
    queryKey: ['customers', 'list', search, page],
    queryFn: () => fetchCustomers(getClient(), search, page),
    placeholderData: keepPreviousData,
  });
}

export function useCustomer(id: string) {
  return useQuery({ queryKey: ['customers', 'detail', id], queryFn: () => fetchCustomer(getClient(), id), refetchInterval: 60_000 });
}

export function useCustomerOrders(id: string) {
  return useQuery({ queryKey: ['customers', 'orders', id], queryFn: () => fetchCustomerOrders(getClient(), id), refetchInterval: 60_000 });
}

export function useCustomerMutation(id: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (update: Pick<GuardedUpdate<unknown>, 'expected' | 'changes'>) => updateCustomer(getClient(), id, update),
    onSuccess: async (row) => {
      await queryClient.cancelQueries({ queryKey: ['customers', 'detail', id] });
      queryClient.setQueryData(['customers', 'detail', id], row);
      toast({ message: 'Datos del cliente guardados.', tone: 'success' });
    },
    onError: (error) => toast({ message: toAppError(error).message, tone: 'error' }),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['customers'] }),
  });
}
