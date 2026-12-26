import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchDeliveredBetween, fetchDeliveredPage, fetchOrderDeliveries, fetchPendingDeliveries, updateDelivery, type DeliveryChange,
} from '../../core/club/club.actions.ts';
import { weekEnd } from '../../core/club/club.ts';
import { getClient } from '../../core/supabase/client.ts';
import { invalidateOrderData } from '../live/invalidate.ts';

const REFRESH_MS = 60_000;

export function usePendingDeliveries() {
  return useQuery({ queryKey: ['club', 'pending'], queryFn: () => fetchPendingDeliveries(getClient(), null), refetchInterval: REFRESH_MS });
}

export function useDeliveredThisWeek(today: string) {
  return useQuery({
    queryKey: ['club', 'delivered-week', today],
    queryFn: () => fetchDeliveredBetween(getClient(), today, weekEnd(today)),
    refetchInterval: REFRESH_MS,
  });
}

export function useDeliveredPage(page: number) {
  return useQuery({
    queryKey: ['club', 'delivered', page],
    queryFn: () => fetchDeliveredPage(getClient(), page),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  });
}

export function useOrderDeliveries(orderId: string) {
  return useQuery({
    queryKey: ['club', 'order', orderId],
    queryFn: () => fetchOrderDeliveries(getClient(), orderId),
    refetchInterval: REFRESH_MS,
  });
}

export function useDeliveryMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (change: DeliveryChange) => updateDelivery(getClient(), id, change),
    // Awaited, so the previous action is not offered again while the list refreshes.
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: ['club'] });
      invalidateOrderData(queryClient);
    },
  });
}
