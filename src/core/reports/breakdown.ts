import { z } from 'zod';

const split = z.object({ orders: z.number(), total: z.number() });
const potRow = z.object({ id: z.string(), name: z.string(), pots: z.number() });

/** The result of `sales_breakdown`. */
export const breakdownSchema = z.object({
  delivery: z.array(split.extend({ id: z.enum(['r', 'd']) })),
  source: z.array(split.extend({ id: z.enum(['web', 'manual']) })),
  flavors: z.array(potRow),
  sizes: z.array(potRow),
  combos: z.array(z.object({ id: z.string(), name: z.string(), units: z.number(), total: z.number() })),
});

export type Breakdown = z.infer<typeof breakdownSchema>;

export const voteTotalSchema = z.object({ candidate_id: z.string(), name: z.string(), votes: z.number() });
export type VoteTotal = z.infer<typeof voteTotalSchema>;
