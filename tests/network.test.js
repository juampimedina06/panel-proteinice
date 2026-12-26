import assert from 'node:assert/strict';
import { test } from 'node:test';
import { onlineManager } from '@tanstack/react-query';
import { toAppError } from '../src/core/errors/appError.ts';
import { timeoutFetch } from '../src/core/supabase/timeout.ts';
import { createQueryClient } from '../src/presentation/app/queryClient.ts';

const hanging = (_input, init) =>
  new Promise((_resolve, reject) => init.signal.addEventListener('abort', () => reject(init.signal.reason)));

test('bounds requests and still honors the caller signal', async () => {
  // AbortSignal.timeout does not keep Node alive on its own.
  const alive = setInterval(() => {}, 1000);
  try {
    const timedOut = await timeoutFetch(20, hanging)('http://x').catch((error) => error);
    assert.equal(timedOut.name, 'AbortError');
    assert.equal(toAppError({ message: `${timedOut.name}: ${timedOut.message}` }).code, 'network');
    const caller = new AbortController();
    const pending = timeoutFetch(5000, hanging)('http://x', { signal: caller.signal });
    caller.abort();
    await assert.rejects(pending, { name: 'AbortError' });
  } finally {
    clearInterval(alive);
  }
});

test('offline writes fail right away instead of being queued', async (t) => {
  onlineManager.setOnline(false);
  t.after(() => onlineManager.setOnline(true));
  const client = createQueryClient();
  const mutation = client.getMutationCache().build(client, {
    mutationFn: async () => {
      throw new TypeError('Failed to fetch');
    },
  });
  await assert.rejects(mutation.execute(), /Failed to fetch/);
  assert.equal(mutation.state.isPaused, false);
  client.clear();
});

test('keeps the cause and logs unknown failures once, without their contents', (t) => {
  const log = t.mock.method(console, 'error', () => {});
  const original = { message: 'duplicate key (phone)=(3515550001)', code: '23505', details: '3515550001' };
  assert.equal(toAppError(original).cause, original);
  toAppError(original);
  assert.equal(log.mock.callCount(), 1);
  assert.doesNotMatch(JSON.stringify(log.mock.calls[0].arguments), /3515550001/);
  assert.match(JSON.stringify(log.mock.calls[0].arguments), /23505/);
});
