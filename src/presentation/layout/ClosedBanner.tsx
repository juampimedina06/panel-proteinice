import { Store } from 'lucide-react';
import { Link } from 'react-router';
import { useSettings } from '../settings/useSettings.ts';

/** On every screen while the web store is closed, so nobody forgets to open it again. */
export function ClosedBanner() {
  const settings = useSettings();
  if (settings.data?.orders_open !== false) return null;
  return (
    <div role="status" data-tone="warn" className="notice mb-4 flex-wrap items-center">
      <Store aria-hidden className="size-6 text-amber" />
      <p className="min-w-48 flex-1 font-bold">La tienda web está cerrada: no entran pedidos por la web.</p>
      <Link to="/configuracion" className="inline-flex min-h-11 items-center font-semibold text-ice underline">Ver configuración</Link>
    </div>
  );
}
