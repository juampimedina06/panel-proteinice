import { Navigate, Outlet, useLocation } from 'react-router';
import { useMutation } from '@tanstack/react-query';
import { signOut } from '../../core/auth/auth.actions.ts';
import { resolveStaffGate } from '../../core/auth/staff.ts';
import { getClient } from '../../core/supabase/client.ts';
import { Button } from '../shared/Button.tsx';
import { ErrorState, Loading } from '../shared/States.tsx';
import { useUserId } from './AuthProvider.tsx';
import { useStaff } from './useStaff.ts';

export function RequireStaff() {
  const userId = useUserId();
  const staff = useStaff();
  const location = useLocation();
  const logout = useMutation({ mutationFn: () => signOut(getClient()) });
  const gate = resolveStaffGate({ userId, staff: staff.data, failed: staff.isError });

  switch (gate) {
    case 'loading':
      return <Loading label="Verificando tu acceso…" />;
    case 'signed_out':
      return <Navigate to="/ingresar" replace state={{ from: location.pathname + location.search }} />;
    case 'allowed':
      return <Outlet />;
    default:
      return (
        <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 p-6">
          {gate === 'denied' ? (
            <div role="alert" className="panel flex flex-col gap-2">
              <h1 className="text-xl font-bold">Sin acceso al panel</h1>
              <p className="text-muted">
                Este usuario no está habilitado como vendedor o fue desactivado. Pedile acceso a quien administra la tienda.
              </p>
            </div>
          ) : (
            <ErrorState error={staff.error} onRetry={() => void staff.refetch()} />
          )}
          <Button onClick={() => logout.mutate()} pending={logout.isPending}>Cerrar sesión</Button>
        </main>
      );
  }
}
