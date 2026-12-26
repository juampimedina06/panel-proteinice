import { z } from 'zod';

/** A tracked pot at or under this count is highlighted. */
export const LOW_STOCK = 5;

export const stockSchema = z.object({ flavor_id: z.string(), size_id: z.string(), pots: z.number(), tracked: z.boolean() });

export const movementSchema = z.object({
  id: z.number(),
  flavor_id: z.string(),
  size_id: z.string(),
  delta: z.number(),
  balance: z.number(),
  reason: z.enum(['order', 'order_cancelled', 'club_delivery_cancelled', 'adjustment']),
  actor: z.string().nullable(),
  note: z.string().nullable(),
  created_at: z.string(),
  order_id: z.string().nullable(),
  orders: z.object({ number: z.number() }).nullable(),
});

export type Stock = z.infer<typeof stockSchema>;
export type Movement = z.infer<typeof movementSchema>;

export const potKey = (flavorId: string, sizeId: string) => `${flavorId}|${sizeId}`;

export const isLowStock = (stock: Pick<Stock, 'pots' | 'tracked'>) => stock.tracked && stock.pots <= LOW_STOCK;

export const MOVEMENT_LABEL: Record<Movement['reason'], string> = {
  order: 'Pedido',
  order_cancelled: 'Pedido cancelado',
  club_delivery_cancelled: 'Entrega del Club cancelada',
  adjustment: 'Ajuste manual',
};

export const MAX_DELTA = 100_000;

/** Signed whole pots, e.g. "-3" or "+12"; null when empty, zero, decimal or out of range. */
export function parseDelta(text: string): number | null {
  const clean = text.trim();
  if (!/^[+-]?\d{1,6}$/.test(clean)) return null;
  const delta = Number(clean);
  return delta !== 0 && Math.abs(delta) <= MAX_DELTA ? delta : null;
}
