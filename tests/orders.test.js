import assert from 'node:assert/strict';
import { setup } from './harness.js';

const h = setup();
const ACCEPTANCE = { 'h|cookies|m': 1, 'h|choco|q': 2 };

h.it('seeds the storefront catalog', async () => {
  assert.deepEqual(await h.rows('select id, price_pickup, price_delivery from public.sizes order by sort_order'), [
    { id: 'q', price_pickup: 9360, price_delivery: 12960 },
    { id: 'm', price_pickup: 15120, price_delivery: 19440 },
  ]);
  assert.deepEqual(await h.rows('select id, price, pot_count, allow_mix from public.combos order by sort_order'), [
    { id: 'deg', price: 16800, pot_count: 2, allow_mix: false },
    { id: 'sem', price: 27200, pot_count: 2, allow_mix: true },
    { id: 'club', price: 67400, pot_count: 8, allow_mix: true },
  ]);
  assert.deepEqual(await h.rows('select id, available from public.flavors order by sort_order'), [
    { id: 'choco', available: true },
    { id: 'cookies', available: true },
    { id: 'dubai', available: true },
    { id: 'menta', available: true },
    { id: 'frutilla', available: false },
  ]);
  assert.equal(await h.value('select orders_open from public.store_settings'), true);
  assert.equal(await h.value('select count(*)::int from public.stock where not tracked'), 10);
  assert.equal(await h.value('select count(*)::int from public.vote_candidates'), 4);
  assert.equal(await h.value("select active from public.vote_candidates where id = 'menta'"), false);
});

h.it('sells the added flavors at the standard size prices', async () => {
  const items = { 'h|dubai|m': 1, 'h|menta|q': 1 };
  assert.equal((await h.webOrder({ items, mode: 'r' })).total, 15120 + 9360);
  assert.equal((await h.webOrder({ items, mode: 'd' })).total, 19440 + 12960);
});

h.it('computes the acceptance totals: 33840 pickup, 45360 delivery', async () => {
  const pickup = await h.webOrder({ items: ACCEPTANCE, mode: 'r' });
  assert.equal(pickup.total, 33840);
  assert.equal(pickup.shipping_cost, 0);
  assert.equal(pickup.replayed, false);
  const delivery = await h.webOrder({ items: ACCEPTANCE, mode: 'd' });
  assert.equal(delivery.total, 45360);
  assert.equal(delivery.shipping_cost, 0);
  assert.equal(delivery.number, pickup.number + 1);
});

h.it('stores snapshots, pots and the creation event', async () => {
  const { id } = await h.webOrder({ items: ACCEPTANCE, note: '  sin apuro ' });
  const order = await h.order(id);
  assert.equal(order.source, 'web');
  assert.equal(order.status, 'new');
  assert.equal(order.customer_note, 'sin apuro');
  assert.equal(order.customer_address, null, 'pickup drops the address');
  await h.db.query('update public.sizes set price_pickup = 1');
  await h.db.query("update public.flavors set name = 'Renamed'");
  const items = await h.rows('select name, detail, quantity, unit_price, line_total from public.order_items order by cart_key');
  assert.deepEqual(items, [
    { name: 'Chocolate', detail: '1/4 kg', quantity: 2, unit_price: 9360, line_total: 18720 },
    { name: 'Cookies & Cream', detail: '1/2 kg', quantity: 1, unit_price: 15120, line_total: 15120 },
  ]);
  assert.deepEqual(await h.rows('select type, actor from public.order_events'), [{ type: 'created', actor: null }]);
});

h.it('prices combos, splits their pots and leaves combo delivery to be agreed', async () => {
  const order = await h.webOrder({ mode: 'd', items: { 'c|deg|1': 2, 'c|sem|0': 1, 'h|choco|q': 1 } });
  assert.equal(order.total, 2 * 16800 + 27200 + 12960);
  assert.equal(order.shipping_cost, null);
  assert.deepEqual(await h.rows(`select flavor_id, size_id, sum(pots)::int as pots
    from public.order_item_pots group by 1, 2 order by 1, 2`), [
    { flavor_id: 'choco', size_id: 'q', pots: 3 },
    { flavor_id: 'cookies', size_id: 'm', pots: 2 },
    { flavor_id: 'cookies', size_id: 'q', pots: 2 },
  ]);
  const details = await h.rows("select detail from public.order_items where kind = 'c' order by cart_key");
  assert.deepEqual(details.map((d) => d.detail), [
    '1 Chocolate y 1 Cookies & Cream, 1/4 kg',
    '2 Cookies & Cream, 1/2 kg',
  ]);
  assert.equal((await h.webOrder({ mode: 'r', items: { 'c|sem|2': 1 } })).shipping_cost, 0);
});

h.it('rejects invalid input with stable codes and saves nothing', async () => {
  const cases = [
    ['invalid_idempotency_key', { key: 'short' }],
    ['invalid_idempotency_key', { key: null }],
    ['invalid_ip_hash', { ip: null }],
    ['invalid_name', { name: ' a ' }],
    ['invalid_name', { name: 'a'.repeat(81) }],
    ['invalid_phone', { phone: '1234567' }],
    ['invalid_phone', { phone: null }],
    ['invalid_phone', { phone: '1'.repeat(16) }],
    ['invalid_phone', { phone: `12345678${' '.repeat(30)}` }],
    ['invalid_delivery_mode', { mode: 'x' }],
    ['invalid_address', { mode: 'd', address: null }],
    ['invalid_address', { mode: 'd', address: '  a ' }],
    ['invalid_address', { mode: 'd', address: 'a'.repeat(201) }],
    ['note_too_long', { note: 'a'.repeat(501) }],
    ['invalid_items', { items: '[1]' }],
    ['invalid_items', { items: null }],
    ['empty_order', { items: {} }],
    ...[0, -1, 1.5, 51, '2', null].map((q) => ['invalid_quantity', { items: { 'h|choco|q': q } }]),
    ...['h|choco', 'x|choco|q', 'h|vainilla|q', 'h|choco|xl', 'c|nope|1', 'c|sem|a', 'c|sem|-1', 'c|sem|01']
      .map((k) => ['invalid_item', { items: { [k]: 1 } }]),
    ...['c|sem|3', 'c|deg|0', 'c|deg|2', 'c|club|9'].map((k) => ['invalid_combo_split', { items: { [k]: 1 } }]),
    ['order_too_large', { items: { 'h|choco|q': 50, 'h|choco|m': 50, 'h|cookies|q': 50, 'h|cookies|m': 50, 'c|sem|1': 1 } }],
    ['item_unavailable', { items: { 'h|frutilla|q': 1 } }],
    ['item_unavailable', { items: { 'h|choco|q': 1, 'h|frutilla|m': 1 } }],
  ];
  for (const [code, overrides] of cases) await h.fails(code, () => h.webOrder(overrides));
  assert.equal(await h.value('select count(*)::int from public.orders'), 0);
  assert.equal(await h.value('select count(*)::int from public.customers'), 0);
});

h.it('accepts exactly 200 units', async () => {
  const items = { 'h|choco|q': 50, 'h|choco|m': 50, 'h|cookies|q': 50, 'h|cookies|m': 50 };
  await h.webOrder({ items });
});

h.it('rejects unavailable combos and combos using an unavailable flavor', async () => {
  await h.db.query("update public.combos set available = false where id = 'sem'");
  await h.fails('item_unavailable', () => h.webOrder({ items: { 'c|sem|1': 1 } }));
  await h.db.query("update public.flavors set available = false where id = 'cookies'");
  await h.fails('item_unavailable', () => h.webOrder({ items: { 'c|deg|1': 1 } }));
  await h.fails('item_unavailable', () => h.webOrder({ items: { 'c|club|4': 1 } }));
  await h.webOrder({ items: { 'c|club|8': 1 } });
});

h.it('closes the store for web orders only', async () => {
  const key = h.newKey();
  const first = await h.webOrder({ key });
  await h.db.query('update public.store_settings set orders_open = false');
  await h.fails('store_closed', () => h.webOrder());
  assert.equal((await h.webOrder({ key })).id, first.id, 'replay still answers');
  await h.manualOrder();
});

h.it('returns the original order for a repeated idempotency key', async () => {
  const key = h.newKey();
  const first = await h.webOrder({ key });
  const replay = await h.webOrder({ key, items: { 'h|choco|m': 5 }, name: 'Otra' });
  assert.deepEqual(replay, { ...first, replayed: true });
  const manualKey = h.newKey();
  const manual = await h.manualOrder({ key: manualKey });
  assert.equal((await h.manualOrder({ key: manualKey })).id, manual.id);
  assert.equal(await h.value('select count(*)::int from public.orders'), 2);
  assert.equal(await h.value('select count(*)::int from public.order_items'), 2);
});

h.it('limits web orders to 5 per 10 minutes per IP hash', async () => {
  const key = h.newKey();
  await h.webOrder({ key });
  for (let i = 0; i < 4; i += 1) await h.webOrder();
  await h.fails('rate_limited', () => h.webOrder());
  await h.webOrder({ key });
  await h.webOrder({ ip: 'another-ip-hash-000' });
  await h.manualOrder();
  await h.db.query("update public.orders set created_at = now() - interval '11 minutes'");
  await h.webOrder();
});

h.it('limits web orders to 20 per 24 hours per IP hash', async () => {
  for (let batch = 0; batch < 4; batch += 1) {
    for (let i = 0; i < 5; i += 1) await h.webOrder();
    await h.db.query("update public.orders set created_at = created_at - interval '1 hour'");
  }
  await h.fails('rate_limited', () => h.webOrder());
  await h.db.query("update public.orders set created_at = created_at - interval '21 hours'");
  await h.webOrder();
});

h.it('normalizes Argentine phones so one person is one customer', async () => {
  const same = [
    '3516598216', '351 659-8216', '0351 6598216', '0351 15 6598216', '351 15 659 8216',
    '+54 9 351 659 8216', '+54 351 6598216', '5493516598216', '00 54 9 351 6598216',
    '9 351 6598216', '+54 9 0351 15 6598216',
  ];
  for (const phone of same) {
    assert.equal(await h.value('select public.normalize_phone($1)', [phone]), '3516598216', phone);
  }
  for (const [input, expected] of [
    ['011 15 2345-6789', '1123456789'],
    ['02966 15 123456', '2966123456'],
    ['156598216', '156598216'],
    ['+1 (415) 555-0100', '14155550100'],
  ]) {
    assert.equal(await h.value('select public.normalize_phone($1)', [input]), expected, input);
  }
  await h.webOrder({ phone: '0351 15 6598216' });
  await h.webOrder({ phone: '+54 9 351 659 8216' });
  assert.equal(await h.value('select count(*)::int from public.customers'), 1);
  assert.deepEqual(await h.rows('select distinct customer_phone from public.orders'), [{ customer_phone: '3516598216' }]);
});

h.it('does not let web orders overwrite customer data; manual orders update it', async () => {
  const customer = () => h.row('select name, address from public.customers');
  await h.webOrder({ name: 'Primero' });
  assert.deepEqual(await customer(), { name: 'Primero', address: null });
  await h.webOrder({ name: 'Segundo', mode: 'd', address: 'Calle Uno 111' });
  assert.deepEqual(await customer(), { name: 'Primero', address: 'Calle Uno 111' });
  await h.webOrder({ name: 'Tercero', mode: 'd', address: 'Calle Dos 222' });
  assert.deepEqual(await customer(), { name: 'Primero', address: 'Calle Uno 111' });
  await h.manualOrder({ name: 'Cuarto', mode: 'd', address: 'Calle Tres 333' });
  assert.deepEqual(await customer(), { name: 'Cuarto', address: 'Calle Tres 333' });
  await h.manualOrder({ name: 'Quinto' });
  assert.deepEqual(await customer(), { name: 'Quinto', address: 'Calle Tres 333' });
});

h.it('records who created a manual order and its internal note', async () => {
  const { id } = await h.manualOrder({ internal: 'por Instagram' });
  const order = await h.order(id);
  assert.equal(order.source, 'manual');
  assert.equal(order.internal_note, 'por Instagram');
  assert.equal(order.ip_hash, null);
  assert.equal((await h.row('select actor from public.order_events')).actor.endsWith('2'), true);
  await h.fails('note_too_long', () => h.manualOrder({ internal: 'a'.repeat(1001) }));
});
