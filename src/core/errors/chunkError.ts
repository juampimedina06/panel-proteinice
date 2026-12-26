/** The wording each browser (and Vite's preload) uses when a code-split file cannot be downloaded. */
export function isChunkLoadError(error: unknown): boolean {
  return error instanceof Error &&
    /dynamically imported module|importing a module script failed|unable to preload/i.test(error.message);
}
