import assert from 'node:assert/strict';
import { setup } from './harness.js';

const h = setup();
const STATUSES = ['new', 'preparing', 'ready', 'delivered', 'cancelled'];
const ALLOWED = new Set([
  'new>preparing', 'preparing>ready', 'ready>delivered', 'preparing>new', 'ready>preparing',
  'new>cancelled', 'preparing>cancelled', 'ready>cancelled',
]);

h.it('allows exactly the documented status transitions', async () => {
  const { id } = await h.manualOrder();
  for (const from of STATUSES) {
    for (const to of STATUSES) {
      await h.db.query('update public.orders set status = $1 where id = $2', [from, id]);
      if (from === to || ALLOWED.has(`${from}>${to}`)) {
        assert.equal((await h.call('set_order_status', [id, to])).status, to, `${from}>${to}`);
      } else {
        await h.fails('invalid_transition', () => h.call('set_order_status', [id, to]));
      }
    }
  }
  await h.fails('invalid_transition', () => h.call('set_order_status', [id, 'lost']));
  await h.fails('order_not_found', () => h.call('set_order_status', [crypto.randomUUID(), 'ready']));
});

h.it('records status changes with the actor, ignoring repeated clicks', async () => {
  const { id } = await h.manualOrder();
  await h.call('set_order_status', [id, 'preparing']);
  await h.call('set_order_status', [id, 'preparing'], 'owner');
  const events = await h.rows("select data, actor from public.order_events where type = 'status'");
  assert.equal(events.length, 1);
  assert.deepEqual(events[0].data, { from: 'new', to: 'preparing' });
  assert.ok(events[0].actor);
});

h.it('sets payment status and method', async () => {
  const { id } = await h.manualOrder();
  const paid = await h.call('set_order_payment', [id, 'paid', 'transfer']);
  assert.deepEqual([paid.payment_status, paid.payment_method], ['paid', 'transfer']);
  const pending = await h.call('set_order_payment', [id, 'pending', null]);
  assert.deepEqual([pending.payment_status, pending.payment_method], ['pending', null]);
  await h.fails('invalid_payment', () => h.call('set_order_payment', [id, 'free', null]));
  await h.fails('invalid_payment', () => h.call('set_order_payment', [id, 'paid', 'crypto']));
});

h.it('recomputes the total on shipping and discount and never goes negative', async () => {
  const { id } = await h.manualOrder({ mode: 'd', items: { 'c|sem|1': 1 } });
  assert.equal((await h.call('set_order_shipping', [id, 3000])).total, 30200);
  assert.equal((await h.call('set_order_discount', [id, 1200])).total, 29000);
  const agreed = await h.call('set_order_shipping', [id, null]);
  assert.deepEqual([agreed.shipping_cost, agreed.total], [null, 26000]);
  await h.fails('invalid_discount', () => h.call('set_order_discount', [id, 27201]));
  await h.fails('invalid_discount', () => h.call('set_order_discount', [id, -1]));
  await h.fails('invalid_discount', () => h.call('set_order_discount', [id, null]));
  await h.fails('invalid_shipping', () => h.call('set_order_shipping', [id, -1]));
  await h.fails('invalid_shipping', () => h.call('set_order_shipping', [id, 1000001]));
  await h.call('set_order_shipping', [id, 3000]);
  await h.call('set_order_discount', [id, 30200]);
  assert.equal((await h.order(id)).total, 0);
  // Lowering shipping below an existing discount clamps at zero.
  assert.equal((await h.call('set_order_shipping', [id, 0])).total, 0);
});

h.it('rejects shipping on pickup and price edits on cancelled orders', async () => {
  const pickup = await h.manualOrder();
  await h.fails('shipping_not_applicable', () => h.call('set_order_shipping', [pickup.id, 100]));
  const { id } = await h.manualOrder({ mode: 'd' });
  await h.call('set_order_status', [id, 'cancelled']);
  await h.fails('order_cancelled', () => h.call('set_order_shipping', [id, 100]));
  await h.fails('order_cancelled', () => h.call('set_order_discount', [id, 100]));
});

h.it('updates and clears the internal note', async () => {
  const { id } = await h.manualOrder();
  assert.equal((await h.call('update_order_internal_note', [id, ' llamar '])).internal_note, 'llamar');
  assert.equal((await h.call('update_order_internal_note', [id, ''])).internal_note, null);
  await h.fails('note_too_long', () => h.call('update_order_internal_note', [id, 'a'.repeat(1001)]));
});
