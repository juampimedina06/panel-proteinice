export const REQUEST_TIMEOUT_MS = 12_000;

/**
 * fetch with a deadline that also honors the caller's own abort signal. A timeout rejects as
 * AbortError so supabase-js does not retry it and multiply the wait.
 */
export function timeoutFetch(timeoutMs: number = REQUEST_TIMEOUT_MS, send: typeof fetch = fetch): typeof fetch {
  return async (input, init) => {
    const controller = new AbortController();
    const caller = init?.signal;
    const abortFromCaller = () => controller.abort(caller?.reason);
    if (caller?.aborted) abortFromCaller();
    else caller?.addEventListener('abort', abortFromCaller, { once: true });
    // Not cleared on response: it also bounds reading the body.
    const deadline = AbortSignal.timeout(timeoutMs);
    deadline.addEventListener('abort', () => controller.abort(new DOMException('Request timed out', 'AbortError')), { once: true });
    return send(input, { ...init, signal: controller.signal });
  };
}
