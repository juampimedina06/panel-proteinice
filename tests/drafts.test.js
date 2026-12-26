import assert from 'node:assert/strict';
import { test } from 'node:test';
import { acceptDraft, draftValue, reconcileDraft } from '../src/core/draft.ts';
import { applyOrderRow } from '../src/core/orders/cache.ts';
import { liveOrders, parseOrderRows } from '../src/core/orders/order.ts';

test('untouched inputs follow refetched values', () => {
  assert.equal(draftValue(null, '200'), '200');
  assert.equal(draftValue({ text: '9', base: '100', sent: false }, '200'), '9');
  assert.equal(draftValue({ text: '$ 300', base: '100', sent: true }, '100'), '$ 300');
  assert.equal(draftValue({ text: '$ 300', base: '100', sent: true }, '300'), '300');
});

test('a sent draft is dropped once the saved value moves, so it cannot come back', () => {
  // 0 saved, 500 typed here and accepted, then another device puts 0 back.
  const typed = { text: '500', base: '0', sent: false };
  const accepted = acceptDraft(typed, typed, '500', '0');
  const afterRefetch = reconcileDraft(accepted, '500');
  assert.equal(afterRefetch, null);
  assert.equal(draftValue(afterRefetch, '0'), '0');
});

test('a newer edit typed while a save is in flight survives it', () => {
  const sent = { text: '500', base: '0', sent: false };
  const newer = { text: '700', base: '0', sent: false };
  assert.equal(acceptDraft(newer, sent, '500', '0'), newer);
  assert.equal(draftValue(reconcileDraft(newer, '500'), '500'), '700');
});

test('a saved row updates cached orders at once', () => {
  const order = { id: 'a', status: 'new', order_items: [1] };
  const row = { id: 'a', status: 'preparing' };
  assert.deepEqual(applyOrderRow({ orders: [order], broken: [] }, row).orders, [{ ...order, ...row }]);
  assert.deepEqual(applyOrderRow({ orders: [order], broken: [] }, { ...row, status: 'delivered' }).orders, []);
  assert.equal(applyOrderRow({ orders: [order], broken: [], total: 1 }, { ...row, status: 'delivered' }).orders.length, 1);
  assert.equal(applyOrderRow(order, row).status, 'preparing');
  assert.equal(applyOrderRow(null, row), null);
});

test('malformed orders get distinct ids that stay the same across refetches', (t) => {
  t.mock.method(console, 'error', () => {});
  const rows = [{ customer_name: 'Uno' }, { customer_name: 'Dos' }, { customer_name: 'Dos' }];
  const ids = parseOrderRows(rows).broken.map((order) => order.id);
  assert.equal(new Set(ids).size, 3);
  assert.deepEqual(parseOrderRows(rows).broken.map((order) => order.id), ids);
  assert.equal(liveOrders(parseOrderRows(rows)).length, 3);
});
