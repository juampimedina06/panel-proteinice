import { useQuery } from '@tanstack/react-query';
import { toAppError } from '../../core/errors/appError.ts';
import type { Range } from '../../core/reports/period.ts';
import { fetchBreakdown, fetchSales, fetchVoteTotals } from '../../core/reports/reports.actions.ts';
import { getClient } from '../../core/supabase/client.ts';

const REFRESH_MS = 60_000;

export function useSales(range: Range | null) {
  return useQuery({
    queryKey: ['reports', 'sales', range?.from, range?.to],
    queryFn: () => fetchSales(getClient(), range!),
    enabled: range !== null,
    refetchInterval: REFRESH_MS,
  });
}

export function useBreakdown(range: Range | null) {
  return useQuery({
    queryKey: ['reports', 'breakdown', range?.from, range?.to],
    queryFn: () => fetchBreakdown(getClient(), range!),
    enabled: range !== null,
    refetchInterval: REFRESH_MS,
    // Retrying cannot create a function the database does not have.
    retry: (failures, error) => toAppError(error).code !== 'missing_function' && failures < 2,
  });
}

export function useVoteTotals() {
  return useQuery({ queryKey: ['reports', 'votes'], queryFn: () => fetchVoteTotals(getClient()), refetchInterval: REFRESH_MS });
}
