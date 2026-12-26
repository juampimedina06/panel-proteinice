import { ERROR_MESSAGES, NETWORK_MESSAGE, UNKNOWN_MESSAGE, isErrorCode, type ErrorCode } from './errorMessages.ts';

export class AppError extends Error {
  readonly code: ErrorCode | 'network' | 'unknown';
  /** Cart key or `flavor|size` for item errors. */
  readonly detail: string | null;

  constructor(code: AppError['code'], message: string, detail: string | null = null) {
    super(message);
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

/** Turns a PostgREST, auth or fetch failure into an error with user-facing copy. */
export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  const { message, code, details } = (error ?? {}) as ErrorShape;
  const text = typeof message === 'string' ? message : '';
  const detail = typeof details === 'string' && details !== '' ? details : null;
  if (isErrorCode(text)) return new AppError(text, ERROR_MESSAGES[text], detail);
  if (code === '42501') return new AppError('not_authorized', ERROR_MESSAGES.not_authorized);
  if (/failed to fetch|fetch failed|networkerror|load failed|aborted/i.test(text)) {
    return new AppError('network', NETWORK_MESSAGE);
  }
  return new AppError('unknown', UNKNOWN_MESSAGE);
}
