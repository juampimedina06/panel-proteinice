import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClient } from '@supabase/supabase-js';
import { CUSTOMER_COLUMNS, fetchCustomers } from '../src/core/customers/customers.actions.ts';
import { customerErrors, storedValue, summarize } from '../src/core/customers/customers.ts';
import { createOrderDraft } from '../src/core/manualOrder/draft.ts';
import { contactLink, greeting } from '../src/core/orders/whatsapp.ts';
import { setup } from './harness.js';

const h = setup();

test('totals what was bought without cancelled orders, and dates the latest order', () => {
  const order = (status, total, day) => ({ status, total, created_at: `2026-01-${day}T12:00:00Z` });
  assert.deepEqual(summarize([order('delivered', 100, '05'), order('cancelled', 900, '09'), order('new', 50, '07')]),
    { total: 150, orders: 2, lastOrderAt: '2026-01-09T12:00:00Z' });
  assert.deepEqual(summarize([]), { total: 0, orders: 0, lastOrderAt: null });
});

test('validates edits and stores emptied fields as null', () => {
  assert.deepEqual(customerErrors({ name: 'Ana', address: '', notes: '' }), {});
  assert.deepEqual(Object.keys(customerErrors({ name: 'A', address: 'x', notes: 'y'.repeat(1001) })), ['name', 'address', 'notes']);
  assert.equal(storedValue('address', '  '), null);
  assert.equal(storedValue('name', ' Ana '), 'Ana');
});

test('searches by phone as stored, or by name', async () => {
  const urls = [];
  const client = createClient('http://localhost:1', 'test-key', {
    global: {
      fetch: async (input) => {
        urls.push(new URL(String(input)).searchParams);
        return new Response('[]', { status: 200, headers: { 'content-type': 'application/json', 'content-range': '*/0' } });
      },
    },
  });
  await fetchCustomers(client, '+54 9 351 555-0001', 1);
  await fetchCustomers(client, 'an%a', 1);
  await fetchCustomers(client, '', 2);
  assert.equal(urls[0].get('phone'), 'ilike.%3515550001%');
  assert.equal(urls[1].get('name'), 'ilike.%ana%');
  assert.equal(urls[2].get('name'), null);
  assert.equal(urls[2].get('offset'), '25');
});

test('starts a manual order for a customer with a fresh key, not while one is being sent', async () => {
  const data = new Map();
  let keys = 0;
  let answer;
  const draft = createOrderDraft({
    storage: { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => void data.set(key, value) },
    send: () => new Promise((resolve) => (answer = resolve)),
    generateKey: () => `key-000${(keys += 1)}`,
  });
  const revision = draft.getState().revision;
  assert.equal(draft.prefill({ name: 'Ana', phone: '3515550001' }), true);
  assert.equal(draft.getState().values.name, 'Ana');
  assert.equal(draft.getState().values.mode, 'r');
  assert.equal(draft.getState().revision, revision + 1);
  const attempt = draft.submit(draft.getState().values);
  assert.equal(draft.prefill({ name: 'Otra' }), false);
  assert.equal(draft.getState().values.name, 'Ana');
  answer({ id: 'i', number: 1, total: 1, shipping_cost: 0, replayed: false });
  await attempt;
});

test('writes to the customer on WhatsApp only with a complete number', () => {
  assert.match(contactLink('3515550001', greeting('Ana Test')).url, /^https:\/\/wa\.me\/5493515550001\?text=Hola%20Ana!/);
  assert.equal(contactLink('12345678', 'x').direct, false);
});

h.it('lets active staff read and edit customers, only if unchanged', async () => {
  await h.manualOrder();
  await h.as('seller', () => h.rows(`select ${CUSTOMER_COLUMNS} from public.customers`));
  const edit = (who, previous) => h.as(who, () => h.rows(
    `update public.customers set name = 'Ana Dos', address = 'Calle 123', notes = 'vip', updated_at = now()
     where name = $1 and notes is null returning 1`, [previous]));
  for (const who of ['inactive', 'stranger']) assert.equal((await edit(who, 'Ana Test')).length, 0, who);
  await h.fails(/permission denied/, () => edit('anon', 'Ana Test'));
  assert.equal((await edit('seller', 'Otra')).length, 0, 'stale value');
  assert.equal((await edit('seller', 'Ana Test')).length, 1);
  assert.equal((await edit('owner', 'Ana Dos')).length, 0, 'notes no longer empty');
});
