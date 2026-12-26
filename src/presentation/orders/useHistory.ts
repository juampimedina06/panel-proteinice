import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { HistoryFilters } from '../../core/orders/filters.ts';
import { fetchHistory } from '../../core/orders/orders.actions.ts';
import { getClient } from '../../core/supabase/client.ts';

export function useHistory(filters: HistoryFilters) {
  return useQuery({
    queryKey: ['orders', 'history', filters],
    queryFn: () => fetchHistory(getClient(), filters),
    placeholderData: keepPreviousData,
  });
}
