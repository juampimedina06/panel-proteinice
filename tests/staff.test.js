import assert from 'node:assert/strict';
import { setup, USERS } from './harness.js';

const h = setup();
const set = (user, role, active, name, who = 'owner') =>
  h.call('set_staff_member', [user, role, active, name ?? null], who);

h.it('lets owners add and change staff', async () => {
  const added = await set(USERS.stranger, 'seller', true, 'Nueva Persona');
  assert.deepEqual([added.role, added.active, added.full_name], ['seller', true, 'Nueva Persona']);
  await h.manualOrder({}, 'stranger');
  await set(USERS.stranger, 'seller', false);
  await h.fails('not_authorized', () => h.manualOrder({}, 'stranger'));
  assert.equal((await set(USERS.inactive, 'seller', true)).full_name, 'Inactive Test');
});

h.it('rejects sellers and invalid input', async () => {
  await h.fails('not_authorized', () => set(USERS.seller, 'owner', true, null, 'seller'));
  await h.fails('not_authorized', () => set(USERS.seller, 'owner', true, null, 'inactive'));
  await h.fails('invalid_role', () => set(USERS.seller, 'admin', true));
  await h.fails('invalid_role', () => set(USERS.seller, 'seller', null));
  await h.fails('invalid_name', () => set(USERS.seller, 'seller', true, 'a'));
  await h.fails('invalid_name', () => set(USERS.stranger, 'seller', true));
  await h.fails('user_not_found', () => set(crypto.randomUUID(), 'seller', true, 'Nadie'));
});

h.it('never leaves the store without an active owner', async () => {
  // The inactive owner does not count.
  await h.fails('last_owner', () => set(USERS.owner, 'seller', true));
  await h.fails('last_owner', () => set(USERS.owner, 'owner', false));
  await h.fails('last_owner', () =>
    h.db.query('delete from public.staff where user_id = $1', [USERS.owner]));
  await h.fails('last_owner', () => h.db.query('delete from auth.users where id = $1', [USERS.owner]));
  await h.fails('last_owner', () => h.db.query("update public.staff set role = 'seller'"));
  await set(USERS.owner, 'owner', true, 'Renamed Owner');
});

h.it('allows an owner to step down once another owner exists', async () => {
  await set(USERS.seller, 'owner', true);
  await set(USERS.owner, 'seller', true);
  await h.fails('not_authorized', () => set(USERS.owner, 'owner', true));
  await h.fails('last_owner', () => set(USERS.seller, 'seller', true, null, 'seller'));
});
