import * as icons from '../shared/PixelIcons.tsx';

export const NAV_GROUPS = ['Pedidos', 'Tienda', 'Clientes', 'Gestión'] as const;

export interface NavItem {
  group: (typeof NAV_GROUPS)[number];
  to: string;
  label: string;
  icon: icons.Icon;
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
  { group: 'Pedidos', to: '/pedidos', label: 'Pedidos', icon: icons.TicketIcon, badge: true, primary: true },
  { group: 'Pedidos', to: '/pedidos/nuevo', label: 'Nuevo', icon: icons.PlusIcon, primary: true },
  { group: 'Pedidos', to: '/historial', label: 'Historial', icon: icons.ClockIcon, primary: true },
  { group: 'Tienda', to: '/productos', label: 'Productos', icon: icons.ConeIcon },
  { group: 'Tienda', to: '/stock', label: 'Stock', icon: icons.PotIcon },
  { group: 'Tienda', to: '/produccion', label: 'Producción', icon: icons.WhiskIcon },
  { group: 'Clientes', to: '/clientes', label: 'Clientes', icon: icons.PeopleIcon },
  { group: 'Clientes', to: '/club', label: 'Club', icon: icons.CalendarIcon },
  { group: 'Gestión', to: '/resumen', label: 'Resumen', icon: icons.ChartIcon },
  { group: 'Gestión', to: '/configuracion', label: 'Configuración', icon: icons.GearIcon },
];
