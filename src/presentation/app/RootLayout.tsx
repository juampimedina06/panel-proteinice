import { Outlet } from 'react-router';
import { ToastProvider } from '../shared/Toasts.tsx';

/** Toasts can hold links, so their provider must live inside the router. */
export function RootLayout() {
  return <ToastProvider><Outlet /></ToastProvider>;
}
