import { useState } from 'react';
import { Ellipsis } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { Dialog } from '../shared/Dialog.tsx';
import type { Staff } from '../../core/auth/staff.ts';
import { activeItem, NAV_GROUPS, navItems, type NavItem } from './navigation.ts';

const entry = (selected: boolean) =>
  `relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-2 text-sm font-bold transition lg:min-h-11 lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:px-3 ${
    selected ? 'bg-raised text-ink lg:shadow-card [&>svg]:text-ice' : 'text-muted hover:bg-panel hover:text-ink'
  }`;

/** "Nuevo" stands out in both bars: loading an order by hand is the most frequent action. */
function ItemIcon({ icon: Icon, create }: { icon: NavItem['icon']; create: boolean }) {
  if (!create) return <Icon />;
  return (
    <span aria-hidden className="grid size-11 place-items-center rounded-full bg-ice text-navy shadow-card max-lg:-mt-5 max-lg:border-4 max-lg:border-panel lg:size-7">
      <Icon className="size-6 lg:size-4" />
    </span>
  );
}

/** Sidebar on desktop; on phones a bottom bar whose secondary screens open from "Más". */
export function NavBar({ newOrders, role }: { newOrders: number; role: Staff['role'] | undefined }) {
  const current = activeItem(useLocation().pathname);
  const [open, setOpen] = useState(false);
  const items = navItems(role);
  const rest = items.filter((item) => !item.primary);

  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-30 flex gap-1 border-t border-line bg-panel px-1 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] shadow-overlay lg:static lg:flex-col lg:gap-1 lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
      {NAV_GROUPS.map((group) => (
        <div key={group} className="contents">
          <p className="hidden px-3 pt-3 pb-1 text-sm font-semibold text-muted lg:block">{group}</p>
          {items.filter((item) => item.group === group).map(({ to, label, icon, badge, primary }) => (
            <Link key={to} to={to} aria-current={current === to ? 'page' : undefined}
              className={`${entry(current === to)} ${primary ? '' : 'max-lg:hidden'}`}>
              <ItemIcon icon={icon} create={to === '/pedidos/nuevo'} />
              {label}
              {badge && newOrders > 0 && (
                <span className="absolute top-0.5 left-[58%] min-w-6 rounded-full bg-amber px-1.5 text-center text-sm font-bold text-navy lg:static lg:ml-auto">
                  {newOrders}<span className="sr-only"> nuevos</span>
                </span>
              )}
            </Link>
          ))}
        </div>
      ))}
      <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}
        className={`${entry(rest.some((item) => item.to === current))} lg:hidden`}>
        <Ellipsis aria-hidden className="size-5" />
        Más
      </button>
      {open && (
        <Dialog variant="modal" title="Más secciones" onClose={() => setOpen(false)}>
          <ul className="grid grid-cols-2 gap-2">
            {rest.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <Link to={to} onClick={() => setOpen(false)} aria-current={current === to ? 'page' : undefined}
                  className={`btn btn-secondary min-h-20 w-full flex-col ${current === to ? 'border-ice!' : ''}`}>
                  <Icon className="size-6 text-ice" />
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
