import { z } from 'zod';
import { toAppError } from '../errors/appError.ts';
import { newId } from '../id.ts';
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

/**
 * One key per form attempt: retries reuse it, so a lost response cannot duplicate the order.
 * It is renewed only after the server confirms.
 */
export function createSubmitter(client: Client, generateKey: () => string = newId) {
  let key = generateKey();
  return async (values: ManualOrderValues): Promise<CreatedOrder> => {
    const { data, error } = await client.rpc('create_manual_order', manualOrderArgs(key, values));
    if (error) throw toAppError(error);
    const created = resultSchema.parse(data);
    key = generateKey();
    return created;
  };
}
