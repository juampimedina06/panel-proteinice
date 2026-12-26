import { staffSchema, type Staff } from '../auth/staff.ts';
import { toAppError } from '../errors/appError.ts';
import type { Client } from '../supabase/client.ts';

export async function setStaffMember(
  client: Client,
  input: { userId: string; role: Staff['role']; active: boolean; fullName?: string },
): Promise<Staff> {
  const { data, error } = await client.rpc('set_staff_member', {
    p_user_id: input.userId,
    p_role: input.role,
    p_active: input.active,
    p_full_name: input.fullName ?? null,
  });
  if (error) throw toAppError(error);
  return staffSchema.parse(data);
}

export async function addStaffByEmail(
  client: Client,
  input: { email: string; fullName: string; role: Staff['role'] },
): Promise<Staff> {
  const { data, error } = await client.rpc('add_staff_by_email', {
    p_email: input.email.trim().toLowerCase(),
    p_full_name: input.fullName.trim(),
    p_role: input.role,
  });
  if (error) throw toAppError(error);
  return staffSchema.parse(data);
}
