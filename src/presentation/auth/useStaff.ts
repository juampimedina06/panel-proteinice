import { useQuery } from '@tanstack/react-query';
import { fetchStaff } from '../../core/auth/auth.actions.ts';
import { getClient } from '../../core/supabase/client.ts';
import { useUserId } from './AuthProvider.tsx';

export function useStaff() {
  const userId = useUserId();
  return useQuery({
    queryKey: ['staff', userId],
    queryFn: () => fetchStaff(getClient(), userId!),
    enabled: Boolean(userId),
    // Re-checked periodically so a deactivated account loses the panel.
    refetchInterval: 5 * 60_000,
  });
}
