import { z } from 'zod';

export const settingsSchema = z.object({ orders_open: z.boolean(), closed_message: z.string(), opening_hours: z.string() });
export type StoreSettings = z.infer<typeof settingsSchema>;

export const candidateSchema = z.object({ id: z.string(), name: z.string(), active: z.boolean() });
export type Candidate = z.infer<typeof candidateSchema>;

/** The database limit of both texts. */
export const TEXT_MAX = 500;

export const CANDIDATE_NAME_LIMITS = { min: 2, max: 60 } as const;

export function candidateNameError(name: string): string | undefined {
  const { length } = name.trim();
  const { min, max } = CANDIDATE_NAME_LIMITS;
  return length < min || length > max ? `El nombre tiene que tener entre ${min} y ${max} caracteres.` : undefined;
}
