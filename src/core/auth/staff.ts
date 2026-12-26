import { z } from 'zod';

export const staffSchema = z.object({
  user_id: z.string(),
  full_name: z.string(),
  role: z.enum(['owner', 'seller']),
  active: z.boolean(),
});

export type Staff = z.infer<typeof staffSchema>;

export type StaffGate = 'loading' | 'signed_out' | 'allowed' | 'denied' | 'error';

export interface GateInput {
  /** undefined while the stored session is still being read. */
  userId: string | null | undefined;
  /** undefined while loading, null when there is no visible staff row. */
  staff: Staff | null | undefined;
  failed: boolean;
}

/** Fail closed: only an explicit, active row for the signed-in user grants access. */
export function resolveStaffGate({ userId, staff, failed }: GateInput): StaffGate {
  if (userId === undefined) return 'loading';
  if (userId === null) return 'signed_out';
  if (staff === null) return 'denied';
  if (staff !== undefined) return staff.active === true && staff.user_id === userId ? 'allowed' : 'denied';
  return failed ? 'error' : 'loading';
}
