import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CANDIDATE_COLUMNS, SETTINGS_COLUMNS, updateSettings } from '../src/core/settings/settings.actions.ts';
import { candidateNameError, candidateSchema, settingsSchema } from '../src/core/settings/settings.ts';
import { checkMemberChange } from '../src/core/staff/members.ts';
import { addStaffByEmail } from '../src/core/staff/staff.actions.ts';
import { setup } from './harness.js';

const h = setup();
const person = (user_id, role = 'seller', active = true) => ({ user_id, full_name: `Persona ${user_id}`, role, active });

test('blocks leaving no active owner and warns before losing access', () => {
  const owner = person('a', 'owner');
  const check = (list, member, role, active, me = 'a') => checkMemberChange(list, member, { role, active }, me);
  assert.ok(check([owner, person('b', 'owner', false)], owner, 'seller', true).blocked);
  assert.ok(check([owner], owner, 'owner', false).blocked);
  const two = [owner, person('b', 'owner')];
  assert.match(check(two, owner, 'seller', true).confirm, /dejar de ser dueño/);
  assert.match(check(two, owner, 'owner', false).confirm, /tu propia cuenta/);
  assert.match(check(two, two[1], 'owner', false).confirm, /no va a poder usar/);
  assert.match(check(two, person('c'), 'owner', true).confirm, /cambiar precios/);
  assert.deepEqual(check(two, owner, 'owner', true), {});
});

test('limits candidate names', () => {
  assert.ok(candidateNameError(' a '));
  assert.ok(candidateNameError('x'.repeat(61)));
  assert.equal(candidateNameError('Menta'), undefined);
});

test('sends the email normalized and treats a save that matches nothing as a failure', async () => {
  let sent;
  const rpc = { rpc: async (name, args) => (sent = { name, args }, { data: person('z'), error: null }) };
  await addStaffByEmail(rpc, { email: '  Ana@Example.COM ', fullName: ' Ana ', role: 'seller' });
  assert.deepEqual(sent, { name: 'add_staff_by_email', args: { p_email: 'ana@example.com', p_full_name: 'Ana', p_role: 'seller' } });

  const current = { orders_open: false, closed_message: '', opening_hours: '' };
  const query = (result) => {
    const chain = { eq: () => chain, is: () => chain, select: () => chain, update: () => chain, maybeSingle: async () => ({ data: current, error: null }), then: (ok) => ok(result) };
    return { from: () => chain };
  };
  // Another device closed it first.
  await assert.rejects(updateSettings(query({ data: [], error: null }), { orders_open: true }, { orders_open: false }), { code: 'conflict' });
  // Nothing changed underneath, so RLS filtered the write.
  await assert.rejects(updateSettings(query({ data: [], error: null }), { orders_open: false }, { orders_open: true }), { code: 'not_authorized' });
});

h.it('reads the settings and candidate columns, and only owners write them', async () => {
  settingsSchema.parse(await h.as('seller', () => h.row(`select ${SETTINGS_COLUMNS} from public.store_settings`)));
  candidateSchema.parse(await h.as('seller', () => h.row(`select ${CANDIDATE_COLUMNS} from public.vote_candidates limit 1`)));
  const close = (who) => h.as(who, () => h.rows(
    "update public.store_settings set orders_open = false, updated_at = now() where id = 'true' and orders_open returning id"));
  assert.equal((await close('seller')).length, 0);
  assert.equal((await close('owner')).length, 1);
  await h.fails('store_closed', () => h.webOrder());
  await h.manualOrder();
});
