import { toAppError } from '../errors/appError.ts';
import type { Client } from '../supabase/client.ts';
import { breakdownSchema, voteTotalSchema, type Breakdown, type VoteTotal } from './breakdown.ts';
import type { Range } from './period.ts';
import { salesRowSchema, type SalesRow } from './sales.ts';

const args = ({ from, to }: Range) => ({ p_from: from, p_to: to });

export async function fetchSales(client: Client, range: Range): Promise<SalesRow[]> {
  const { data, error } = await client.rpc('sales_summary', args(range));
  if (error) throw toAppError(error);
  return salesRowSchema.array().parse(data);
}

export async function fetchBreakdown(client: Client, range: Range): Promise<Breakdown> {
  const { data, error } = await client.rpc('sales_breakdown', args(range));
  if (error) throw toAppError(error);
  return breakdownSchema.parse(data);
}

export async function fetchVoteTotals(client: Client): Promise<VoteTotal[]> {
  const { data, error } = await client.rpc('vote_totals');
  if (error) throw toAppError(error);
  return voteTotalSchema.array().parse(data);
}
