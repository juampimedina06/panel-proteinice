import { createBrowserRouter, Navigate, Outlet, type RouteObject } from 'react-router';
import { LoginPage } from '../auth/LoginPage.tsx';
import { RequireStaff } from '../auth/RequireStaff.tsx';
import { AppLayout } from '../layout/AppLayout.tsx';
import ClubPage from '../club/ClubPage.tsx';
import CustomerPage from '../customers/CustomerPage.tsx';
import CustomersPage from '../customers/CustomersPage.tsx';
import { LiveOrdersProvider } from '../live/LiveOrdersProvider.tsx';
import { ManualOrderPage } from '../manualOrder/ManualOrderPage.tsx';
import { OrderDetailRoute } from '../orderDetail/OrderDetailRoute.tsx';
import { HistoryPage } from '../orders/HistoryPage.tsx';
import { OrdersPage } from '../orders/OrdersPage.tsx';
import ProductionPage from '../production/ProductionPage.tsx';
import ProductsPage from '../products/ProductsPage.tsx';
import StockPage from '../stock/StockPage.tsx';
import { ToastProvider } from '../shared/Toasts.tsx';

/** Toasts can hold links, so their provider must live inside the router. */
export function RootLayout() {
  return <ToastProvider><Outlet /></ToastProvider>;
}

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
          { path: '/productos', element: <ProductsPage /> },
          { path: '/stock', element: <StockPage /> },
          { path: '/produccion', element: <ProductionPage />, children: [{ path: ':orderId', element: <OrderDetailRoute /> }] },
          { path: '/clientes', element: <CustomersPage /> },
          { path: '/clientes/:customerId', element: <CustomerPage />, children: [{ path: ':orderId', element: <OrderDetailRoute /> }] },
          { path: '/club', element: <ClubPage />, children: [{ path: ':orderId', element: <OrderDetailRoute /> }] },
          { path: '/historial', element: <HistoryPage />, children: [{ path: ':orderId', element: <OrderDetailRoute /> }] },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/pedidos" replace /> },
];

export const router = createBrowserRouter([{ element: <RootLayout />, children: routes }]);
