import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router/dom';
import { isSupabaseConfigured } from '../../core/supabase/client.ts';
import { AuthProvider } from '../auth/AuthProvider.tsx';
import { ToastProvider } from '../shared/Toasts.tsx';
import { router } from './router.tsx';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 10_000, retry: 2, refetchOnWindowFocus: 'always', refetchOnReconnect: 'always' } },
});

export function App() {
  if (!isSupabaseConfigured) {
    return (
      <main role="alert" className="p-6">
        Falta configurar <code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>. Mirá el README.
      </main>
    );
  }
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
