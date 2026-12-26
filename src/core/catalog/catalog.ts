import { z } from 'zod';

export const flavorSchema = z.object({ id: z.string(), name: z.string(), available: z.boolean() });

export const sizeSchema = z.object({
  id: z.string(),
  label: z.string(),
  price_pickup: z.number(),
  price_delivery: z.number(),
});

export const comboSchema = z.object({
  id: z.string(),
  name: z.string(),
  price: z.number(),
  size_id: z.string(),
  pot_count: z.number(),
  allow_mix: z.boolean(),
  available: z.boolean(),
});

export type Flavor = z.infer<typeof flavorSchema>;
export type Size = z.infer<typeof sizeSchema>;
export type Combo = z.infer<typeof comboSchema>;

export interface Catalog {
  flavors: Flavor[];
  sizes: Size[];
  combos: Combo[];
}
