import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isChunkLoadError } from '../src/core/errors/chunkError.ts';

test('tells a failed screen download from any other failure', () => {
  for (const message of [
    'Failed to fetch dynamically imported module: http://x/assets/StockPage-1.js',
    'error loading dynamically imported module',
    'Importing a module script failed.',
    'Unable to preload CSS for /assets/a.css',
  ]) assert.equal(isChunkLoadError(new TypeError(message)), true, message);
  assert.equal(isChunkLoadError(new TypeError('x is not a function')), false);
  assert.equal(isChunkLoadError('dynamically imported module'), false);
});
