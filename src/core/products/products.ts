import { z } from 'zod';

export const adminFlavorSchema = z.object({ id: z.string(), name: z.string(), description: z.string(), available: z.boolean() });
export const adminSizeSchema = z.object({ id: z.string(), label: z.string(), price_pickup: z.number(), price_delivery: z.number() });
export const adminComboSchema = z.object({
  id: z.string(), name: z.string(), description: z.string(), price: z.number(), available: z.boolean(),
});

export type AdminFlavor = z.infer<typeof adminFlavorSchema>;
export type AdminSize = z.infer<typeof adminSizeSchema>;
export type AdminCombo = z.infer<typeof adminComboSchema>;

export const NAME_LIMITS = { min: 2, max: 60 } as const;
export const DESCRIPTION_MAX = 300;

/** The database does not constrain catalog texts, so the panel does. */
export function textErrors(values: { name: string; description: string }): { name?: string; description?: string } {
  const name = values.name.trim();
  return {
    ...((name.length < NAME_LIMITS.min || name.length > NAME_LIMITS.max) && {
      name: `El nombre tiene que tener entre ${NAME_LIMITS.min} y ${NAME_LIMITS.max} caracteres.`,
    }),
    ...(values.description.trim().length > DESCRIPTION_MAX && {
      description: `La descripción admite hasta ${DESCRIPTION_MAX} caracteres.`,
    }),
  };
}
