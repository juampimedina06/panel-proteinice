import { Navigate, Outlet, useLocation } from 'react-router';
import { resolveStaffGate } from '../../core/auth/staff.ts';
import { Button } from '../shared/Button.tsx';
import { ShellSkeleton } from '../app/routeSkeletons.tsx';
import { loadError } from '../shared/loadError.ts';
import { ErrorState } from '../shared/States.tsx';
import { useUserId } from './AuthProvider.tsx';
import { useSignOut } from './useSignOut.ts';
import { useStaff } from './useStaff.ts';

export function RequireStaff() {
  const userId = useUserId();
  const staff = useStaff();
  const location = useLocation();
  const logout = useSignOut();
  const gate = resolveStaffGate({ userId, staff: staff.data, failed: Boolean(userId && loadError(staff)) });

  switch (gate) {
    case 'loading':
      return <ShellSkeleton pathname={location.pathname} />;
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
            <ErrorState error={loadError(staff)} onRetry={() => void staff.refetch()} />
          )}
          <Button onClick={() => logout.mutate()} pending={logout.isPending} pendingText="Saliendo…">Cerrar sesión</Button>
        </main>
      );
  }
}
