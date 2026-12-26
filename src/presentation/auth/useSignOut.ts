import { useMutation } from '@tanstack/react-query';
import { signOut } from '../../core/auth/auth.actions.ts';
import { toAppError } from '../../core/errors/appError.ts';
import { getClient } from '../../core/supabase/client.ts';
import { clearOrderDraft } from '../manualOrder/orderDraft.ts';
import { useToast } from '../shared/Toasts.tsx';

export function useSignOut() {
  const toast = useToast();
  return useMutation({
    mutationFn: () => signOut(getClient()),
    onSuccess: clearOrderDraft,
    onError: (error) => toast({ message: `No pudimos cerrar la sesión. ${toAppError(error).message}`, tone: 'error' }),
  });
}
