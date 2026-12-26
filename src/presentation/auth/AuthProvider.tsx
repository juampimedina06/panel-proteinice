import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getClient } from '../../core/supabase/client.ts';
import { syncOrderDraftSession } from '../manualOrder/orderDraft.ts';

/** undefined while the stored session is being read, null when signed out. */
const UserIdContext = createContext<string | null | undefined>(undefined);

export const useUserId = () => useContext(UserIdContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null | undefined>(undefined);
  const queryClient = useQueryClient();

  useEffect(() => {
    // The listener also emits the initial session. No Supabase calls inside it (auth lock).
    const { data } = getClient().auth.onAuthStateChange((_event, session) => {
      const next = session?.user.id ?? null;
      setUserId(next);
      syncOrderDraftSession(next);
      if (next === null) queryClient.clear();
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient]);

  return <UserIdContext value={userId}>{children}</UserIdContext>;
}
