import { toAppError } from '../errors/appError.ts';
import type { Client } from '../supabase/client.ts';
import { guardedUpdate } from '../supabase/guardedUpdate.ts';
import { candidateSchema, settingsSchema, type Candidate, type StoreSettings } from './settings.ts';

export const SETTINGS_COLUMNS = 'orders_open, closed_message, opening_hours';
export const CANDIDATE_COLUMNS = 'id, name, active';

export async function fetchSettings(client: Client): Promise<StoreSettings> {
  const { data, error } = await client.from('store_settings').select(SETTINGS_COLUMNS).single();
  if (error) throw toAppError(error);
  return settingsSchema.parse(data);
}

/** Applies only if the edited values are still the loaded ones; zero rows is a failure. */
export function updateSettings(client: Client, expected: Partial<StoreSettings>, changes: Partial<StoreSettings>) {
  return guardedUpdate(client, {
    table: 'store_settings',
    id: 'true', // the table holds a single row whose key is the boolean true
    columns: SETTINGS_COLUMNS,
    schema: settingsSchema,
    expected,
    changes: { ...changes, updated_at: new Date().toISOString() },
  });
}

export async function fetchCandidates(client: Client): Promise<Candidate[]> {
  const { data, error } = await client.from('vote_candidates').select(CANDIDATE_COLUMNS).order('sort_order');
  if (error) throw toAppError(error);
  return candidateSchema.array().parse(data);
}

export function updateCandidate(client: Client, id: string, expected: Partial<Candidate>, changes: Partial<Candidate>) {
  return guardedUpdate(client, {
    table: 'vote_candidates', id, columns: CANDIDATE_COLUMNS, schema: candidateSchema, expected, changes,
  });
}
