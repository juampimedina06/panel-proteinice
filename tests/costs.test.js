import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClient } from '@supabase/supabase-js';
import { COST_ITEM_COLUMNS, EXPENSE_COLUMNS, fetchExpenses, saveCostItem } from '../src/core/costs/costs.actions.ts';
import {
  checkCostItem, checkExpense, expenseTotal, itemsFor, lineCost, parseQuantity, potCost,
} from '../src/core/costs/costs.ts';
import { defaultExpenseDate, monthLabel, monthRange, parseMonth, shiftMonth } from '../src/core/costs/month.ts';
import { navItems } from '../src/presentation/layout/navigation.ts';
import { setup } from './harness.js';

const h = setup();

const line = (overrides = {}) => ({
  id: '1', name: 'Leche', flavor_id: null, purchase_price: 10000, purchase_quantity: 1000, unit: 'g',
  quantity_q: 100, quantity_m: 200, ...overrides,
});

test('costs each size from what was paid and what is used', () => {
  assert.equal(potCost([line()], 'choco', 'q'), 1000);
  assert.equal(potCost([line()], 'choco', 'm'), 2000);
});

test('adds the lines of every flavor to those of the chosen one only', () => {
  const items = [line(), line({ id: '2', flavor_id: 'cookies', purchase_price: 500, purchase_quantity: 1, quantity_q: 1 })];
  assert.equal(potCost(items, 'choco', 'q'), 1000);
  assert.equal(potCost(items, 'cookies', 'q'), 1500);
  assert.deepEqual(itemsFor(items, 'choco').map((item) => item.id), ['1']);
});

test('rounds only the total, and tells apart a size that nothing uses', () => {
  const third = line({ purchase_price: 1, purchase_quantity: 1, quantity_q: 0.4, quantity_m: 0 });
  assert.equal(potCost([third, third, third], 'choco', 'q'), 1);
  assert.equal(lineCost(third, 'q'), 0.4);
  assert.equal(lineCost(third, 'm'), null);
  assert.equal(potCost([third], 'choco', 'm'), null);
  assert.equal(potCost([], 'choco', 'q'), null);
  assert.equal(potCost([line({ purchase_price: 0 })], 'choco', 'q'), 0);
});

test('reads quantities with a decimal comma or point, and thousands dots', () => {
  for (const [text, value] of [['0,5', 0.5], ['0.500', 0.5], ['1.000', 1000], ['1.234,5', 1234.5], [' 250 ', 250], ['0', 0]]) {
    assert.equal(parseQuantity(text), value, text);
  }
  for (const text of ['', '-1', '1,2,3', 'abc', '1e3', 'NaN', '1000001']) assert.equal(parseQuantity(text), null, text);
});

test('checks a cost line before saving it', () => {
  const form = { name: ' Pote ', flavorId: '', price: '$10.000', quantity: '50', unit: 'u', quantityQ: '1', quantityM: '' };
  assert.deepEqual(checkCostItem(form, null).input, {
    id: null, name: 'Pote', flavor_id: null, purchase_price: 10000, purchase_quantity: 50, unit: 'u', quantity_q: 1, quantity_m: 0,
  });
  const bad = checkCostItem({ ...form, name: 'x', price: '1,5', quantity: '0', quantityQ: '', quantityM: '' }, null);
  assert.deepEqual(Object.keys(bad.errors).sort(), ['name', 'price', 'quantity', 'quantityQ']);
  assert.deepEqual(Object.keys(checkCostItem({ ...form, quantityM: 'mucho' }, null).errors), ['quantityM']);
});

test('checks an expense before saving it, and totals a list', () => {
  const form = { date: '2026-12-05', description: ' Luz ', amount: '25.000' };
  assert.deepEqual(checkExpense(form, 'e1').input, { id: 'e1', spent_on: '2026-12-05', description: 'Luz', amount: 25000 });
  assert.deepEqual(Object.keys(checkExpense({ date: '', description: 'a', amount: '0' }, null).errors).sort(),
    ['amount', 'date', 'description']);
  assert.equal(expenseTotal([{ amount: 25000 }, { amount: 5 }]), 25005);
  assert.equal(expenseTotal([]), 0);
});

test('walks calendar months across years', () => {
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
  assert.equal(shiftMonth('2027-01', -1), '2026-12');
  assert.deepEqual(monthRange('2028-02'), { from: '2028-02-01', before: '2028-03-01' });
  assert.equal(monthLabel('2026-12'), 'Diciembre 2026');
  assert.equal(parseMonth('2025-03', '2026-12-31'), '2025-03');
  for (const value of [null, '2026-13', '1999-12', 'x']) assert.equal(parseMonth(value, '2026-12-31'), '2026-12', String(value));
  assert.equal(defaultExpenseDate('2026-12', '2026-12-31'), '2026-12-31');
  assert.equal(defaultExpenseDate('2026-11', '2026-12-31'), '2026-11-01');
});

test('offers the costs screen to owners only', () => {
  const paths = (role) => navItems(role).map((item) => item.to);
  assert.ok(paths('owner').includes('/costos'));
  assert.ok(!paths('seller').includes('/costos'));
  assert.ok(!paths(undefined).includes('/costos'));
  assert.ok(paths('seller').includes('/resumen'));
});

/** A real client whose requests are recorded and answered with `answer`. */
function fakeClient(answer) {
  const requests = [];
  const client = createClient('http://localhost:1', 'test-key', {
    global: {
      fetch: async (input, init) => {
        const request = { url: new URL(String(input)), body: init?.body && JSON.parse(init.body) };
        requests.push(request);
        const { body, range } = answer(request);
        return new Response(JSON.stringify(body), {
          status: 200, headers: { 'content-type': 'application/json', ...(range && { 'content-range': range }) },
        });
      },
    },
  });
  return { client, requests };
}

test('reads every expense of the month, past the API row limit', async () => {
  const rows = [1, 2, 3].map((n) => ({ id: `e${n}`, spent_on: '2026-12-05', description: 'Luz', amount: n }));
  const { client, requests } = fakeClient(({ url }) => {
    const offset = Number(url.searchParams.get('offset') ?? 0);
    return { body: rows.slice(offset, offset + 2), range: `0-1/${rows.length}` };
  });
  assert.equal(expenseTotal(await fetchExpenses(client, '2026-12')), 6);
  assert.equal(requests.length, 2);
  assert.deepEqual(requests[0].url.searchParams.getAll('spent_on'), ['gte.2026-12-01', 'lt.2027-01-01']);
  assert.equal(requests[0].url.searchParams.get('order'), 'spent_on.desc,id.asc');
});

h.it('sends arguments and reads columns the database accepts', async () => {
  const input = {
    id: null, name: 'Leche', flavor_id: null, purchase_price: 10000, purchase_quantity: 1000.5, unit: 'g',
    quantity_q: 0.5, quantity_m: 0,
  };
  const { client, requests } = fakeClient(() => ({ body: { ...input, id: 'c1' } }));
  assert.equal((await saveCostItem(client, input)).id, 'c1');
  const names = Object.keys(requests[0].body);
  await h.as('owner', () => h.rows(
    `select * from public.save_cost_item(${names.map((name, i) => `${name} => $${i + 1}`).join(', ')})`,
    Object.values(requests[0].body)));
  assert.equal((await h.as('owner', () => h.rows(`select ${COST_ITEM_COLUMNS} from public.cost_items`))).length, 1);
  await h.as('owner', () => h.rows(`select ${EXPENSE_COLUMNS} from public.expenses`));
});
