import { CalendarCheck, ChartColumn, ChefHat, ClipboardList, History, IceCreamCone, Package, PlusCircle, Settings, Users, type LucideIcon } from 'lucide-react';

export const NAV_GROUPS = ['Pedidos', 'Tienda', 'Clientes', 'Gestión'] as const;

export interface NavItem {
  group: (typeof NAV_GROUPS)[number];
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
  { group: 'Pedidos', to: '/pedidos', label: 'Pedidos', icon: ClipboardList, badge: true, primary: true },
  { group: 'Pedidos', to: '/pedidos/nuevo', label: 'Nuevo', icon: PlusCircle, primary: true },
  { group: 'Pedidos', to: '/historial', label: 'Historial', icon: History, primary: true },
  { group: 'Tienda', to: '/productos', label: 'Productos', icon: IceCreamCone },
  { group: 'Tienda', to: '/stock', label: 'Stock', icon: Package },
  { group: 'Tienda', to: '/produccion', label: 'Producción', icon: ChefHat },
  { group: 'Clientes', to: '/clientes', label: 'Clientes', icon: Users },
  { group: 'Clientes', to: '/club', label: 'Club', icon: CalendarCheck },
  { group: 'Gestión', to: '/resumen', label: 'Resumen', icon: ChartColumn },
  { group: 'Gestión', to: '/configuracion', label: 'Configuración', icon: Settings },
];
