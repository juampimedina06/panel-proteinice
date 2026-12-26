import { z } from 'zod';
import { toAppError } from '../errors/appError.ts';
import type { Client } from '../supabase/client.ts';
import { manualOrderArgs, type ManualOrderValues } from './manualOrder.ts';

const resultSchema = z.object({
  id: z.string(),
  number: z.number(),
  total: z.number(),
  shipping_cost: z.number().nullable(),
  replayed: z.boolean(),
});

export type CreatedOrder = z.infer<typeof resultSchema>;

export async function sendManualOrder(client: Client, key: string, values: ManualOrderValues): Promise<CreatedOrder> {
  const { data, error } = await client.rpc('create_manual_order', manualOrderArgs(key, values));
  if (error) throw toAppError(error);
  return resultSchema.parse(data);
}
