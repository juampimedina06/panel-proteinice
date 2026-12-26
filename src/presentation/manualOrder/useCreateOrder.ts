import { useSyncExternalStore } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { ManualOrderValues } from '../../core/manualOrder/manualOrder.ts';
import { getOrderDraft } from './orderDraft.ts';

export function useCreateOrder() {
  const queryClient = useQueryClient();
  const draft = getOrderDraft();
  const state = useSyncExternalStore(draft.subscribe, draft.getState);
  const submit = (values: ManualOrderValues) =>
    draft.submit(values).finally(() => void queryClient.invalidateQueries({ queryKey: ['orders'] }));
  return { ...state, submit, save: draft.save, discard: draft.discard, dismissSaved: draft.dismissSaved };
}
