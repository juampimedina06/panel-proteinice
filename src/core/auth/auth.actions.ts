import { AppError, toAppError } from '../errors/appError.ts';
import type { Client } from '../supabase/client.ts';
import { staffSchema, type Staff } from './staff.ts';

export const STAFF_COLUMNS = 'user_id, full_name, role, active';

export async function signIn(client: Client, email: string, password: string): Promise<void> {
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (!error) return;
  if (error.code === 'invalid_credentials') {
    throw new AppError('not_authorized', 'El email o la contraseña no coinciden.');
  }
  throw toAppError(error);
}

/** Local scope: the account is shared, so signing out must not end the other device's session. */
export async function signOut(client: Client): Promise<void> {
  const { error } = await client.auth.signOut({ scope: 'local' });
  if (error) throw toAppError(error);
}

export async function fetchStaff(client: Client, userId: string): Promise<Staff | null> {
  const { data, error } = await client.from('staff').select(STAFF_COLUMNS).eq('user_id', userId).maybeSingle();
  if (error) throw toAppError(error);
  return data === null ? null : staffSchema.parse(data);
}

export async function fetchStaffList(client: Client): Promise<Staff[]> {
  const { data, error } = await client.from('staff').select(STAFF_COLUMNS);
  if (error) throw toAppError(error);
  return staffSchema.array().parse(data);
}
