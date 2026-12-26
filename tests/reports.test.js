import assert from 'node:assert/strict';
import { setup } from './harness.js';

const h = setup();

h.it('sums pending production by flavor and size, excluding finished orders', async () => {
  const make = async (items, path = []) => {
    const { id } = await h.manualOrder({ items });
    for (const status of path) await h.call('set_order_status', [id, status]);
  };
  await make({ 'h|choco|q': 1, 'c|sem|1': 1 });
  await make({ 'h|choco|q': 2 }, ['preparing']);
  await make({ 'h|choco|q': 4 }, ['preparing', 'ready']);
  await make({ 'h|choco|q': 8 }, ['preparing', 'ready', 'delivered']);
  await make({ 'h|choco|q': 16 }, ['cancelled']);
  assert.deepEqual(await h.as('seller', () => h.rows('select * from public.production_pending()')), [
    { flavor_id: 'choco', size_id: 'm', pots: 1 },
    { flavor_id: 'choco', size_id: 'q', pots: 3 },
    { flavor_id: 'cookies', size_id: 'm', pots: 1 },
  ]);
});

h.it('summarizes sales by Cordoba day, excluding cancelled orders', async () => {
  const at = async (timestamp, { paid = false, cancelled = false } = {}) => {
    const { id } = await h.manualOrder();
    if (paid) await h.call('set_order_payment', [id, 'paid', 'cash']);
    if (cancelled) await h.call('set_order_status', [id, 'cancelled']);
    await h.db.query('update public.orders set created_at = $1 where id = $2', [timestamp, id]);
  };
  await at('2026-03-10T02:59:59Z'); // 9 March 23:59 in Cordoba
  await at('2026-03-10T03:00:00Z', { paid: true });
  await at('2026-03-11T02:59:59Z');
  await at('2026-03-11T03:00:00Z');
  await at('2026-03-10T15:00:00Z', { cancelled: true });
  const rows = await h.as('seller', () => h.rows(
    `select day::text, orders::int, total::int, paid_total::int, pending_total::int
     from public.sales_summary('2026-03-10', '2026-03-10')`));
  assert.deepEqual(rows, [
    { day: '2026-03-10', orders: 2, total: 18720, paid_total: 9360, pending_total: 9360 },
  ]);
  const range = await h.as('owner', () => h.rows("select * from public.sales_summary('2026-03-09', '2026-03-11')"));
  assert.equal(range.length, 3);
  await h.fails('invalid_range', () => h.call('sales_summary', ['2026-03-11', '2026-03-10']));
  await h.fails('invalid_range', () => h.call('sales_summary', [null, '2026-03-10']));
});

h.it('keeps one current vote per voter and totals them for staff', async () => {
  const vote = (voter, candidate) =>
    h.as('service_role', () => h.rows('select public.cast_vote($1, $2)', [voter, candidate]));
  await vote('voter-hash-aaaaaaaa', 'ddl');
  await vote('voter-hash-aaaaaaaa', 'avellanas');
  await vote('voter-hash-bbbbbbbb', 'avellanas');
  await h.fails('invalid_candidate', () => vote('voter-hash-aaaaaaaa', 'vainilla'));
  await h.fails('invalid_candidate', () => vote('voter-hash-aaaaaaaa', 'menta'));
  await h.fails('invalid_voter_hash', () => vote('short', 'avellanas'));
  await h.db.query("update public.vote_candidates set active = false where id = 'pistacho'");
  await h.fails('invalid_candidate', () => vote('voter-hash-cccccccc', 'pistacho'));
  const totals = await h.as('seller', () => h.rows('select candidate_id, votes::int from public.vote_totals()'));
  assert.deepEqual(totals.map((t) => [t.candidate_id, t.votes]), [
    ['pistacho', 0], ['avellanas', 2], ['ddl', 0], ['menta', 0],
  ]);
});
