import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { newId } from '../../core/id.ts';
import { getClient } from '../../core/supabase/client.ts';
import { invalidateOrderData } from './invalidate.ts';

export type Connection = 'connecting' | 'live' | 'polling' | 'offline';

/** One Realtime channel on `orders`; any change invalidates what depends on orders. */
export function useRealtimeOrders(): Connection {
  const queryClient = useQueryClient();
  const [channel, setChannel] = useState<'connecting' | 'live' | 'polling'>('connecting');
  const [online, setOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  useEffect(() => {
    const client = getClient();
    let disposed = false;
    const refresh = () => invalidateOrderData(queryClient);
    // A unique topic avoids reusing a channel that is still being removed.
    const subscription = client
      .channel(`orders-live-${newId()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, refresh)
      .subscribe((status) => {
        if (disposed) return;
        setChannel(status === 'SUBSCRIBED' ? 'live' : 'polling');
        // Catch up with whatever happened while disconnected.
        if (status === 'SUBSCRIBED') refresh();
      });
    return () => {
      disposed = true;
      void client.removeChannel(subscription);
    };
  }, [queryClient]);

  return online ? channel : 'offline';
}
