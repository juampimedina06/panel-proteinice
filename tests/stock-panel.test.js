import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClient } from '@supabase/supabase-js';
import { createAdjustmentGuard } from '../src/core/stock/adjustmentGuard.ts';
import { adjustStockArgs, fetchMovements, MOVEMENT_COLUMNS, STOCK_COLUMNS } from '../src/core/stock/stock.actions.ts';
import { isLowStock, LOW_STOCK, parseDelta } from '../src/core/stock/stock.ts';
import { fetchAll } from '../src/core/supabase/pages.ts';
import { AppError } from '../src/core/errors/appError.ts';
import { setup } from './harness.js';

const h = setup();
const ADD = { flavorId: 'choco', sizeId: 'q', delta: 4 };
const STOCK = { flavor_id: 'choco', size_id: 'q', pots: 4, tracked: false };
const memoryStorage = () => {
  const data = new Map();
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => void data.set(key, value) };
};

test('highlights only tracked pots at or under the threshold', () => {
  assert.equal(isLowStock({ tracked: true, pots: LOW_STOCK }), true);
  assert.equal(isLowStock({ tracked: true, pots: LOW_STOCK + 1 }), false);
  assert.equal(isLowStock({ tracked: false, pots: 0 }), false);
});

test('reads signed whole deltas', () => {
  assert.equal(parseDelta('+12'), 12);
  assert.equal(parseDelta(' -3 '), -3);
  for (const text of ['', '0', '1,5', 'x', '100001']) assert.equal(parseDelta(text), null, text);
});

test('sends one change per pot at a time', async () => {
  let answer;
  let sent = 0;
  const guard = createAdjustmentGuard({ storage: memoryStorage(), send: () => new Promise((resolve) => ((sent += 1), (answer = resolve))) });
  const first = guard.adjust(ADD);
  assert.equal(await guard.adjust(ADD), null);
  assert.equal(sent, 1);
  answer(STOCK);
  assert.deepEqual(await first, STOCK);
  assert.deepEqual(guard.getState(), {});
});

test('locks a pot after a lost answer until it is checked, across reloads', async () => {
  const storage = memoryStorage();
  const lost = () => Promise.reject(new AppError('network', 'sin conexión'));
  const guard = createAdjustmentGuard({ storage, send: lost });
  await assert.rejects(guard.adjust(ADD));
  assert.equal(guard.getState()['choco|q'], 'unknown');
  assert.equal(await guard.adjust(ADD), null);
  const reloaded = createAdjustmentGuard({ storage, send: lost });
  assert.equal(reloaded.getState()['choco|q'], 'unknown');
  reloaded.release('choco|q');
  assert.deepEqual(reloaded.getState(), {});
});

test('a page closed mid request comes back as unknown', () => {
  const storage = memoryStorage();
  createAdjustmentGuard({ storage, send: () => new Promise(() => {}) }).adjust(ADD);
  assert.equal(createAdjustmentGuard({ storage, send: () => null }).getState()['choco|q'], 'unknown');
});

test('a rejection by the database, or a tracking switch, leaves the pot free', async () => {
  const rejected = createAdjustmentGuard({ storage: memoryStorage(), send: () => Promise.reject(new AppError('insufficient_stock', 'x')) });
  await assert.rejects(rejected.adjust(ADD));
  assert.deepEqual(rejected.getState(), {});
  const toggled = createAdjustmentGuard({ storage: memoryStorage(), send: () => Promise.reject(new AppError('network', 'x')) });
  await assert.rejects(toggled.adjust({ ...ADD, delta: 0, tracked: true }));
  assert.deepEqual(toggled.getState(), {});
});

/** A real client serving a capped range of `rows`, like the API row limit does. */
function pagedClient(rows, cap = 2) {
  const offsets = [];
  const client = createClient('http://localhost:1', 'test-key', {
    global: {
      fetch: async (input) => {
        const url = new URL(String(input));
        const offset = Number(url.searchParams.get('offset') ?? 0);
        offsets.push(offset);
        const past = offset > 0 && offset >= rows.length;
        return new Response(JSON.stringify(past ? { code: 'PGRST103', message: 'range' } : rows.slice(offset, offset + cap)), {
          status: past ? 416 : 200,
          headers: { 'content-type': 'application/json', 'content-range': `0-1/${rows.length}` },
        });
      },
    },
  });
  return { client, offsets };
}

test('collects every row past the API cap', async () => {
  const { client, offsets } = pagedClient([1, 2, 3, 4, 5].map((id) => ({ id })));
  const rows = await fetchAll(() => client.from('t').select('id', { count: 'exact' }).order('id'));
  assert.equal(rows.length, 5);
  assert.deepEqual(offsets, [0, 2, 4]);
});

test('a history page past the end keeps the real total', async () => {
  const movement = {
    id: 1, flavor_id: 'choco', size_id: 'q', delta: 1, balance: 1, reason: 'adjustment', actor: null, note: null,
    created_at: '2026-01-01T00:00:00Z', order_id: null, orders: null,
  };
  const { client } = pagedClient([movement]);
  assert.deepEqual(await fetchMovements(client, 9, 'choco|q'), { movements: [], total: 1 });
});

h.it('adjusts stock with the arguments the function takes, for staff only', async () => {
  const run = (who, adjustment) => {
    const args = adjustStockArgs(adjustment);
    const named = Object.keys(args).map((name, index) => `${name} => $${index + 1}`).join(', ');
    return h.as(who, () => h.row(`select ${STOCK_COLUMNS} from public.adjust_stock(${named})`, Object.values(args)));
  };
  for (const who of ['inactive', 'stranger']) await h.fails('not_authorized', () => run(who, ADD));
  await h.fails(/permission denied/, () => run('anon', ADD));
  assert.equal((await run('seller', { ...ADD, tracked: true, note: ' Producción ' })).pots, 4);
  assert.equal((await run('owner', { ...ADD, delta: -1, note: 'Se rompió' })).pots, 3);
  assert.equal((await run('seller', { ...ADD, delta: 0, tracked: false })).tracked, false);
  await h.fails('insufficient_stock', () => run('seller', { ...ADD, delta: -10 }));
  const history = await h.as('seller', () => h.rows(`select ${MOVEMENT_COLUMNS} from public.stock_movements order by id`));
  assert.deepEqual(history.map((row) => [row.delta, row.balance, row.note]), [[4, 4, 'Producción'], [-1, 3, 'Se rompió']]);
});
