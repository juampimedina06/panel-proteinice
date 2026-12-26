import { z } from 'zod';
import { toAppError } from '../errors/appError.ts';
import { isErrorCode } from '../errors/errorMessages.ts';
import type { Adjustment } from './stock.actions.ts';
import { potKey, type Stock } from './stock.ts';

const STORAGE_KEY = 'protenice.stockAdjustments';
const savedSchema = z.record(z.string(), z.enum(['sending', 'unknown']));

/** `unknown`: the request left and we never learned whether it was saved. */
export type AdjustmentState = Partial<Record<string, 'sending' | 'unknown'>>;

interface Options {
  storage: Pick<Storage, 'getItem' | 'setItem'>;
  send: (adjustment: Adjustment) => Promise<Stock>;
}

/**
 * Stock changes are deltas, so sending one twice counts twice. One change per pot travels at a time,
 * and after an ambiguous failure that pot stays locked until the seller says they checked it.
 */
export function createAdjustmentGuard({ storage, send }: Options) {
  const read = (): AdjustmentState => {
    try {
      return savedSchema.safeParse(JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}')).data ?? {};
    } catch {
      return {};
    }
  };
  // Whatever was on its way when the page closed has an unknown outcome.
  let state: AdjustmentState = Object.fromEntries(Object.keys(read()).map((key) => [key, 'unknown' as const]));
  const listeners = new Set<() => void>();

  const set = (key: string, value: 'sending' | 'unknown' | null) => {
    const next = { ...state };
    if (value) next[key] = value;
    else delete next[key];
    state = next;
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Without storage the lock still holds while the panel stays open.
    }
    for (const listener of listeners) listener();
  };

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    /** Resolves to null when the pot is busy or waiting to be checked. */
    async adjust(adjustment: Adjustment): Promise<Stock | null> {
      const key = potKey(adjustment.flavorId, adjustment.sizeId);
      if (state[key]) return null;
      set(key, 'sending');
      try {
        const stock = await send(adjustment);
        set(key, null);
        return stock;
      } catch (error) {
        // A rejection by the database proves nothing changed. Switching tracking alone is repeatable.
        const harmless = isErrorCode(toAppError(error).code) || adjustment.delta === 0;
        set(key, harmless ? null : 'unknown');
        throw error;
      }
    },
    /** The seller checked the current value and history. */
    release(key: string) {
      if (state[key] === 'unknown') set(key, null);
    },
  };
}

export type AdjustmentGuard = ReturnType<typeof createAdjustmentGuard>;
