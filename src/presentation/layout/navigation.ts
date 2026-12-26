import { CalendarCheck, ChartColumn, ChefHat, ClipboardList, History, IceCreamCone, Package, PlusCircle, Settings, Users, type LucideIcon } from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Shows the live count of new orders. */
  badge?: boolean;
  /** Stays in the phone bottom bar; the rest go behind "Más". */
  primary?: boolean;
}

/** The most specific item containing the path, so nested screens highlight one entry only. */
export function activeItem(pathname: string): string | undefined {
  return NAV_ITEMS.filter(({ to }) => pathname === to || pathname.startsWith(`${to}/`))
    .sort((a, b) => b.to.length - a.to.length)[0]?.to;
}

/** Only screens that exist. Add new sections here. */
export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/pedidos', label: 'Pedidos', icon: ClipboardList, badge: true, primary: true },
  { to: '/pedidos/nuevo', label: 'Nuevo', icon: PlusCircle, primary: true },
  { to: '/historial', label: 'Historial', icon: History, primary: true },
  { to: '/productos', label: 'Productos', icon: IceCreamCone },
  { to: '/stock', label: 'Stock', icon: Package },
  { to: '/produccion', label: 'Producción', icon: ChefHat },
  { to: '/clientes', label: 'Clientes', icon: Users },
  { to: '/club', label: 'Club', icon: CalendarCheck },
  { to: '/resumen', label: 'Resumen', icon: ChartColumn },
  { to: '/configuracion', label: 'Configuración', icon: Settings },
];
