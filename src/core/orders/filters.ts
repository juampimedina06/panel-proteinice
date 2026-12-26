import { isDay } from './dates.ts';
import {
  DELIVERY_MODES, ORDER_STATUSES, PAYMENT_STATUSES,
  type DeliveryMode, type OrderStatus, type PaymentStatus,
} from './order.ts';

export const PAGE_SIZE = 25;

export interface HistoryFilters {
  status: OrderStatus | null;
  mode: DeliveryMode | null;
  payment: PaymentStatus | null;
  from: string | null;
  to: string | null;
  search: string;
  page: number;
}

function oneOf<T extends string>(value: string | null, allowed: readonly T[]): T | null {
  return allowed.find((option) => option === value) ?? null;
}

/** URL search params are user input: anything unknown is ignored. */
export function parseFilters(params: URLSearchParams): HistoryFilters {
  const day = (name: string) => {
    const value = params.get(name);
    return value && isDay(value) ? value : null;
  };
  let from = day('desde');
  let to = day('hasta');
  if (from && to && from > to) [from, to] = [to, from];
  const page = Number(params.get('pagina'));
  return {
    status: oneOf(params.get('estado'), ORDER_STATUSES),
    mode: oneOf(params.get('entrega'), DELIVERY_MODES),
    payment: oneOf(params.get('pago'), PAYMENT_STATUSES),
    from,
    to,
    search: (params.get('q') ?? '').trim().slice(0, 80),
    page: Number.isInteger(page) && page > 1 && page <= 100_000 ? page : 1,
  };
}

/** True when a search term looks like a number rather than a name. */
export const isNumericSearch = (search: string) => /^[#\d\s+().-]+$/.test(search);

/** Digits as stored: without country code or trunk zero. */
export function phoneTerm(digits: string): string {
  return digits.replace(/^(00)?(549?)(?=\d{10}$)/, '').replace(/^0/, '') || digits;
}

/** A name term safe to use inside an `ilike` pattern. */
export const nameTerm = (search: string) => search.replace(/["\\%*]/g, '').trim();

/**
 * PostgREST `or` expression for a search term: order number or phone when it looks numeric,
 * customer name otherwise. Returns null when there is nothing usable to search.
 */
export function searchExpression(search: string): { or: string } | { name: string } | null {
  if (isNumericSearch(search)) {
    const digits = search.replace(/\D/g, '');
    if (!digits) return null;
    const conditions = [`customer_phone.ilike."*${phoneTerm(digits)}*"`];
    if (digits.length <= 12) conditions.unshift(`number.eq.${Number(digits)}`);
    return { or: conditions.join(',') };
  }
  const name = nameTerm(search);
  return name ? { name: `%${name}%` } : null;
}
