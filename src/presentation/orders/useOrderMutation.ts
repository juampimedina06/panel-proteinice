import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toAppError } from '../../core/errors/appError.ts';
import { changeOrder, type OrderMutation } from '../../core/orders/orders.actions.ts';
import { getClient } from '../../core/supabase/client.ts';
import { useToast } from '../shared/Toasts.tsx';

export function useOrderMutation(orderId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (change: OrderMutation) => changeOrder(getClient(), orderId, change),
    onError: (error) => toast({ message: toAppError(error).message, tone: 'error' }),
    // Also after failures: another device may have changed the order.
    // Not awaited: buttons must not stay pending while the board refetches.
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['orders'] }),
  });
}
