import { AppError } from '../../core/errors/appError.ts';
import { NETWORK_MESSAGE } from '../../core/errors/errorMessages.ts';

const OFFLINE = new AppError('network', NETWORK_MESSAGE);

interface Query {
  isError: boolean;
  error: unknown;
  data: unknown;
  fetchStatus: string;
}

/**
 * What to show instead of a skeleton that would never end: the failure, or "no connection" while a
 * first load is paused because the device is offline.
 */
export function loadError(query: Query): unknown {
  if (query.isError) return query.error;
  return query.data === undefined && query.fetchStatus === 'paused' ? OFFLINE : null;
}
