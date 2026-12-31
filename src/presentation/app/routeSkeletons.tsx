/* What each route shows while its code downloads or the session is checked: the real header plus shapes. */
import type { ReactNode } from 'react';
import { PageHeader } from '../shared/PageHeader.tsx';
import * as shapes from '../shared/screenSkeletons.tsx';
import { Bone, SkeletonRegion, times } from '../shared/Skeleton.tsx';

function screen(title: string, content: ReactNode) {
  return (label?: string) => (
    <>
      <PageHeader title={title} help={<Bone className="mt-1 h-4 w-64 max-w-full" />} />
      <SkeletonRegion {...(label && { label })}>{content}</SkeletonRegion>
    </>
  );
}

const controls = <Bone className="mb-5 h-13 w-full" />;

export const ROUTE_SKELETONS = {
  '/pedidos': screen('Pedidos', <shapes.BoardBones />),
  '/pedidos/nuevo': screen('Nuevo pedido', <shapes.ManualBones />),
  '/historial': screen('Historial', <><Bone className="mb-5 h-56 w-full" /><shapes.OrderGridBones /></>),
  '/productos': screen('Productos', <shapes.ProductsBones />),
  '/stock': screen('Stock', <shapes.StockGridBones />),
  '/produccion': screen('Producción', <>{controls}<shapes.ProductionBones /></>),
  '/clientes': screen('Clientes', <><Bone className="mb-5 h-25 w-full" /><shapes.CustomersBones /></>),
  '/clientes/:id': (label?: string) => <SkeletonRegion {...(label && { label })}><shapes.CustomerBones /></SkeletonRegion>,
  '/club': screen('Club', <>{controls}<shapes.DeliveryBones count={3} /></>),
  '/resumen': screen('Resumen', <>{controls}<shapes.SalesBones /></>),
  '/configuracion': screen('Configuración', <shapes.SettingsStoreBones />),
  '/costos': screen('Costos', <>{controls}<shapes.CostsBones /></>),
};

/** The skeleton of the screen an address belongs to. */
function forPath(pathname: string, label: string) {
  if (/^\/clientes\/[^/]+/.test(pathname)) return ROUTE_SKELETONS['/clientes/:id'](label);
  const match = Object.keys(ROUTE_SKELETONS)
    .filter((path) => pathname === path || pathname.startsWith(`${path}/`))
    .sort((a, b) => b.length - a.length)[0] as keyof typeof ROUTE_SKELETONS | undefined;
  // An order opens over its list, so the list is what gets drawn behind it.
  const path = pathname.startsWith('/pedidos/') && !pathname.startsWith('/pedidos/nuevo') ? '/pedidos' : match;
  return ROUTE_SKELETONS[path ?? '/pedidos'](label);
}

/** The panel frame with its navigation, drawn while the session is being checked. */
export function ShellSkeleton({ pathname }: { pathname: string }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <header className="sticky top-0 z-20 flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-line bg-panel px-3 py-2 lg:h-dvh lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-3 lg:border-r lg:border-b-0 lg:p-3">
        <img src="/images/logo.png" alt="PROTENICE" className="w-28 lg:mx-auto lg:w-44" />
        <div aria-hidden className="hidden flex-col gap-3 pt-3 lg:flex">{times(10, (index) => <Bone key={index} className="h-10 w-full" />)}</div>
        <div aria-hidden className="ml-auto lg:hidden"><Bone className="h-11 w-24" /></div>
        <div aria-hidden className="w-full lg:hidden"><Bone className="h-5 w-24" /></div>
      </header>
      <main className="w-full min-w-0 p-3 pb-28 lg:p-6 lg:pb-6">{forPath(pathname, 'Verificando tu acceso…')}</main>
      <div aria-hidden className="fixed inset-x-0 bottom-0 flex gap-1 border-t border-line bg-panel p-1 lg:hidden">
        {times(4, (index) => <Bone key={index} className="h-14 flex-1" />)}
      </div>
    </div>
  );
}
