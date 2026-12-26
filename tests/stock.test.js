import assert from 'node:assert/strict';
import { setup } from './harness.js';

const h = setup();
const ledger = () =>
  h.rows('select flavor_id, size_id, delta, balance, reason from public.stock_movements order by id');

h.it('takes tracked stock once and ignores untracked stock', async () => {
  await h.track('choco', 'q', 5);
  const key = h.newKey();
  await h.webOrder({ key, items: { 'h|choco|q': 2, 'h|cookies|m': 3 } });
  await h.webOrder({ key, items: { 'h|choco|q': 2 } });
  assert.equal(await h.pots('choco', 'q'), 3);
  assert.equal(await h.pots('cookies', 'm'), 0);
  assert.deepEqual(await ledger(), [
    { flavor_id: 'choco', size_id: 'q', delta: -2, balance: 3, reason: 'order' },
  ]);
});

h.it('rejects insufficient stock atomically, adding lines that share a pot', async () => {
  await h.track('choco', 'q', 2);
  await h.track('cookies', 'q', 10);
  await h.fails('insufficient_stock', () =>
    h.webOrder({ items: { 'h|choco|q': 2, 'c|deg|1': 1, 'h|cookies|q': 1 } }));
  await h.fails('insufficient_stock', () => h.manualOrder({ items: { 'h|choco|q': 3 } }));
  assert.equal(await h.pots('choco', 'q'), 2);
  assert.equal(await h.pots('cookies', 'q'), 10);
  assert.equal(await h.value('select count(*)::int from public.orders'), 0);
  await h.webOrder({ items: { 'h|choco|q': 1, 'c|deg|1': 1 } });
  assert.equal(await h.pots('choco', 'q'), 0);
  assert.equal(await h.pots('cookies', 'q'), 9);
});

h.it('takes combo pots by flavor and size', async () => {
  for (const [flavor, size] of [['choco', 'q'], ['cookies', 'q'], ['choco', 'm'], ['cookies', 'm']]) {
    await h.track(flavor, size, 20);
  }
  await h.webOrder({ items: { 'c|sem|2': 2, 'c|deg|1': 3 } });
  assert.equal(await h.pots('choco', 'm'), 16);
  assert.equal(await h.pots('cookies', 'm'), 20);
  assert.equal(await h.pots('choco', 'q'), 17);
  assert.equal(await h.pots('cookies', 'q'), 17);
});

h.it('restores stock exactly once on cancellation', async () => {
  await h.track('choco', 'q', 5);
  const { id } = await h.manualOrder({ items: { 'h|choco|q': 2 } });
  await h.call('set_order_status', [id, 'preparing']);
  await h.call('set_order_status', [id, 'cancelled']);
  await h.call('set_order_status', [id, 'cancelled']);
  assert.equal(await h.pots('choco', 'q'), 5);
  assert.deepEqual((await ledger()).map((m) => [m.delta, m.reason]), [[-2, 'order'], [2, 'order_cancelled']]);
});

h.it('restores by the ledger even when tracking changes after creation', async () => {
  const untracked = await h.manualOrder({ items: { 'h|choco|q': 2 } });
  await h.track('choco', 'q', 5);
  await h.call('set_order_status', [untracked.id, 'cancelled']);
  assert.equal(await h.pots('choco', 'q'), 5, 'nothing was taken, nothing returns');

  const tracked = await h.manualOrder({ items: { 'h|choco|q': 2 } });
  await h.call('adjust_stock', ['choco', 'q', 0, false]);
  await h.call('set_order_status', [tracked.id, 'cancelled']);
  assert.equal(await h.pots('choco', 'q'), 5);
});

h.it('adjusts stock and tracking with a ledger entry', async () => {
  const added = await h.call('adjust_stock', ['choco', 'm', 8, true, 'tanda']);
  assert.deepEqual([added.pots, added.tracked], [8, true]);
  const removed = await h.call('adjust_stock', ['choco', 'm', -3], 'owner');
  assert.deepEqual([removed.pots, removed.tracked], [5, true]);
  await h.fails('insufficient_stock', () => h.call('adjust_stock', ['choco', 'm', -6]));
  await h.fails('stock_not_found', () => h.call('adjust_stock', ['choco', 'xl', 1]));
  await h.fails('invalid_quantity', () => h.call('adjust_stock', ['choco', 'm', null]));
  assert.deepEqual((await ledger()).map((m) => [m.delta, m.balance, m.reason]), [
    [8, 8, 'adjustment'],
    [-3, 5, 'adjustment'],
  ]);
});
