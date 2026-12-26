import { useQuery } from '@tanstack/react-query';
import { fetchCatalog } from '../../core/catalog/catalog.actions.ts';
import { getClient } from '../../core/supabase/client.ts';

export function useCatalog() {
  return useQuery({ queryKey: ['catalog'], queryFn: () => fetchCatalog(getClient()), staleTime: 60_000 });
}
