import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router/dom';
import { isSupabaseConfigured } from '../../core/supabase/client.ts';
import { AuthProvider } from '../auth/AuthProvider.tsx';
import { createQueryClient } from './queryClient.ts';
import { router } from './router.tsx';

const queryClient = createQueryClient();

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
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>
  );
}
