import { createContext, useContext, type ReactNode } from 'react';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { fetchActiveOrders } from '../../core/orders/orders.actions.ts';
import type { Order } from '../../core/orders/order.ts';
import { getClient } from '../../core/supabase/client.ts';
import { useOrderAlerts } from './useOrderAlerts.ts';
import { useRealtimeOrders, type Connection } from './useRealtimeOrders.ts';

type LiveOrders = ReturnType<typeof useOrderAlerts> & {
  active: UseQueryResult<Order[]>;
  connection: Connection;
};

const LiveOrdersContext = createContext<LiveOrders | null>(null);

export function useLiveOrders(): LiveOrders {
  const value = useContext(LiveOrdersContext);
  if (!value) throw new Error('useLiveOrders outside LiveOrdersProvider');
  return value;
}

/** Single source of active orders, live connection and alerts for every screen. */
export function LiveOrdersProvider({ children }: { children: ReactNode }) {
  const connection = useRealtimeOrders();
  const active = useQuery({
    queryKey: ['orders', 'active'],
    queryFn: () => fetchActiveOrders(getClient()),
    // Polling covers a broken socket; the slow poll covers silently lost events.
    refetchInterval: connection === 'live' ? 60_000 : 10_000,
    refetchIntervalInBackground: true,
  });
  const alerts = useOrderAlerts(active.data);
  return <LiveOrdersContext value={{ ...alerts, active, connection }}>{children}</LiveOrdersContext>;
}
