import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CATALOG_COLUMNS } from '../src/core/catalog/catalog.actions.ts';
import { comboKey, comboSplits, estimate, flavorKey, isSplitAvailable, setQuantity } from '../src/core/catalog/cart.ts';
import { createOrderDraft } from '../src/core/manualOrder/draft.ts';
import { sendManualOrder } from '../src/core/manualOrder/manualOrder.actions.ts';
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

const memoryStorage = () => {
  const data = new Map();
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => void data.set(key, value) };
};
const NETWORK = { data: null, error: { message: 'TypeError: Failed to fetch' } };
const saved = (number, replayed = false) => ({
  data: { id: `id-${number}`, number, total: 1, shipping_cost: 0, replayed }, error: null,
});

/** A draft whose RPC answers come from a queue, keeping the keys it was sent. */
function draftWith(replies, storage = memoryStorage()) {
  const sent = [];
  let keys = 0;
  const client = { rpc: async (_name, args) => (sent.push(args.p_idempotency_key), replies.shift()) };
  const open = () => createOrderDraft({
    storage,
    send: (key, values) => sendManualOrder(client, key, values),
    generateKey: () => `key-000${(keys += 1)}`,
  });
  return { open, sent };
}

test('keeps the draft and its key until the server confirms, even after reopening the form', async () => {
  const { open, sent } = draftWith([NETWORK, saved(1, true), saved(2)]);
  const first = open();
  first.save(VALUES);
  await assert.rejects(first.submit(VALUES), { code: 'network' });
  // Leaving the screen or reloading the tab reads the same draft back.
  const again = open();
  assert.deepEqual(again.getState().values, VALUES);
  const result = await again.submit(VALUES);
  assert.equal(result.changesMayBeMissing, false);
  assert.deepEqual(again.getState().values, EMPTY_ORDER);
  await again.submit(VALUES);
  assert.equal(sent[0], sent[1]);
  assert.notEqual(sent[2], sent[1]);
});

test('does not mistake a changed order for a replay of the earlier one', async () => {
  const { open, sent } = draftWith([NETWORK, saved(1, true), saved(2)]);
  const draft = open();
  await assert.rejects(draft.submit(VALUES));
  const changed = { ...VALUES, name: 'Otra Persona' };
  draft.save(changed);
  const result = await draft.submit(changed);
  assert.equal(result.changesMayBeMissing, true);
  assert.deepEqual(draft.getState().values, changed);
  draft.dismissSaved();
  assert.ok(draft.getState().saved);
  await draft.submit(changed);
  assert.equal(sent[0], sent[1]);
  assert.notEqual(sent[2], sent[1]);
});

test('forgets contents the database rejected, and renews the key on discard', async () => {
  const rejected = { data: null, error: { message: 'insufficient_stock' } };
  const { open, sent } = draftWith([rejected, saved(1, true), NETWORK, saved(2)]);
  const draft = open();
  await assert.rejects(draft.submit(VALUES), { code: 'insufficient_stock' });
  assert.equal((await draft.submit({ ...VALUES, name: 'Ana Dos' })).changesMayBeMissing, false);
  await assert.rejects(draft.submit(VALUES));
  draft.discard();
  assert.deepEqual(draft.getState().values, EMPTY_ORDER);
  await draft.submit(VALUES);
  assert.notEqual(sent[3], sent[2]);
});

test('sends one attempt at a time and cannot be discarded while sending', async () => {
  let answer;
  const draft = createOrderDraft({ storage: memoryStorage(), send: () => new Promise((resolve) => (answer = resolve)) });
  draft.save(VALUES);
  const first = draft.submit(VALUES);
  assert.equal(await draft.submit(VALUES), null);
  draft.discard();
  assert.deepEqual(draft.getState().values, VALUES);
  answer(saved(1).data);
  await first;
  assert.equal(draft.getState().pending, false);
  assert.equal(draft.getState().saved.number, 1);
});

h.it('sends arguments create_manual_order accepts and replays a repeated key', async () => {
  const args = manualOrderArgs('form-key-0001', { ...VALUES, mode: 'd', address: 'Calle Falsa 123' });
  const named = Object.keys(args).map((name, index) => `${name} => $${index + 1}`).join(', ');
  const create = () => h.as('seller', () => h.value(`select public.create_manual_order(${named})`, Object.values(args)));
  assert.equal((await create()).total, 45360);
  assert.equal((await create()).replayed, true);
});

test('keeps the failure of an attempt for a form reopened while it was pending', async () => {
  const { open } = draftWith([{ data: null, error: { message: 'insufficient_stock', details: 'choco|q' } }]);
  const draft = open();
  draft.save(VALUES);
  await assert.rejects(draft.submit(VALUES));
  assert.equal(draft.getState().error.code, 'insufficient_stock');
  assert.equal(draft.getState().error.detail, 'choco|q');
  draft.dismissError();
  assert.equal(draft.getState().error, null);
});

test('drops the draft when the session ends or the user changes, but not on reload', () => {
  const { open } = draftWith([]);
  const draft = open();
  draft.sessionChanged('user-a');
  draft.save(VALUES);
  const reloaded = open();
  reloaded.sessionChanged('user-a');
  assert.deepEqual(reloaded.getState().values, VALUES);
  reloaded.sessionChanged('user-b');
  assert.deepEqual(reloaded.getState().values, EMPTY_ORDER);
  reloaded.save(VALUES);
  reloaded.sessionChanged(null);
  assert.deepEqual(reloaded.getState().values, EMPTY_ORDER);
  assert.deepEqual(open().getState().values, EMPTY_ORDER);
});

test('a session that ends during a send leaves nothing behind, whatever the answer', async () => {
  for (const outcome of ['resolve', 'reject']) {
    let settle;
    const storage = memoryStorage();
    const draft = createOrderDraft({
      storage,
      send: () => new Promise((resolve, reject) => (settle = { resolve, reject })),
    });
    draft.sessionChanged('user-a');
    draft.save(VALUES);
    const attempt = draft.submit(VALUES);
    draft.sessionChanged(null);
    assert.deepEqual(draft.getState().values, EMPTY_ORDER);
    if (outcome === 'resolve') {
      settle.resolve(saved(1).data);
      await attempt;
    } else {
      settle.reject(new Error('Failed to fetch'));
      await assert.rejects(attempt);
    }
    assert.equal(draft.getState().pending, false);
    assert.equal(draft.getState().saved, null);
    assert.equal(draft.getState().error, null);
    assert.doesNotMatch(storage.getItem('protenice.manualOrder'), /Ana Test/);
  }
});
