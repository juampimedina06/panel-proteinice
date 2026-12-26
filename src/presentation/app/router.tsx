import { createBrowserRouter, Navigate } from 'react-router';
import { LoginPage } from '../auth/LoginPage.tsx';
import { RequireStaff } from '../auth/RequireStaff.tsx';
import { AppLayout } from '../layout/AppLayout.tsx';
import { LiveOrdersProvider } from '../live/LiveOrdersProvider.tsx';
import { HistoryPage } from '../orders/HistoryPage.tsx';
import { OrdersPage } from '../orders/OrdersPage.tsx';

export const router = createBrowserRouter([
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
          { path: '/pedidos', element: <OrdersPage /> },
          { path: '/historial', element: <HistoryPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/pedidos" replace /> },
]);
