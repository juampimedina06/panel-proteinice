import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { LoginPage } from '../auth/LoginPage.tsx';
import { RequireStaff } from '../auth/RequireStaff.tsx';
import { AppLayout } from '../layout/AppLayout.tsx';
import { LiveOrdersProvider } from '../live/LiveOrdersProvider.tsx';
import { ManualOrderPage } from '../manualOrder/ManualOrderPage.tsx';
import { OrderDetailRoute } from '../orderDetail/OrderDetailRoute.tsx';
import { HistoryPage } from '../orders/HistoryPage.tsx';
import { OrdersPage } from '../orders/OrdersPage.tsx';
import { RootLayout } from './RootLayout.tsx';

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
        children: [
          { path: '/pedidos', element: <OrdersPage />, children: [{ path: ':orderId', element: <OrderDetailRoute /> }] },
          { path: '/pedidos/nuevo', element: <ManualOrderPage /> },
          { path: '/historial', element: <HistoryPage />, children: [{ path: ':orderId', element: <OrderDetailRoute /> }] },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/pedidos" replace /> },
];

export const router = createBrowserRouter([{ element: <RootLayout />, children: routes }]);
