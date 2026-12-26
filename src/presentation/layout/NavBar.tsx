import { useState } from 'react';
import { Ellipsis } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { Dialog } from '../shared/Dialog.tsx';
import { activeItem, NAV_ITEMS } from './navigation.ts';

const entry = (selected: boolean) =>
  `relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-lg px-2 text-sm font-semibold lg:min-h-11 lg:flex-none lg:flex-row lg:justify-start lg:gap-3 ${selected ? 'bg-raised text-ice' : 'text-muted hover:text-ink'}`;

/** Sidebar on desktop; on phones a bottom bar whose secondary screens open from "Más". */
export function NavBar({ newOrders }: { newOrders: number }) {
  const current = activeItem(useLocation().pathname);
  const [open, setOpen] = useState(false);
  const rest = NAV_ITEMS.filter((item) => !item.primary);

  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-panel pb-[env(safe-area-inset-bottom)] lg:static lg:flex-col lg:gap-1 lg:border-0 lg:bg-transparent">
      {NAV_ITEMS.map(({ to, label, icon: Icon, badge, primary }) => (
        <Link key={to} to={to} aria-current={current === to ? 'page' : undefined}
          className={`${entry(current === to)} ${primary ? '' : 'max-lg:hidden'}`}>
          <Icon aria-hidden className="size-5" />
          {label}
          {badge && newOrders > 0 && (
            <span className="absolute top-1 left-[58%] rounded-full bg-amber px-2 text-sm font-bold text-navy lg:static lg:ml-auto">
              {newOrders}<span className="sr-only"> nuevos</span>
            </span>
          )}
        </Link>
      ))}
      <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}
        className={`${entry(rest.some((item) => item.to === current))} lg:hidden`}>
        <Ellipsis aria-hidden className="size-5" />
        Más
      </button>
      {open && (
        <Dialog variant="modal" title="Más secciones" onClose={() => setOpen(false)}>
          <ul className="flex flex-col gap-1">
            {rest.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <Link to={to} onClick={() => setOpen(false)} aria-current={current === to ? 'page' : undefined}
                  className={`flex min-h-12 items-center gap-3 rounded-lg px-3 font-semibold ${current === to ? 'bg-raised text-ice' : 'hover:bg-raised'}`}>
                  <Icon aria-hidden className="size-5" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </Dialog>
      )}
    </nav>
  );
}
