import { ClipboardList, History, PlusCircle, type LucideIcon } from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Shows the live count of new orders. */
  badge?: boolean;
}

/** The most specific item containing the path, so nested screens highlight one entry only. */
export function activeItem(pathname: string): string | undefined {
  return NAV_ITEMS.filter(({ to }) => pathname === to || pathname.startsWith(`${to}/`))
    .sort((a, b) => b.to.length - a.to.length)[0]?.to;
}

/** Only screens that exist. Add new sections here. */
export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/pedidos', label: 'Pedidos', icon: ClipboardList, badge: true },
  { to: '/pedidos/nuevo', label: 'Nuevo', icon: PlusCircle },
  { to: '/historial', label: 'Historial', icon: History },
];
