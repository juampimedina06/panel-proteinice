import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toAppError } from '../../core/errors/appError.ts';
import { applyOrderRow } from '../../core/orders/cache.ts';
import { changeOrder, type OrderMutation } from '../../core/orders/orders.actions.ts';
import { getClient } from '../../core/supabase/client.ts';
import { invalidateOrderData } from '../live/invalidate.ts';
import { useToast } from '../shared/Toasts.tsx';

export function useOrderMutation(orderId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (change: OrderMutation) => changeOrder(getClient(), orderId, change),
    // The cache takes the saved row at once, so the old action is not offered again while refetching.
    onSuccess: async (row) => {
      if (!row) return;
      // A refetch already in flight would bring the previous state back.
      await queryClient.cancelQueries({ queryKey: ['orders'] });
      queryClient.setQueriesData({ queryKey: ['orders'] }, (data: unknown) => applyOrderRow(data, row));
    },
    onError: (error) => toast({ message: toAppError(error).message, tone: 'error' }),
    // Also after failures: another device may have changed the order.
    // Not awaited: buttons must not stay pending while the board refetches.
    onSettled: () => invalidateOrderData(queryClient),
  });
}
