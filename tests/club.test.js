import assert from 'node:assert/strict';
import { setup } from './harness.js';

const h = setup();

const deliveries = () => h.rows(`
  select d.id, d.sequence, d.status, d.chocolate_pots as choco, d.cookies_pots as cookies,
         d.scheduled_date - (now() at time zone 'America/Argentina/Cordoba')::date as days
  from public.club_deliveries d order by d.subscription_id, d.sequence`);
const subscriptions = async () =>
  (await h.rows('select status from public.club_subscriptions')).map((s) => s.status);
async function trackQuarters(pots) {
  await h.track('choco', 'q', pots);
  await h.track('cookies', 'q', pots);
}
const quarters = async () => [await h.pots('choco', 'q'), await h.pots('cookies', 'q')];
const production = () => h.as('seller', () => h.rows('select * from public.production_pending()'));

h.it('creates one subscription of 4 weekly deliveries of 2 pots per Club unit', async () => {
  await trackQuarters(20);
  const order = await h.webOrder({ items: { 'c|club|3': 2 } });
  assert.equal(order.total, 134800);
  assert.deepEqual(await subscriptions(), ['active', 'active']);
  const rows = await deliveries();
  assert.equal(rows.length, 8);
  assert.deepEqual(rows.slice(0, 4).map((d) => d.days), [0, 7, 14, 21]);
  for (const d of rows) assert.equal(d.choco + d.cookies, 2);
  assert.equal(rows.reduce((n, d) => n + d.choco, 0), 6);
  assert.deepEqual(await quarters(), [14, 10], 'all 8 pots per unit are reserved at creation');
});

h.it('splits every chocolate count across the deliveries', async () => {
  for (let choc = 0; choc <= 8; choc += 1) {
    const { id } = await h.manualOrder({ items: { [`c|club|${choc}`]: 1 } });
    const split = await h.row(`select sum(d.chocolate_pots)::int as choc, sum(d.cookies_pots)::int as cook,
        max(d.chocolate_pots) as max, count(*)::int as n
      from public.club_deliveries d join public.club_subscriptions s on s.id = d.subscription_id
      where s.order_id = $1`, [id]);
    assert.deepEqual([split.choc, split.cook, split.n], [choc, 8 - choc, 4]);
    assert.ok(split.max <= 2);
  }
});

h.it('rejects the Club when stock cannot cover all 8 pots', async () => {
  await trackQuarters(3);
  await h.fails('insufficient_stock', () => h.webOrder({ items: { 'c|club|4': 1 } }));
});

h.it('updates deliveries and completes the subscription', async () => {
  const { id } = await h.manualOrder({ items: { 'c|club|4': 1 } });
  const [first, ...rest] = await deliveries();
  const done = await h.call('update_club_delivery', [first.id, 'delivered']);
  assert.ok(done.delivered_at);
  const undone = await h.call('update_club_delivery', [first.id, 'pending']);
  assert.equal(undone.delivered_at, null);
  const moved = await h.call('update_club_delivery', [first.id, null, '2027-01-05', 'martes']);
  assert.deepEqual([moved.status, moved.note], ['pending', 'martes']);
  assert.equal(moved.scheduled_date.toISOString().slice(0, 10), '2027-01-05');
  for (const d of [first, ...rest]) await h.call('update_club_delivery', [d.id, 'delivered']);
  assert.deepEqual(await subscriptions(), ['completed']);
  await h.fails('invalid_transition', () => h.call('update_club_delivery', [first.id, 'cancelled']));
  await h.fails('invalid_transition', () => h.call('update_club_delivery', [first.id, 'lost']));
  await h.fails('delivery_not_found', () => h.call('update_club_delivery', [id, 'delivered']));
  assert.equal(await h.value("select count(*)::int from public.order_events where type = 'club_delivery'"), 7);
});

h.it('cancels a single delivery and returns its pots once', async () => {
  await trackQuarters(10);
  const { id } = await h.manualOrder({ items: { 'c|club|4': 1 } });
  await h.call('set_order_status', [id, 'preparing']);
  await h.call('set_order_status', [id, 'ready']);
  await h.call('set_order_status', [id, 'delivered']);
  const [first] = await deliveries();
  await h.call('update_club_delivery', [first.id, 'cancelled']);
  await h.call('update_club_delivery', [first.id, 'cancelled']);
  assert.deepEqual(await quarters(), [7, 7]);
  await h.fails('delivery_cancelled', () => h.call('update_club_delivery', [first.id, 'pending']));
});

h.it('cancelling the order returns only the pots not yet delivered', async () => {
  await trackQuarters(10);
  const { id } = await h.manualOrder({ items: { 'c|club|4': 1, 'h|choco|q': 1 } });
  assert.deepEqual(await quarters(), [5, 6]);
  const [first, second] = await deliveries();
  await h.call('update_club_delivery', [first.id, 'delivered']);
  await h.call('update_club_delivery', [second.id, 'cancelled']);
  assert.deepEqual(await quarters(), [6, 7]);
  await h.call('set_order_status', [id, 'cancelled']);
  await h.call('set_order_status', [id, 'cancelled']);
  assert.deepEqual(await quarters(), [9, 9], 'the delivered 1 + 1 pots stay out');
  assert.deepEqual((await deliveries()).map((d) => d.status), ['delivered', 'cancelled', 'cancelled', 'cancelled']);
  assert.deepEqual(await subscriptions(), ['cancelled']);
  await h.fails('order_cancelled', () => h.call('update_club_delivery', [first.id, 'pending']));
});

h.it('counts due Club deliveries in production, independently of the order status', async () => {
  const { id } = await h.manualOrder({ items: { 'c|club|8': 1, 'h|cookies|m': 1 } });
  assert.deepEqual(await production(), [
    { flavor_id: 'choco', size_id: 'q', pots: 2 },
    { flavor_id: 'cookies', size_id: 'm', pots: 1 },
  ]);
  const later = await h.as('seller', () => h.rows(
    "select * from public.production_pending((now() at time zone 'America/Argentina/Cordoba')::date + 30)"));
  assert.equal(later.find((r) => r.flavor_id === 'choco').pots, 8);
  await h.call('set_order_status', [id, 'preparing']);
  await h.call('set_order_status', [id, 'ready']);
  assert.deepEqual(await production(), [{ flavor_id: 'choco', size_id: 'q', pots: 2 }]);
  const [first] = await deliveries();
  await h.call('update_club_delivery', [first.id, 'delivered']);
  assert.deepEqual(await production(), []);
});
