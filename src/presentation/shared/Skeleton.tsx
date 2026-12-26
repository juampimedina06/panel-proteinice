import { useEffect, useState, type ReactNode } from 'react';

/** Loads faster than this never flash a skeleton; the space is reserved meanwhile. */
const DELAY_MS = 150;

/** One loading region: a single polite status for screen readers, and shapes hidden from them. */
export function SkeletonRegion({ label = 'Cargando…', children }: { label?: string; children: ReactNode }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), DELAY_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div aria-busy="true">
      <p role="status" className="sr-only">{label}</p>
      <div aria-hidden className={visible ? '' : 'invisible'}>{children}</div>
    </div>
  );
}

export function Bone({ className = 'h-4 w-full' }: { className?: string }) {
  return <span className={`bone ${className}`} />;
}

/** A card with a few lines of text, sized by the caller. */
export function CardBones({ lines = 3, className = '' }: { lines?: number; className?: string }) {
  return (
    <div className={`panel flex flex-col gap-3 ${className}`}>
      <Bone className="h-6 w-1/2" />
      {Array.from({ length: lines }, (_, index) => <Bone key={index} className={`h-4 ${index % 2 ? 'w-2/3' : 'w-full'}`} />)}
    </div>
  );
}

/** A thumbnail with two lines, as in product and row lists. */
export function RowBones({ thumb = 44 }: { thumb?: number }) {
  return (
    <div className="flex items-center gap-3">
      <span className="bone shrink-0" style={{ width: thumb, height: thumb }} />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <Bone className="h-4 w-3/4" />
        <Bone className="h-3 w-1/3" />
      </div>
    </div>
  );
}

export const times = (count: number, render: (index: number) => ReactNode) => Array.from({ length: count }, (_, index) => render(index));
