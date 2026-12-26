import { createOrderDraft, type OrderDraft } from '../../core/manualOrder/draft.ts';
import { sendManualOrder } from '../../core/manualOrder/manualOrder.actions.ts';
import { getClient } from '../../core/supabase/client.ts';

let draft: OrderDraft | null = null;

/** One draft per tab, outliving the form screen. */
export function getOrderDraft(): OrderDraft {
  draft ??= createOrderDraft({ storage: sessionStorage, send: (key, values) => sendManualOrder(getClient(), key, values) });
  return draft;
}

export function syncOrderDraftSession(userId: string | null): void {
  getOrderDraft().sessionChanged(userId);
}
