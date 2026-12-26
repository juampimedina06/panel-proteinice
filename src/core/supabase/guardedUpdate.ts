import type { z } from 'zod';
import { AppError, toAppError } from '../errors/appError.ts';
import { CONFLICT_MESSAGE, ERROR_MESSAGES } from '../errors/errorMessages.ts';
import type { Client } from './client.ts';

export interface GuardedUpdate<T> {
  table: string;
  id: string;
  columns: string;
  schema: z.ZodType<T>;
  /** Values of the edited columns as they were loaded. */
  expected: Record<string, string | number | boolean | null>;
  changes: Record<string, string | number | boolean | null>;
}

/**
 * Updates one row only if it still holds what the user saw. An update that matches nothing is never
 * a success: either another device changed the row (`conflict`) or RLS filtered it out.
 */
export async function guardedUpdate<T>(client: Client, update: GuardedUpdate<T>): Promise<T> {
  const { table, id, columns, schema, expected, changes } = update;
  let query = client.from(table).update(changes).eq('id', id);
  for (const [column, value] of Object.entries(expected)) {
    query = value === null ? query.is(column, null) : query.eq(column, value);
  }
  const written = await query.select(columns);
  if (written.error) throw toAppError(written.error);
  const rows: unknown[] = written.data ?? [];
  if (rows.length === 1) return schema.parse(rows[0]);

  const current = await client.from(table).select(columns).eq('id', id).maybeSingle();
  if (current.error) throw toAppError(current.error);
  const row = current.data as unknown as Record<string, unknown> | null;
  if (row && Object.entries(expected).some(([column, value]) => row[column] !== value)) {
    throw new AppError('conflict', CONFLICT_MESSAGE);
  }
  throw new AppError('not_authorized', ERROR_MESSAGES.not_authorized);
}
