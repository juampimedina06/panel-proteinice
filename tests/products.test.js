import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClient } from '@supabase/supabase-js';
import { changedFields, editField, shownValues, staleFields } from '../src/core/edits.ts';
import { checkPrice, isUnusualChange } from '../src/core/products/price.ts';
import { PRODUCT_COLUMNS, updateProduct } from '../src/core/products/products.actions.ts';
import { textErrors } from '../src/core/products/products.ts';
import { activeItem, NAV_ITEMS } from '../src/presentation/layout/navigation.ts';
import { setup } from './harness.js';

const h = setup();

test('accepts only whole prices above zero', () => {
  assert.deepEqual(checkPrice('$ 9.800'), { price: 9800 });
  for (const text of ['', ' ', '0', '-100', '10,5', '10.5', 'abc']) assert.ok(checkPrice(text).error, text);
});

test('warns about unusually large price changes in both directions', () => {
  assert.equal(isUnusualChange(10000, 13000), false);
  assert.equal(isUnusualChange(10000, 13001), true);
  assert.equal(isUnusualChange(10000, 1000), true);
  assert.equal(isUnusualChange(0, 100), true);
});

test('validates catalog texts', () => {
  assert.deepEqual(textErrors({ name: 'Frutilla', description: '' }), {});
  assert.deepEqual(Object.keys(textErrors({ name: ' a ', description: 'x'.repeat(301) })), ['name', 'description']);
});

test('notices a value changed elsewhere while it was being edited', () => {
  const loaded = { name: 'Choco', price: '100' };
  const edit = editField(null, loaded, 'price', '120');
  assert.deepEqual(changedFields(edit), ['price']);
  const other = { name: 'Chocolate', price: '100' };
  assert.deepEqual(staleFields(edit, other), [], 'another field moving is not a conflict');
  assert.deepEqual(shownValues(edit, other), { name: 'Chocolate', price: '120' });
  assert.deepEqual(staleFields(edit, { ...loaded, price: '150' }), ['price']);
  assert.equal(edit.base.price, '100');
  // Typing the loaded value back counts as untouched: the next edit starts from fresh data.
  const undone = editField(edit, loaded, 'price', '100');
  assert.equal(editField(undone, { ...loaded, price: '150' }, 'price', '160').base.price, '150');
});

/** A real client whose HTTP layer answers from a queue and records what was asked. */
function fakeClient(...replies) {
  const requests = [];
  const client = createClient('http://localhost:1', 'test-key', {
    global: {
      fetch: async (input, init) => {
        requests.push({ url: new URL(String(input)), method: init?.method ?? 'GET', body: init?.body });
        return new Response(JSON.stringify(replies.shift()), { status: 200, headers: { 'content-type': 'application/json' } });
      },
    },
  });
  return { client, requests };
}

const size = { id: 'q', label: '1/4 kg', price_pickup: 9800, price_delivery: 12960 };
const change = { table: 'sizes', id: 'q', expected: { price_pickup: 9360 }, changes: { price_pickup: 9800 } };

test('updates only if the row still holds what was loaded', async () => {
  const { client, requests } = fakeClient([size]);
  assert.deepEqual(await updateProduct(client, change), size);
  assert.equal(requests[0].method, 'PATCH');
  assert.equal(requests[0].url.searchParams.get('price_pickup'), 'eq.9360');
  assert.equal(requests[0].url.searchParams.get('id'), 'eq.q');
});

test('an update that matches no row is a conflict or a permission failure, never a success', async () => {
  const moved = fakeClient([], [{ ...size, price_pickup: 9999 }]);
  await assert.rejects(updateProduct(moved.client, change), { code: 'conflict' });
  const filtered = fakeClient([], [{ ...size, price_pickup: 9360 }]);
  await assert.rejects(updateProduct(filtered.client, change), { code: 'not_authorized' });
});

h.it('reads only catalog columns that exist, and writes follow the owner-only policy', async () => {
  for (const [table, columns] of Object.entries(PRODUCT_COLUMNS)) {
    await h.as('seller', () => h.rows(`select ${columns} from public.${table}`));
  }
  const update = (who, previous) =>
    h.as(who, () => h.rows(`update public.sizes set price_pickup = 9800 where id = 'q' and price_pickup = ${previous} returning 1`));
  for (const who of ['seller', 'inactive', 'stranger']) assert.equal((await update(who, 9360)).length, 0, who);
  assert.equal((await update('owner', 1)).length, 0, 'stale value');
  assert.equal((await update('owner', 9360)).length, 1);
  assert.equal((await h.as('owner', () =>
    h.rows("update public.combos set name = 'X2', description = '', available = false where id = 'deg' returning 1"))).length, 1);
});

test('keeps the phone bottom bar short and highlights one entry', () => {
  assert.ok(NAV_ITEMS.filter((item) => item.primary).length <= 3, 'three entries plus "Más"');
  assert.equal(activeItem('/pedidos/nuevo'), '/pedidos/nuevo');
  assert.equal(activeItem('/pedidos/123'), '/pedidos');
});
