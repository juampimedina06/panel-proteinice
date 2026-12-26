import { ClipboardList, History, type LucideIcon } from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Match the path exactly instead of its whole subtree. */
  end?: boolean;
  /** Shows the live count of new orders. */
  badge?: boolean;
}

/** Only screens that exist. Add new sections here. */
export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/pedidos', label: 'Pedidos', icon: ClipboardList, badge: true },
  { to: '/historial', label: 'Historial', icon: History },
];
