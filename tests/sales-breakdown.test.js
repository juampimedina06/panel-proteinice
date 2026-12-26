import assert from 'node:assert/strict';
import { setup } from './harness.js';

const h = setup();
const breakdown = (from, to, who = 'seller') =>
  h.as(who, () => h.value('select public.sales_breakdown($1, $2)', [from, to]));

async function orderAt(timestamp, { cancelled = false, ...order } = {}) {
  const { id } = await h.manualOrder(order);
  if (cancelled) await h.call('set_order_status', [id, 'cancelled']);
  await h.db.query('update public.orders set created_at = $1 where id = $2', [timestamp, id]);
}

h.it('is for active staff only', async () => {
  for (const who of ['anon', 'inactive', 'stranger', 'service_role']) {
    await h.fails(who === 'anon' || who === 'service_role' ? /permission denied/ : 'not_authorized',
      () => breakdown('2026-03-10', '2026-03-10', who));
  }
  await breakdown('2026-03-10', '2026-03-10', 'owner');
});

h.it('cuts days at Cordoba midnight and leaves cancelled orders out', async () => {
  await orderAt('2026-03-10T02:59:59Z', { items: { 'h|cookies|q': 1 } }); // 9 March 23:59
  await orderAt('2026-03-10T03:00:00Z', { items: { 'h|choco|q': 2, 'c|sem|1': 1 } });
  await orderAt('2026-03-11T02:59:59Z', { items: { 'h|cookies|m': 1 }, mode: 'd' });
  await orderAt('2026-03-11T03:00:00Z', { items: { 'h|choco|m': 1 } });
  await orderAt('2026-03-10T15:00:00Z', { items: { 'h|choco|q': 9 }, cancelled: true });
  await h.webOrder().then(({ id }) =>
    h.db.query("update public.orders set created_at = '2026-03-10T12:00:00Z' where id = $1", [id]));

  const data = await breakdown('2026-03-10', '2026-03-10');
  assert.deepEqual(data.flavors.map((f) => [f.id, f.pots]), [['choco', 4], ['cookies', 2]]);
  assert.deepEqual(data.sizes.map((s) => [s.id, s.pots]), [['q', 3], ['m', 3]].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])));
  assert.deepEqual(data.combos.map((c) => [c.id, c.units]), [['sem', 1]]);
  assert.deepEqual(data.delivery.map((d) => [d.id, d.orders]), [['d', 1], ['r', 2]]);
  assert.deepEqual(data.source.map((s) => [s.id, s.orders]), [['manual', 2], ['web', 1]]);

  // Both splits add up to what sales_summary reports for the same range.
  const summary = await h.row(
    `select sum(orders)::int as orders, sum(total)::int as total
     from (select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000002"}', true)) c,
          lateral public.sales_summary('2026-03-10', '2026-03-10')`);
  for (const split of [data.delivery, data.source]) {
    assert.equal(split.reduce((sum, row) => sum + row.orders, 0), summary.orders);
    assert.equal(split.reduce((sum, row) => sum + row.total, 0), summary.total);
  }
});

h.it('answers an empty range with empty lists and rejects a bad one', async () => {
  assert.deepEqual(await breakdown('2020-01-01', '2020-01-31'), {
    delivery: [], source: [], flavors: [], sizes: [], combos: [],
  });
  await h.fails('invalid_range', () => breakdown('2026-03-11', '2026-03-10'));
  await h.fails('invalid_range', () => breakdown(null, '2026-03-10'));
});
