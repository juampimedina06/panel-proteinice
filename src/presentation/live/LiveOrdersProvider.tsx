import { createContext, useContext, type ReactNode } from 'react';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { fetchActiveOrders } from '../../core/orders/orders.actions.ts';
import type { OrderList } from '../../core/orders/order.ts';
import { FALLBACK_POLL_MS, LIVE_POLL_MS } from '../../core/orders/polling.ts';
import { getClient } from '../../core/supabase/client.ts';
import { useOrderAlerts } from './useOrderAlerts.ts';
import { useRealtimeOrders, type Connection } from './useRealtimeOrders.ts';

type LiveOrders = ReturnType<typeof useOrderAlerts> & {
  active: UseQueryResult<OrderList>;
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
    refetchInterval: connection === 'live' ? LIVE_POLL_MS : FALLBACK_POLL_MS,
    refetchIntervalInBackground: true,
  });
  const alerts = useOrderAlerts(active.data);
  return <LiveOrdersContext value={{ ...alerts, active, connection }}>{children}</LiveOrdersContext>;
}
