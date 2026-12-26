import { toAppError } from '../../core/errors/appError.ts';

/** Inline, because toasts sit behind a modal dialog. */
export function MutationError({ error }: { error: unknown }) {
  return error ? <p role="alert" className="text-sm text-danger">{toAppError(error).message}</p> : null;
}
