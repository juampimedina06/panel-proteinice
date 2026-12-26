import type { ReactNode } from 'react';

/** Title, one short line of help and the main action of a screen. */
export function PageHeader({ title, help, children }: { title: string; help?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">
        <h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1>
        {help && <p className="text-muted">{help}</p>}
      </div>
      {children}
    </header>
  );
}
