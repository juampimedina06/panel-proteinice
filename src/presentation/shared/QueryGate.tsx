import type { ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { loadError } from './loadError.ts';
import { LineBones } from './screenSkeletons.tsx';
import { SkeletonRegion } from './Skeleton.tsx';
import { ErrorState } from './States.tsx';

interface Props<T> {
  query: UseQueryResult<T>;
  label?: string;
  /** Shapes of what will appear, shown only while there is no data. */
  skeleton?: ReactNode;
  children: (data: T) => ReactNode;
}

/** Loading and error states for a screen. Data already shown stays while a refresh fails. */
export function QueryGate<T>({ query, label, skeleton = <LineBones />, children }: Props<T>) {
  const error = loadError(query);
  return (
    <>
      {error !== null && <div className="mb-3"><ErrorState error={error} onRetry={() => void query.refetch()} /></div>}
      {query.data !== undefined
        ? children(query.data)
        : error === null && <SkeletonRegion {...(label && { label })}>{skeleton}</SkeletonRegion>}
    </>
  );
}
