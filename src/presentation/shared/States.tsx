import { TriangleAlert } from 'lucide-react';
import { toAppError } from '../../core/errors/appError.ts';
import { Button } from './Button.tsx';

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert" data-tone="danger" className="notice flex-col items-start">
      <p className="flex items-center gap-2 font-bold text-danger">
        <TriangleAlert aria-hidden className="size-5 shrink-0" />
        {toAppError(error).message}
      </p>
      {onRetry && <Button onClick={onRetry}>Reintentar</Button>}
    </div>
  );
}

export function Empty({ children }: { children: string }) {
  return (
    <div className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line p-6 text-center">
      <img src="/images/art/buddy-cookies.webp" alt="" width={72} height={72} loading="lazy" decoding="async" className="size-18 object-contain" />
      <p className="text-muted">{children}</p>
    </div>
  );
}
