import { LogOut } from 'lucide-react';
import { Outlet } from 'react-router';
import { liveOrders } from '../../core/orders/order.ts';
import { useLiveOrders } from '../live/LiveOrdersProvider.tsx';
import { useSignOut } from '../auth/useSignOut.ts';
import { useStaff } from '../auth/useStaff.ts';
import { Button } from '../shared/Button.tsx';
import { AlertBanner } from './AlertBanner.tsx';
import { ClosedBanner } from './ClosedBanner.tsx';
import { ConnectionIndicator } from './ConnectionIndicator.tsx';
import { NavBar } from './NavBar.tsx';
import { SoundControls } from './SoundControls.tsx';

export function AppLayout() {
  const staff = useStaff();
  const { active } = useLiveOrders();
  const newOrders = active.data ? liveOrders(active.data).filter((order) => order.status === 'new').length : 0;
  const logout = useSignOut();

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <header className="sticky top-0 z-20 flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-line bg-panel px-3 py-2 lg:h-dvh lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-3 lg:overflow-y-auto lg:border-r lg:border-b-0 lg:p-3">
        <img src="/images/logo.png" alt="PROTENICE" className="w-28 lg:mx-auto lg:w-44" />
        <NavBar newOrders={newOrders} role={staff.data?.role} />
        <div className="order-last w-full lg:order-none lg:mt-auto lg:w-auto"><ConnectionIndicator /></div>
        <div className="ml-auto flex items-center gap-1 lg:ml-0 lg:flex-col lg:items-stretch lg:border-t lg:border-line lg:pt-3">
          <div className="hidden items-center gap-2 px-2 lg:flex">
            <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-raised font-display font-bold text-ice">
              {staff.data?.full_name.charAt(0)}
            </span>
            <p className="min-w-0 truncate font-semibold">{staff.data?.full_name}</p>
          </div>
          <SoundControls />
          <Button variant="ghost" className="lg:justify-start" onClick={() => logout.mutate()} pending={logout.isPending} pendingText={null} aria-label="Cerrar sesión">
            <LogOut aria-hidden className="size-5" />
            <span className="hidden lg:inline">Salir</span>
          </Button>
        </div>
      </header>
      <main className="w-full min-w-0 p-3 pb-28 lg:p-6 lg:pb-6">
        <AlertBanner />
        <ClosedBanner />
        <Outlet />
      </main>
    </div>
  );
}
