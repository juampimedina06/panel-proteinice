import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createSubmitter } from '../../core/manualOrder/manualOrder.actions.ts';
import { getClient } from '../../core/supabase/client.ts';

export function useCreateOrder() {
  const queryClient = useQueryClient();
  // Holds the idempotency key for as long as this form is open.
  const [submit] = useState(() => createSubmitter(getClient()));
  return useMutation({
    mutationFn: submit,
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['orders'] }),
  });
}
