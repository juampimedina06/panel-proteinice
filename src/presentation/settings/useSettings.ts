import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toAppError } from '../../core/errors/appError.ts';
import { fetchCandidates, fetchSettings, updateCandidate, updateSettings } from '../../core/settings/settings.actions.ts';
import type { Candidate, StoreSettings } from '../../core/settings/settings.ts';
import { getClient } from '../../core/supabase/client.ts';
import { useToast } from '../shared/Toasts.tsx';

export function useSettings() {
  return useQuery({ queryKey: ['settings', 'store'], queryFn: () => fetchSettings(getClient()), refetchInterval: 60_000 });
}

export function useCandidates() {
  return useQuery({ queryKey: ['settings', 'candidates'], queryFn: () => fetchCandidates(getClient()) });
}

/** A save that changed nothing is an error, and either way the current values are read again. */
function useSave<V>(save: (variables: V) => Promise<unknown>, done: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: save,
    onSuccess: () => toast({ message: done, tone: 'success' }),
    onError: (error) => toast({ message: toAppError(error).message, tone: 'error' }),
    onSettled: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: ['settings'] }),
      queryClient.invalidateQueries({ queryKey: ['reports', 'votes'] }),
    ]),
  });
}

export function useSettingsMutation() {
  return useSave(
    ({ expected, changes }: { expected: Partial<StoreSettings>; changes: Partial<StoreSettings> }) =>
      updateSettings(getClient(), expected, changes),
    'Guardado. La tienda lo muestra en medio minuto.',
  );
}

export function useCandidateMutation() {
  return useSave(
    ({ id, expected, changes }: { id: string; expected: Partial<Candidate>; changes: Partial<Candidate> }) =>
      updateCandidate(getClient(), id, expected, changes),
    'Guardado. La tienda lo muestra en medio minuto.',
  );
}
