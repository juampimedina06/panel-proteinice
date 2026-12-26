import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fetchProduction } from '../../core/production/production.actions.ts';
import { getClient } from '../../core/supabase/client.ts';

export function useProduction(until: string) {
  return useQuery({
    queryKey: ['production', until],
    queryFn: () => fetchProduction(getClient(), until),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });
}
