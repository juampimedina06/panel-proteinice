import { toAppError } from '../../core/errors/appError.ts';
import { Button } from './Button.tsx';

export function Loading({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 p-8 text-muted">
      <span aria-hidden className="size-5 animate-spin rounded-full border-2 border-ice border-t-transparent" />
      {label}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert" className="panel flex flex-col items-start gap-3 border-danger/60">
      <p className="text-danger">{toAppError(error).message}</p>
      {onRetry && <Button onClick={onRetry}>Reintentar</Button>}
    </div>
  );
}

export function Empty({ children }: { children: string }) {
  return <p className="rounded-xl border border-dashed border-line p-6 text-center text-muted">{children}</p>;
}
