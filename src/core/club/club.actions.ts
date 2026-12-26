import type { Client } from '../supabase/client.ts';
import { toAppError } from '../errors/appError.ts';
import { fetchAll, fetchPage } from '../supabase/pages.ts';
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

export const DELIVERED_PER_PAGE = 20;

/** Already delivered among those scheduled between both days, so the week shows what is done too. */
export function fetchDeliveredBetween(client: Client, from: string, to: string): Promise<ClubDelivery[]> {
  return readAll(() => deliveries(client).eq('status', 'delivered').gte('scheduled_date', from).lte('scheduled_date', to));
}

export async function fetchDeliveredPage(client: Client, page: number): Promise<{ deliveries: ClubDelivery[]; total: number }> {
  const { rows, total } = await fetchPage(
    () => deliveries(client).eq('status', 'delivered').order('scheduled_date', { ascending: false }).order('id'),
    page, DELIVERED_PER_PAGE,
  );
  return { deliveries: clubDeliverySchema.array().parse(rows), total };
}

export function fetchOrderDeliveries(client: Client, orderId: string): Promise<ClubDelivery[]> {
  return readAll(() => deliveries(client).eq('club_subscriptions.order_id', orderId).order('subscription_id').order('sequence'));
}

export interface DeliveryChange {
  status?: ClubDelivery['status'];
  date?: string;
  /** An empty text clears the note. */
  note?: string;
}

/** Omitted fields keep their value. */
export function deliveryArgs(id: string, { status, date, note }: DeliveryChange) {
  return { p_delivery_id: id, p_status: status ?? null, p_scheduled_date: date ?? null, p_note: note ?? null };
}

export async function updateDelivery(client: Client, id: string, change: DeliveryChange): Promise<void> {
  const { error } = await client.rpc('update_club_delivery', deliveryArgs(id, change));
  if (error) throw toAppError(error);
}
