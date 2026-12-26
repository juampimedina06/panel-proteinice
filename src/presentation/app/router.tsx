import { createBrowserRouter, Navigate } from 'react-router';
import { LoginPage } from '../auth/LoginPage.tsx';
import { RequireStaff } from '../auth/RequireStaff.tsx';
import { AppLayout } from '../layout/AppLayout.tsx';

export const router = createBrowserRouter([
  { path: '/ingresar', element: <LoginPage /> },
  {
    element: <RequireStaff />,
    children: [
      {
        element: <AppLayout />,
        children: [{ path: '/pedidos', element: null }],
      },
    ],
  },
  { path: '*', element: <Navigate to="/pedidos" replace /> },
]);
