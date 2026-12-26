import { useSyncExternalStore } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { ManualOrderValues } from '../../core/manualOrder/manualOrder.ts';
import { invalidateOrderData } from '../live/invalidate.ts';
import { getOrderDraft } from './orderDraft.ts';

/** The manual order draft of this session, plus its actions. */
export function useOrderDraft() {
  const queryClient = useQueryClient();
  const draft = getOrderDraft();
  const state = useSyncExternalStore(draft.subscribe, draft.getState);
  const submit = (values: ManualOrderValues) =>
    draft.submit(values).finally(() => invalidateOrderData(queryClient));
  return { ...state, submit, save: draft.save, discard: draft.discard, dismissSaved: draft.dismissSaved, dismissError: draft.dismissError };
}
