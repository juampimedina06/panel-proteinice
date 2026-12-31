import { createBrowserRouter, Navigate, Outlet, type RouteObject } from 'react-router';
import { LoginPage } from '../auth/LoginPage.tsx';
import { RequireStaff } from '../auth/RequireStaff.tsx';
import { AppLayout } from '../layout/AppLayout.tsx';
import { LiveOrdersProvider } from '../live/LiveOrdersProvider.tsx';
import { OrderDetailRoute } from '../orderDetail/OrderDetailRoute.tsx';
import { OrdersPage } from '../orders/OrdersPage.tsx';
import { ToastProvider } from '../shared/Toasts.tsx';
import { lazyScreen } from './lazyScreen.tsx';
import { ROUTE_SKELETONS as skeletons } from './routeSkeletons.tsx';
import { ScreenError } from './ScreenError.tsx';

/** Toasts can hold links, so their provider must live inside the router. */
export function RootLayout() {
  return <ToastProvider><Outlet /></ToastProvider>;
}

/** Screens that can open an order over themselves. */
const orderDetail: RouteObject[] = [{ path: ':orderId', element: <OrderDetailRoute /> }];

/** The live board is what sellers need at once; everything else is downloaded when opened. */
const screens: RouteObject[] = [
  { path: '/pedidos', element: <OrdersPage />, children: orderDetail },
  {
    path: '/pedidos/nuevo',
    element: lazyScreen(() => import('../manualOrder/ManualOrderPage.tsx').then((m) => ({ default: m.ManualOrderPage })), skeletons['/pedidos/nuevo']()),
  },
  {
    path: '/historial',
    element: lazyScreen(() => import('../orders/HistoryPage.tsx').then((m) => ({ default: m.HistoryPage })), skeletons['/historial']()),
    children: orderDetail,
  },
  { path: '/productos', element: lazyScreen(() => import('../products/ProductsPage.tsx'), skeletons['/productos']()) },
  { path: '/stock', element: lazyScreen(() => import('../stock/StockPage.tsx'), skeletons['/stock']()) },
  { path: '/produccion', element: lazyScreen(() => import('../production/ProductionPage.tsx'), skeletons['/produccion']()), children: orderDetail },
  { path: '/clientes', element: lazyScreen(() => import('../customers/CustomersPage.tsx'), skeletons['/clientes']()) },
  { path: '/clientes/:customerId', element: lazyScreen(() => import('../customers/CustomerPage.tsx'), skeletons['/clientes/:id']()), children: orderDetail },
  { path: '/resumen', element: lazyScreen(() => import('../summary/SummaryPage.tsx'), skeletons['/resumen']()) },
  { path: '/configuracion', element: lazyScreen(() => import('../settings/SettingsPage.tsx'), skeletons['/configuracion']()) },
  { path: '/costos', element: lazyScreen(() => import('../costs/CostsPage.tsx'), skeletons['/costos']()) },
  { path: '/club', element: lazyScreen(() => import('../club/ClubPage.tsx'), skeletons['/club']()), children: orderDetail },
];

const routes: RouteObject[] = [
  { path: '/ingresar', element: <LoginPage /> },
  {
    element: <RequireStaff />,
    children: [
      {
        element: (
          <LiveOrdersProvider>
            <AppLayout />
          </LiveOrdersProvider>
        ),
        children: [{ errorElement: <ScreenError />, children: screens }],
      },
    ],
  },
  { path: '*', element: <Navigate to="/pedidos" replace /> },
];

export const router = createBrowserRouter([{ element: <RootLayout />, children: routes }]);
