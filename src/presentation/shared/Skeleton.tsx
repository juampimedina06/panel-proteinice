import { useEffect, useState, type ReactNode } from 'react';

/** Loads faster than this never flash a skeleton; the space is reserved meanwhile. */
const DELAY_MS = 150;

/** When a visible skeleton was last on screen, so one that replaces it does not blink. */
let shownAt = 0;

/** One loading region: a single polite status for screen readers, and shapes hidden from them. */
export function SkeletonRegion({ label = 'Cargando…', className, children }: { label?: string; className?: string; children: ReactNode }) {
  const [visible, setVisible] = useState(() => Date.now() - shownAt < DELAY_MS);
  useEffect(() => {
    if (!visible) {
      const timer = setTimeout(() => setVisible(true), DELAY_MS);
      return () => clearTimeout(timer);
    }
    return () => {
      shownAt = Date.now();
    };
  }, [visible]);
  return (
    <div aria-busy="true" className={className}>
      <p role="status" className="sr-only">{label}</p>
      <div aria-hidden className={visible ? '' : 'invisible'}>{children}</div>
    </div>
  );
}

export function Bone({ className = 'h-4 w-full' }: { className?: string }) {
  return <span className={`bone ${className}`} />;
}

export const times = (count: number, render: (index: number) => ReactNode) => Array.from({ length: count }, (_, index) => render(index));
