import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fetchMovements, fetchStock } from '../../core/stock/stock.actions.ts';
import { getClient } from '../../core/supabase/client.ts';

export function useStock() {
  return useQuery({ queryKey: ['stock', 'current'], queryFn: () => fetchStock(getClient()), refetchInterval: 60_000 });
}

export function useMovements(page: number, pot: string | null) {
  return useQuery({
    queryKey: ['stock', 'movements', page, pot],
    queryFn: () => fetchMovements(getClient(), page, pot),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });
}
