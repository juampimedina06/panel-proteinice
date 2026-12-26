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
    <div className="min-h-dvh lg:grid lg:grid-cols-[14rem_minmax(0,1fr)]">
      <header className="sticky top-0 z-20 flex flex-wrap items-center gap-2 border-b border-line bg-navy px-3 py-2 lg:h-dvh lg:flex-col lg:flex-nowrap lg:overflow-y-auto lg:items-stretch lg:gap-4 lg:border-r lg:border-b-0 lg:p-4">
        <img src="/images/logo.png" alt="PROTENICE" className="w-28 lg:w-full" />
        <NavBar newOrders={newOrders} />
        <div className="order-last w-full lg:order-none lg:w-auto"><ConnectionIndicator /></div>
        <div className="ml-auto flex items-center gap-2 lg:mt-auto lg:ml-0 lg:flex-col lg:items-stretch">
          <p className="hidden truncate text-sm text-muted lg:block">{staff.data?.full_name}</p>
          <SoundControls />
          <Button variant="ghost" onClick={() => logout.mutate()} pending={logout.isPending} aria-label="Cerrar sesión">
            <LogOut aria-hidden className="size-5" />
            <span className="hidden lg:inline">Salir</span>
          </Button>
        </div>
      </header>
      <main className="min-w-0 p-3 pb-24 lg:p-6">
        <AlertBanner />
        <ClosedBanner />
        <Outlet />
      </main>
    </div>
  );
}
