import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DELIVERY_SELECT, deliveryArgs } from '../src/core/club/club.actions.ts';
import { isOverdue, parseClubView, splitPending, weekEnd } from '../src/core/club/club.ts';
import { setup } from './harness.js';

const h = setup();
const delivery = (scheduled_date, status = 'pending') => ({ scheduled_date, status });

test('splits pending deliveries into overdue, this week and later', () => {
  const rows = ['2026-12-25', '2026-12-26', '2027-01-01', '2027-01-02'].map((day) => delivery(day));
  const groups = splitPending([...rows, delivery('2026-12-01', 'delivered')], '2026-12-26');
  assert.equal(weekEnd('2026-12-26'), '2027-01-01');
  assert.deepEqual(groups.atrasadas, [rows[0]]);
  assert.deepEqual(groups.semana, [rows[1], rows[2]]);
  assert.deepEqual(groups.proximas, [rows[3]]);
  assert.equal(isOverdue(delivery('2026-12-25', 'delivered'), '2026-12-26'), false);
  assert.equal(parseClubView('atrasadas'), 'atrasadas');
  assert.equal(parseClubView('x'), 'semana');
  assert.ok(DELIVERY_SELECT.includes('club_subscriptions!inner('));
});

async function change(who, id, values) {
  const args = deliveryArgs(id, values);
  const named = Object.keys(args).map((name, index) => `${name} => $${index + 1}`).join(', ');
  return h.as(who, () => h.row(`select status, scheduled_date::text, note from public.update_club_delivery(${named})`, Object.values(args)));
}

h.it('delivers, undoes, reschedules, notes and cancels with stock returned once', async () => {
  await h.track('choco', 'q', 8);
  await h.track('cookies', 'q', 8);
  await h.manualOrder({ items: { 'c|club|4': 1 } });
  const first = await h.value('select id from public.club_deliveries where sequence = 1');
  for (const who of ['inactive', 'stranger']) await h.fails('not_authorized', () => change(who, first, { status: 'delivered' }));
  await h.fails(/permission denied/, () => change('anon', first, { status: 'delivered' }));

  assert.equal((await change('seller', first, { status: 'delivered' })).status, 'delivered');
  assert.equal((await change('owner', first, { status: 'pending' })).status, 'pending');
  assert.equal((await change('seller', first, { date: '2027-02-01' })).scheduled_date, '2027-02-01');
  assert.equal((await change('seller', first, { note: 'Sin timbre' })).note, 'Sin timbre');
  assert.equal((await change('seller', first, { note: '' })).note, '');

  const free = await h.pots('choco', 'q');
  assert.equal((await change('seller', first, { status: 'cancelled' })).status, 'cancelled');
  await change('seller', first, { status: 'cancelled' });
  assert.equal(await h.pots('choco', 'q'), free + 1);
  await h.fails('delivery_cancelled', () => change('seller', first, { status: 'pending' }));
});
