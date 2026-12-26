/** Slow safety poll while Realtime is connected: covers silently lost events. */
export const LIVE_POLL_MS = 60_000;
/** Poll while the live connection is down. */
export const FALLBACK_POLL_MS = 10_000;
