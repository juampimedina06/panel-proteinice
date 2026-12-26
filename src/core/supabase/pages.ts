import { toAppError } from '../errors/appError.ts';

interface RangeQuery {
  range(from: number, to: number): PromiseLike<{ data: unknown[] | null; error: { code?: string } | null; count: number | null }>;
}

const CHUNK = 1000;

/**
 * Every matching row, however many the API returns per request, so totals are never computed from
 * a truncated list. The query must ask for an exact count and have a unique order.
 */
export async function fetchAll(query: () => RangeQuery): Promise<unknown[]> {
  const rows: unknown[] = [];
  for (;;) {
    const { data, error, count } = await query().range(rows.length, rows.length + CHUNK - 1);
    if (error) throw toAppError(error);
    rows.push(...(data ?? []));
    if (!data?.length || rows.length >= (count ?? 0)) return rows;
  }
}

export interface Page {
  rows: unknown[];
  total: number;
}

/** One page plus the real total, also when the requested page is past the end (a stale URL). */
export async function fetchPage(query: () => RangeQuery, page: number, size: number): Promise<Page> {
  const start = (page - 1) * size;
  const { data, error, count } = await query().range(start, start + size - 1);
  if (error?.code === 'PGRST103') {
    const first = await query().range(0, 0);
    if (first.error) throw toAppError(first.error);
    return { rows: [], total: first.count ?? 0 };
  }
  if (error) throw toAppError(error);
  return { rows: data ?? [], total: count ?? 0 };
}
