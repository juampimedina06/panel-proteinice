import { z } from 'zod';
import { toAppError } from '../errors/appError.ts';
import { isErrorCode } from '../errors/errorMessages.ts';
import { newId } from '../id.ts';
import { DELIVERY_MODES } from '../orders/order.ts';
import type { CreatedOrder } from './manualOrder.actions.ts';
import { EMPTY_ORDER, manualOrderArgs, type ManualOrderValues } from './manualOrder.ts';

const STORAGE_KEY = 'protenice.manualOrder';

/** Loose on purpose: a half typed form is a valid draft. */
const persistedSchema = z.object({
  key: z.string().min(8),
  values: z.object({
    name: z.string(),
    phone: z.string(),
    mode: z.enum(DELIVERY_MODES),
    address: z.string(),
    note: z.string(),
    internalNote: z.string(),
    items: z.record(z.string(), z.number()),
  }),
  /** Contents sent with this key whose outcome is unknown. */
  unconfirmed: z.array(z.string()),
  /** User who was signed in while it was written. */
  owner: z.string().optional(),
});

export interface SavedOrder extends CreatedOrder {
  /** An earlier attempt was what got saved, so later edits are not in it. */
  changesMayBeMissing: boolean;
}

export interface DraftError {
  code: string;
  message: string;
  detail: string | null;
}

export interface DraftState {
  values: ManualOrderValues;
  pending: boolean;
  saved: SavedOrder | null;
  /** Why the last attempt failed, kept here so it shows even if the form was closed meanwhile. */
  error: DraftError | null;
  /** Bumped when the values are replaced from here, so the form resets. */
  revision: number;
}

interface Options {
  storage: Pick<Storage, 'getItem' | 'setItem'>;
  send: (key: string, values: ManualOrderValues) => Promise<CreatedOrder>;
  generateKey?: () => string;
}

function fingerprint(values: ManualOrderValues): string {
  const args = manualOrderArgs('', values);
  return JSON.stringify({ ...args, p_items: Object.entries(args.p_items).sort(([a], [b]) => a.localeCompare(b)) });
}

/**
 * The manual order being written and its idempotency key live together for the browser session,
 * so leaving the form and retrying cannot create the same order twice. The key is renewed only
 * when the server confirms or the seller discards the draft.
 */
export function createOrderDraft({ storage, send, generateKey = newId }: Options) {
  const fresh = (owner?: string) => ({
    key: generateKey(), values: EMPTY_ORDER, unconfirmed: [] as string[], ...(owner !== undefined && { owner }),
  });
  const read = () => {
    try {
      return persistedSchema.safeParse(JSON.parse(storage.getItem(STORAGE_KEY) ?? 'null')).data ?? null;
    } catch {
      return null;
    }
  };
  let persisted: z.infer<typeof persistedSchema> = read() ?? fresh();
  let state: DraftState = { values: persisted.values, pending: false, saved: null, error: null, revision: 0 };
  const listeners = new Set<() => void>();

  const write = () => {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      // Without storage the draft still lasts while the panel stays open.
    }
  };
  const update = (change: Partial<DraftState>) => {
    state = { ...state, ...change };
    for (const listener of listeners) listener();
  };
  const reset = (owner: string | undefined, values: ManualOrderValues = EMPTY_ORDER) => {
    persisted = { ...fresh(owner), values };
    write();
    update({ values, saved: null, error: null, revision: state.revision + 1 });
  };
  write();

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    save(values: ManualOrderValues) {
      // Saving what is already there must not notify, or the form would re-render forever.
      if (JSON.stringify(values) === JSON.stringify(persisted.values)) return;
      persisted = { ...persisted, values };
      write();
      update({ values });
    },
    discard() {
      if (!state.pending) reset(persisted.owner);
    },
    /** Replaces the draft with a new one, e.g. for a known customer. Refused while sending. */
    prefill(values: Partial<ManualOrderValues>): boolean {
      if (state.pending) return false;
      reset(persisted.owner, { ...EMPTY_ORDER, ...values });
      return true;
    },
    /**
     * Call with every auth change. Any end of session, or another user, drops the customer data
     * (an expired session or a sign-in from another tab too, not only the sign-out button).
     */
    sessionChanged(userId: string | null) {
      if (userId === null) return reset(undefined);
      if (persisted.owner === userId) return;
      if (persisted.owner !== undefined) return reset(userId);
      persisted = { ...persisted, owner: userId };
      write();
    },
    dismissError() {
      if (state.error) update({ error: null });
    },
    dismissSaved() {
      if (state.saved && !state.saved.changesMayBeMissing) update({ saved: null });
    },
    /** Resolves to null when an attempt is already on its way. */
    async submit(values: ManualOrderValues): Promise<SavedOrder | null> {
      if (state.pending) return null;
      const { key } = persisted;
      const current = fingerprint(values);
      const earlier = persisted.unconfirmed.filter((sent) => sent !== current);
      persisted = { ...persisted, unconfirmed: [...earlier, current] };
      write();
      update({ pending: true, saved: null, error: null });
      try {
        const created = await send(key, values);
        const saved = { ...created, changesMayBeMissing: created.replayed && earlier.length > 0 };
        // The draft was cleared meanwhile (sign out): leave the new one alone.
        if (persisted.key !== key) return saved;
        if (saved.changesMayBeMissing) {
          persisted = { ...persisted, key: generateKey(), unconfirmed: [] };
          write();
        } else {
          reset(persisted.owner);
        }
        update({ saved });
        return saved;
      } catch (error) {
        const { code, message, detail } = toAppError(error);
        // If the draft was cleared meanwhile, the failure belongs to nobody on this screen.
        if (persisted.key === key) {
          // A rejection by the database proves this content was not saved.
          if (isErrorCode(code)) {
            persisted = { ...persisted, unconfirmed: earlier };
            write();
          }
          update({ error: { code, message, detail } });
        }
        throw error;
      } finally {
        update({ pending: false });
      }
    },
  };
}

export type OrderDraft = ReturnType<typeof createOrderDraft>;
