import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DELIVERY_COLUMNS, DELIVERY_ORDER_COLUMNS } from '../src/core/club/club.actions.ts';
import { formatDay, shiftDay, today } from '../src/core/orders/dates.ts';
import { clubUntil, parseHorizon, sumPots } from '../src/core/production/production.ts';
import { setup } from './harness.js';

const h = setup();

test('counts days in Cordoba, not in UTC', () => {
  assert.equal(today(Date.parse('2026-03-01T02:59:00Z')), '2026-02-28');
  assert.equal(today(Date.parse('2026-03-01T03:00:00Z')), '2026-03-01');
  assert.equal(shiftDay('2026-12-28', 6), '2027-01-03');
  assert.equal(shiftDay('2026-03-01', -1), '2026-02-28');
  assert.equal(formatDay('2026-01-05'), 'lun 05/01');
});

test('reads the Club horizon from the URL', () => {
  assert.equal(parseHorizon('0'), 0);
  assert.equal(parseHorizon('27'), 27);
  for (const value of [null, '', '5', 'x']) assert.equal(parseHorizon(value), 6);
  assert.equal(clubUntil('2026-03-30', 6), '2026-04-05');
});

/** The same rows the panel reads, shaped like the embedded API response. */
async function detail(until) {
  const orders = await h.rows(`select id, number, status, delivery_mode, customer_name from public.orders
    where status in ('new', 'preparing')`);
  for (const order of orders) {
    order.order_items = await h.rows(
      'select id, kind, product_id, name, detail, quantity from public.order_items where order_id = $1', [order.id]);
    for (const item of order.order_items) {
      item.order_item_pots = await h.rows(
        'select flavor_id, size_id, pots from public.order_item_pots where order_item_id = $1', [item.id]);
    }
  }
  const deliveries = await h.rows(`select ${DELIVERY_COLUMNS.replace('id,', 'd.id,').replace('status,', 'd.status,')},
      json_build_object('size_id', s.size_id) as club_subscriptions
    from public.club_deliveries d join public.club_subscriptions s on s.id = d.subscription_id
    where d.status = 'pending' and d.scheduled_date <= $1`, [until]);
  return { orders, deliveries };
}

h.it('lists exactly the orders and deliveries behind production_pending', async () => {
  await h.manualOrder({ items: { 'c|club|4': 1, 'h|choco|q': 2, 'c|sem|1': 1 } });
  const { id } = await h.manualOrder({ items: { 'c|club|8': 1, 'h|cookies|m': 1 } });
  await h.call('set_order_status', [id, 'preparing']);
  await h.call('set_order_status', [id, 'ready']);
  const day = await h.value("select (now() at time zone 'America/Argentina/Cordoba')::date::text");
  for (const horizon of [0, 6, 27]) {
    const until = clubUntil(day, horizon);
    const rpc = await h.as('seller', () =>
      h.rows('select flavor_id, size_id, pots::int from public.production_pending($1)', [until]));
    const { orders, deliveries } = await detail(until);
    const summed = sumPots(orders, deliveries, new Set(['club']));
    assert.deepEqual(Object.fromEntries(summed), Object.fromEntries(rpc.map((r) => [`${r.flavor_id}|${r.size_id}`, r.pots])), `${horizon}`);
  }
});

h.it('reads delivery and order columns that exist, for staff only', async () => {
  await h.manualOrder({ items: { 'c|club|4': 1 } });
  const read = (who) => h.as(who, async () => ({
    deliveries: await h.rows(`select ${DELIVERY_COLUMNS} from public.club_deliveries`),
    orders: await h.rows(`select ${DELIVERY_ORDER_COLUMNS} from public.orders`),
  }));
  assert.equal((await read('seller')).deliveries.length, 4);
  for (const who of ['inactive', 'stranger']) assert.equal((await read(who)).deliveries.length, 0, who);
  await h.fails('not_authorized', () => h.call('production_pending', [null], 'stranger'));
});
