import type { ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { ErrorState, Loading } from './States.tsx';

interface Props<T> {
  query: UseQueryResult<T>;
  label?: string;
  children: (data: T) => ReactNode;
}

/** Loading and error states for a screen. Data already shown stays while a refresh fails. */
export function QueryGate<T>({ query, label, children }: Props<T>) {
  return (
    <>
      {query.isError && <div className="mb-3"><ErrorState error={query.error} onRetry={() => void query.refetch()} /></div>}
      {query.data !== undefined ? children(query.data) : !query.isError && <Loading {...(label && { label })} />}
    </>
  );
}
