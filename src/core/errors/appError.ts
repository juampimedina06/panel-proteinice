import { ERROR_MESSAGES, MISSING_FUNCTION_MESSAGE, NETWORK_MESSAGE, UNKNOWN_MESSAGE, isErrorCode, type ErrorCode } from './errorMessages.ts';

export class AppError extends Error {
  readonly code: ErrorCode | 'network' | 'conflict' | 'missing_function' | 'unknown';
  /** Cart key or `flavor|size` for item errors. */
  readonly detail: string | null;

  constructor(code: AppError['code'], message: string, detail: string | null = null, cause?: unknown) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = 'AppError';
    this.code = code;
    this.detail = detail;
  }
}

interface ErrorShape {
  message?: unknown;
  code?: unknown;
  details?: unknown;
}

const logged = new WeakSet<object>();

/**
 * What is safe to log about an unexpected failure. Messages, details and values are left out
 * because they can quote customer data.
 */
export function errorSummary(error: unknown): Record<string, unknown> {
  const { name, code, status, issues } = (error ?? {}) as { name?: unknown; code?: unknown; status?: unknown; issues?: unknown };
  return {
    name: typeof name === 'string' ? name : typeof error,
    ...(typeof code === 'string' && code !== '' && { code }),
    ...(typeof status === 'number' && { status }),
    ...(Array.isArray(issues) && {
      issues: issues.map((issue: { code?: unknown; path?: unknown[] }) => `${String(issue.path?.[0])}:${String(issue.code)}`),
    }),
  };
}

function logUnknown(error: unknown): void {
  // Screens translate the same error on every render: log it once.
  if (typeof error === 'object' && error !== null) {
    if (logged.has(error)) return;
    logged.add(error);
  }
  console.error('[pedidos] unexpected error', errorSummary(error));
}

/** Turns a PostgREST, auth or fetch failure into an error with user-facing copy. */
export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  const { message, code, details } = (error ?? {}) as ErrorShape;
  const text = typeof message === 'string' ? message : '';
  const detail = typeof details === 'string' && details !== '' ? details : null;
  if (isErrorCode(text)) return new AppError(text, ERROR_MESSAGES[text], detail, error);
  if (code === '42501') return new AppError('not_authorized', ERROR_MESSAGES.not_authorized, null, error);
  // PostgREST does not know the function: its migration has not been applied yet.
  if (code === 'PGRST202') return new AppError('missing_function', MISSING_FUNCTION_MESSAGE, null, error);
  if (/failed to fetch|fetch failed|networkerror|load failed|aborted|timed out/i.test(text)) {
    return new AppError('network', NETWORK_MESSAGE, null, error);
  }
  logUnknown(error);
  return new AppError('unknown', UNKNOWN_MESSAGE, null, error);
}
