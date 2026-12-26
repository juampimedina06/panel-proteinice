import { lazy, Suspense, type ComponentType, type ReactNode } from 'react';

/** A screen whose code is downloaded the first time it is opened. */
export function lazyScreen(load: () => Promise<{ default: ComponentType }>, fallback: ReactNode) {
  const Screen = lazy(load);
  return (
    <Suspense fallback={fallback}>
      <Screen />
    </Suspense>
  );
}
