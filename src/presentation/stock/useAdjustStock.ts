import { useSyncExternalStore } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toAppError } from '../../core/errors/appError.ts';
import { createAdjustmentGuard, type AdjustmentGuard } from '../../core/stock/adjustmentGuard.ts';
import { adjustStock, type Adjustment } from '../../core/stock/stock.actions.ts';
import { getClient } from '../../core/supabase/client.ts';
import { useToast } from '../shared/Toasts.tsx';

let guard: AdjustmentGuard | null = null;

/** One guard per tab, so leaving the screen does not release a locked pot. */
function getGuard(): AdjustmentGuard {
  guard ??= createAdjustmentGuard({ storage: localStorage, send: (adjustment) => adjustStock(getClient(), adjustment) });
  return guard;
}

export function useAdjustStock() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const current = getGuard();
  const state = useSyncExternalStore(current.subscribe, current.getState);

  /** Resolves to true only when the change was saved. */
  const adjust = async (adjustment: Adjustment, done: string): Promise<boolean> => {
    try {
      const saved = await current.adjust(adjustment);
      if (saved) toast({ message: done, tone: 'success' });
      return saved !== null;
    } catch (error) {
      toast({ message: toAppError(error).message, tone: 'error' });
      return false;
    } finally {
      void queryClient.invalidateQueries({ queryKey: ['stock'] });
    }
  };
  return { state, adjust, release: current.release };
}
