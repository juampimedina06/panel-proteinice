import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CATALOG_COLUMNS } from '../src/core/catalog/catalog.actions.ts';
import { comboKey, comboSplits, estimate, flavorKey, isSplitAvailable, setQuantity } from '../src/core/catalog/cart.ts';
import { createSubmitter } from '../src/core/manualOrder/manualOrder.actions.ts';
import { EMPTY_ORDER, errorField, manualOrderArgs, manualOrderSchema } from '../src/core/manualOrder/manualOrder.ts';
import { setup } from './harness.js';

const h = setup();
const ACCEPTANCE = { [flavorKey('cookies', 'm')]: 1, [flavorKey('choco', 'q')]: 2 };
const VALUES = { ...EMPTY_ORDER, name: 'Ana Test', phone: '351 555 0001', items: ACCEPTANCE };

async function catalog() {
  const read = (table) => h.rows(`select ${CATALOG_COLUMNS[table]} from public.${table} order by sort_order`);
  return h.as('seller', async () => ({ flavors: await read('flavors'), sizes: await read('sizes'), combos: await read('combos') }));
}

h.it('estimates the same totals the database computes', async () => {
  const data = await catalog();
  assert.equal(estimate(data, ACCEPTANCE, 'r').total, 33840);
  assert.equal(estimate(data, ACCEPTANCE, 'd').total, 45360);
  assert.equal(estimate(data, ACCEPTANCE, 'd').shippingToAgree, false);
  const combos = { [comboKey('sem', 2)]: 1, [comboKey('deg', 1)]: 2, ...ACCEPTANCE };
  assert.equal(estimate(data, combos, 'd').shippingToAgree, true);
  const saved = await h.manualOrder({ items: combos, mode: 'd' });
  assert.equal(estimate(data, combos, 'd').total, saved.total);
});

h.it('builds cart keys the database accepts for every offered combo split', async () => {
  const data = await catalog();
  for (const combo of data.combos) {
    for (const split of comboSplits(combo)) {
      assert.equal(isSplitAvailable(data, combo, split), true);
      await h.manualOrder({ items: { [comboKey(combo.id, split)]: 1 } });
    }
  }
  assert.deepEqual(comboSplits(data.combos.find((combo) => combo.id === 'deg')), [1]);
  const noCookies = { ...data, flavors: data.flavors.map((f) => (f.id === 'cookies' ? { ...f, available: false } : f)) };
  const sem = data.combos.find((combo) => combo.id === 'sem');
  assert.deepEqual(comboSplits(sem).filter((split) => isSplitAvailable(noCookies, sem, split)), [2]);
});

test('clamps quantities and removes empty lines', () => {
  assert.deepEqual(setQuantity({}, 'h|choco|q', 99), { 'h|choco|q': 50 });
  assert.deepEqual(setQuantity({ 'h|choco|q': 1 }, 'h|choco|q', 0), {});
});

test('validates the form and requires an address only for delivery', () => {
  const issues = (values) => manualOrderSchema.safeParse(values).error?.issues.map((issue) => issue.path[0]) ?? [];
  assert.deepEqual(issues(VALUES), []);
  assert.deepEqual(issues({ ...VALUES, mode: 'd' }), ['address']);
  assert.deepEqual(issues({ ...VALUES, name: ' a ', phone: '123', items: {} }), ['name', 'phone', 'items']);
  assert.equal(manualOrderArgs('k', { ...VALUES, address: 'x', note: '  ' }).p_address, null);
  assert.equal(errorField('invalid_phone'), 'phone');
  assert.equal(errorField('insufficient_stock'), 'items');
  assert.equal(errorField('network'), 'root');
});

test('reuses the idempotency key until the server confirms', async () => {
  const sent = [];
  const replies = [
    { data: null, error: { message: 'TypeError: Failed to fetch' } },
    { data: { id: 'a', number: 1, total: 1, shipping_cost: 0, replayed: false }, error: null },
    { data: { id: 'b', number: 2, total: 1, shipping_cost: null, replayed: false }, error: null },
  ];
  const client = { rpc: async (_name, args) => (sent.push(args.p_idempotency_key), replies.shift()) };
  let keys = 0;
  const submit = createSubmitter(client, () => `key-${(keys += 1)}`);
  await assert.rejects(submit(VALUES), { code: 'network' });
  await submit(VALUES);
  await submit(VALUES);
  assert.deepEqual(sent, ['key-1', 'key-1', 'key-2']);
});

h.it('sends arguments create_manual_order accepts and replays a repeated key', async () => {
  const args = manualOrderArgs('form-key-0001', { ...VALUES, mode: 'd', address: 'Calle Falsa 123' });
  const named = Object.keys(args).map((name, index) => `${name} => $${index + 1}`).join(', ');
  const create = () => h.as('seller', () => h.value(`select public.create_manual_order(${named})`, Object.values(args)));
  assert.equal((await create()).total, 45360);
  assert.equal((await create()).replayed, true);
});
