import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toAppError } from '../src/core/errors/appError.ts';
import { parseAmount } from '../src/core/money.ts';
import { describeEvent } from '../src/core/orders/events.ts';
import { orderRpc } from '../src/core/orders/orders.actions.ts';
import { mapsLink, whatsappLink, whatsappMessage } from '../src/core/orders/whatsapp.ts';
import { setup } from './harness.js';

const h = setup();
const base = {
  number: 7, status: 'ready', delivery_mode: 'r', customer_name: 'Ana Test',
  customer_phone: '3515550001', shipping_cost: 0, total: 33840,
};

test('links WhatsApp only for 10 digit numbers', () => {
  const direct = whatsappLink(base);
  assert.equal(direct.direct, true);
  assert.ok(direct.url.startsWith('https://wa.me/5493515550001?text='));
  assert.equal(decodeURIComponent(direct.url.split('text=')[1]), whatsappMessage(base));
  const other = whatsappLink({ ...base, customer_phone: '155550001' });
  assert.equal(other.direct, false);
  assert.ok(other.url.startsWith('https://wa.me/?text='));
});

test('adapts the message to status, delivery and pending shipping', () => {
  assert.match(whatsappMessage(base), /^Hola Ana! .*#7: tu pedido ya está listo para retirar\. Total: \$33\.840\.$/);
  assert.match(whatsappMessage({ ...base, status: 'new', delivery_mode: 'd', shipping_cost: null }), /sin el envío/);
  assert.doesNotMatch(whatsappMessage({ ...base, status: 'cancelled' }), /Total/);
  assert.ok(mapsLink('Calle 1 #2').includes('query=Calle%201%20%232'));
});

test('parses hand typed amounts strictly', () => {
  assert.equal(parseAmount('$ 1.500'), 1500);
  assert.equal(parseAmount('0'), 0);
  for (const text of ['', '-5', '1,5', '1.5', 'abc', '12345678']) assert.equal(parseAmount(text), null, text);
});

h.it('runs every order change and describes its events', async () => {
  const { id } = await h.manualOrder({ mode: 'd', items: { 'c|sem|1': 1 } });
  const changes = [
    { type: 'status', status: 'preparing' },
    { type: 'payment', status: 'paid', method: 'transfer' },
    { type: 'payment', status: 'pending', method: null },
    { type: 'shipping', cost: 2000 },
    { type: 'shipping', cost: null },
    { type: 'discount', discount: 100 },
    { type: 'note', note: 'ok' },
  ];
  for (const change of changes) {
    const { fn, args } = orderRpc(id, change);
    const named = Object.keys(args).map((name, index) => `${name} => $${index + 1}`).join(', ');
    await h.as('seller', () => h.rows(`select * from public.${fn}(${named})`, Object.values(args)));
  }
  const events = await h.rows('select type, data from public.order_events order by id');
  const labels = { status: { new: 'Nuevo', preparing: 'Preparando' }, payment: { paid: 'Pagado', pending: 'Falta pagar' }, method: { transfer: 'Transferencia' } };
  assert.deepEqual(events.map((event) => describeEvent(event, labels)), [
    'Pedido creado',
    'Estado: Nuevo → Preparando',
    'Pago: Pagado (Transferencia)',
    'Pago: Falta pagar',
    'Envío: $2.000',
    'Envío: a coordinar',
    'Descuento: $100',
    'Se actualizó la nota interna',
  ]);
  const { fn } = orderRpc(id, { type: 'status', status: 'delivered' });
  await h.fails('invalid_transition', () => h.as('seller', () => h.rows(`select public.${fn}($1, 'delivered')`, [id])));
  assert.equal(toAppError({ message: 'invalid_transition' }).code, 'invalid_transition');
});
