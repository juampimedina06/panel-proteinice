import assert from 'node:assert/strict';
import { setup, USERS } from './harness.js';

const h = setup();
const MISSING = '00000000-0000-4000-8000-0000000000ff';

const item = (overrides = {}) => Object.values({
  id: null, name: 'Leche', flavor: null, price: 10000, quantity: 1000, unit: 'g', q: 100, m: 200, ...overrides,
});
const expense = (overrides = {}) => Object.values({
  id: null, day: '2026-12-05', description: 'Envases', amount: 25000, ...overrides,
});
const saveItem = (overrides, who = 'owner') => h.call('save_cost_item', item(overrides), who);
const saveExpense = (overrides, who = 'owner') => h.call('save_expense', expense(overrides), who);

h.it('lets an owner add, replace and delete a cost line', async () => {
  const added = await saveItem({ name: '  Leche en polvo  ', flavor: 'choco', quantity: 1000.5 });
  assert.deepEqual(
    [added.name, added.flavor_id, added.purchase_price, Number(added.purchase_quantity), added.unit,
      Number(added.quantity_q), Number(added.quantity_m)],
    ['Leche en polvo', 'choco', 10000, 1000.5, 'g', 100, 200]);

  const changed = await saveItem({ id: added.id, name: 'Pote', price: 0, unit: 'u', q: 1, m: 0 });
  assert.deepEqual([changed.id, changed.name, changed.flavor_id, changed.unit, Number(changed.quantity_m)],
    [added.id, 'Pote', null, 'u', 0]);
  assert.equal(await h.value('select count(*)::int from public.cost_items'), 1);

  await h.call('delete_cost_item', [added.id], 'owner');
  assert.equal(await h.value('select count(*)::int from public.cost_items'), 0);
});

h.it('rejects invalid cost lines and unknown ids', async () => {
  for (const name of [null, ' a ', 'x'.repeat(81)]) await h.fails('invalid_name', () => saveItem({ name }));
  const invalid = [
    { price: null }, { price: -1 }, { price: 100000001 },
    { quantity: null }, { quantity: 0 }, { quantity: -5 }, { quantity: 1000001 }, { quantity: 'NaN' }, { quantity: 'Infinity' },
    { unit: null }, { unit: 'kg' },
    { q: null }, { q: -1 }, { q: 'NaN' }, { q: 'Infinity' }, { m: -1 }, { m: 1000001 }, { m: 'NaN' },
    { q: 0, m: 0 }, { flavor: 'vainilla' },
  ];
  for (const overrides of invalid) await h.fails('invalid_cost_item', () => saveItem(overrides));
  await h.fails('cost_item_not_found', () => saveItem({ id: MISSING }));
  await h.fails('cost_item_not_found', () => h.call('delete_cost_item', [MISSING], 'owner'));
  assert.equal(await h.value('select count(*)::int from public.cost_items'), 0);
});

h.it('lets an owner add, replace and delete an expense', async () => {
  const added = await saveExpense({ description: '  Envases  ' });
  assert.deepEqual([added.description, added.amount, added.created_by], ['Envases', 25000, USERS.owner]);

  const changed = await saveExpense({ id: added.id, day: '2027-01-02', description: 'Luz', amount: 1 });
  assert.equal(changed.id, added.id);
  assert.deepEqual(await h.rows('select spent_on::text, description, amount from public.expenses'),
    [{ spent_on: '2027-01-02', description: 'Luz', amount: 1 }]);

  await h.call('delete_expense', [added.id], 'owner');
  assert.equal(await h.value('select count(*)::int from public.expenses'), 0);
});

h.it('rejects invalid expenses and unknown ids', async () => {
  const invalid = [
    { day: null }, { day: '1999-12-31' }, { day: 'infinity' },
    { description: null }, { description: ' a ' }, { description: 'x'.repeat(121) },
    { amount: null }, { amount: 0 }, { amount: -10 }, { amount: 1000000001 },
  ];
  for (const overrides of invalid) await h.fails('invalid_expense', () => saveExpense(overrides));
  await h.fails('expense_not_found', () => saveExpense({ id: MISSING }));
  await h.fails('expense_not_found', () => h.call('delete_expense', [MISSING], 'owner'));
  assert.equal(await h.value('select count(*)::int from public.expenses'), 0);
});

h.it('hides costs and expenses from everyone but active owners, and rejects their writes', async () => {
  const { id: itemId } = await saveItem();
  const { id: expenseId } = await saveExpense();
  const tables = ['cost_items', 'expenses'];

  for (const table of tables) {
    assert.equal((await h.as('owner', () => h.rows(`select * from public.${table}`))).length, 1, table);
    for (const who of ['seller', 'inactive', 'stranger']) {
      assert.equal((await h.as(who, () => h.rows(`select * from public.${table}`))).length, 0, `${who} ${table}`);
    }
    for (const who of ['anon', 'service_role']) {
      await h.fails(/permission denied/, () => h.as(who, () => h.rows(`select * from public.${table}`)));
    }
  }

  const writes = [
    ['save_cost_item', item()],
    ['save_cost_item', item({ id: itemId })],
    ['delete_cost_item', [itemId]],
    ['save_expense', expense()],
    ['save_expense', expense({ id: expenseId })],
    ['delete_expense', [expenseId]],
  ];
  for (const [fn, args] of writes) {
    for (const who of ['seller', 'inactive', 'stranger']) await h.fails('not_authorized', () => h.call(fn, args, who));
    for (const who of ['anon', 'service_role']) await h.fails(/permission denied/, () => h.call(fn, args, who));
  }
});
