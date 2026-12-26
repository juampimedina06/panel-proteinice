import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchStaffList } from '../../core/auth/auth.actions.ts';
import { addStaffByEmail, setStaffMember } from '../../core/staff/staff.actions.ts';
import { getClient } from '../../core/supabase/client.ts';
import { useToast } from '../shared/Toasts.tsx';

export function useMembers() {
  return useQuery({
    queryKey: ['staff', 'list'],
    queryFn: async () => (await fetchStaffList(getClient())).sort((a, b) => a.full_name.localeCompare(b.full_name, 'es')),
  });
}

/** Errors are shown where the form is; `['staff']` also re-checks the signed-in user's own access. */
function useStaffWrite<V>(write: (variables: V) => Promise<unknown>, done: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: write,
    onSuccess: () => toast({ message: done, tone: 'success' }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['staff'] }),
  });
}

export const useMemberUpdate = () =>
  useStaffWrite((input: Parameters<typeof setStaffMember>[1]) => setStaffMember(getClient(), input), 'Cambios guardados.');

export const useMemberAdd = () =>
  useStaffWrite((input: Parameters<typeof addStaffByEmail>[1]) => addStaffByEmail(getClient(), input), 'Listo: ya puede ingresar al panel.');
