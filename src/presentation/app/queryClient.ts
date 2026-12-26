import { QueryClient } from '@tanstack/react-query';

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 10_000, retry: 2, refetchOnWindowFocus: 'always', refetchOnReconnect: 'always' },
      // Offline writes must fail now, not be paused and sent later without anyone watching.
      mutations: { networkMode: 'always' },
    },
  });
}
