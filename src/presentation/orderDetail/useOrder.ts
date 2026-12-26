import { useQuery } from '@tanstack/react-query';
import { fetchStaffList } from '../../core/auth/auth.actions.ts';
import { fetchOrder } from '../../core/orders/orders.actions.ts';
import { getClient } from '../../core/supabase/client.ts';
import { useLiveOrders } from '../live/LiveOrdersProvider.tsx';

export function useOrder(id: string) {
  const { connection } = useLiveOrders();
  return useQuery({
    queryKey: ['orders', 'detail', id],
    queryFn: () => fetchOrder(getClient(), id),
    refetchInterval: connection === 'live' ? 60_000 : 10_000,
  });
}

export function useStaffList() {
  return useQuery({ queryKey: ['staff', 'list'], queryFn: () => fetchStaffList(getClient()), staleTime: 5 * 60_000 });
}
