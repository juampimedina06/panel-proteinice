import { lazy, Suspense, type ComponentType } from 'react';
import { Loading } from '../shared/States.tsx';

/** A screen whose code is downloaded the first time it is opened. */
export function lazyScreen(load: () => Promise<{ default: ComponentType }>) {
  const Screen = lazy(load);
  return (
    <Suspense fallback={<Loading />}>
      <Screen />
    </Suspense>
  );
}
