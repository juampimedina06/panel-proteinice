import { useMutation } from '@tanstack/react-query';
import { LogOut } from 'lucide-react';
import { Link, Outlet, useLocation } from 'react-router';
import { signOut } from '../../core/auth/auth.actions.ts';
import { getClient } from '../../core/supabase/client.ts';
import { useLiveOrders } from '../live/LiveOrdersProvider.tsx';
import { useStaff } from '../auth/useStaff.ts';
import { Button } from '../shared/Button.tsx';
import { AlertBanner } from './AlertBanner.tsx';
import { ConnectionIndicator } from './ConnectionIndicator.tsx';
import { SoundControls } from './SoundControls.tsx';
import { activeItem, NAV_ITEMS } from './navigation.ts';

export function AppLayout() {
  const staff = useStaff();
  const { active } = useLiveOrders();
  const current = activeItem(useLocation().pathname);
  const newOrders = active.data?.filter((order) => order.status === 'new').length ?? 0;
  const logout = useMutation({ mutationFn: () => signOut(getClient()) });

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[14rem_minmax(0,1fr)]">
      <header className="sticky top-0 z-20 flex flex-wrap items-center gap-2 border-b border-line bg-navy px-3 py-2 lg:h-dvh lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-4 lg:border-r lg:border-b-0 lg:p-4">
        <img src="/images/logo.png" alt="PROTENICE" className="w-28 lg:w-full" />
        <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-panel pb-[env(safe-area-inset-bottom)] lg:static lg:flex-col lg:gap-1 lg:border-0 lg:bg-transparent">
          {NAV_ITEMS.map(({ to, label, icon: Icon, badge }) => (
            <Link key={to} to={to} aria-current={current === to ? 'page' : undefined}
              className={`relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-lg px-2 text-sm font-semibold lg:min-h-11 lg:flex-none lg:flex-row lg:justify-start lg:gap-3 ${current === to ? 'bg-raised text-ice' : 'text-muted hover:text-ink'}`}>
              <Icon aria-hidden className="size-5" />
              {label}
              {badge && newOrders > 0 && (
                <span className="absolute top-1 left-[58%] rounded-full bg-amber px-2 text-sm font-bold text-navy lg:static lg:ml-auto">
                  {newOrders}<span className="sr-only"> nuevos</span>
                </span>
              )}
            </Link>
          ))}
        </nav>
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
        <Outlet />
      </main>
    </div>
  );
}
