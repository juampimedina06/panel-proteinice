import type { Client } from '../supabase/client.ts';
import { fetchAll } from '../supabase/pages.ts';
import { clubDeliverySchema, type ClubDelivery } from './club.ts';

export const DELIVERY_COLUMNS = 'id, sequence, scheduled_date, chocolate_pots, cookies_pots, status, note';
export const DELIVERY_ORDER_COLUMNS = 'number, status, delivery_mode, customer_id, customer_name, customer_phone';
export const DELIVERY_SELECT =
  `${DELIVERY_COLUMNS}, club_subscriptions!inner(order_id, size_id, orders!inner(${DELIVERY_ORDER_COLUMNS}))`;

function deliveries(client: Client) {
  return client.from('club_deliveries').select(DELIVERY_SELECT, { count: 'exact' });
}

async function readAll(query: () => ReturnType<typeof deliveries>): Promise<ClubDelivery[]> {
  const rows = await fetchAll(() => query().order('scheduled_date').order('id'));
  return clubDeliverySchema.array().parse(rows);
}

/** Pending deliveries dated up to `until` (all of them when null), overdue included. */
export function fetchPendingDeliveries(client: Client, until: string | null): Promise<ClubDelivery[]> {
  return readAll(() => {
    const query = deliveries(client).eq('status', 'pending');
    return until ? query.lte('scheduled_date', until) : query;
  });
}
