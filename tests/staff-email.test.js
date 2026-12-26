import assert from 'node:assert/strict';
import { setup, USERS } from './harness.js';

const h = setup();
const add = (email, name = 'Nueva Persona', role = 'seller', who = 'owner') =>
  h.call('add_staff_by_email', [email, name, role], who);
const register = () =>
  h.db.query('update auth.users set email = $1 where id = $2', ['Nueva.Persona@Example.com', USERS.stranger]);

h.it('lets an owner add an existing account, ignoring case and spaces', async () => {
  await register();
  const staff = await add('  nueva.persona@EXAMPLE.com ', '  Nueva Persona  ');
  assert.deepEqual([staff.user_id, staff.full_name, staff.role, staff.active],
    [USERS.stranger, 'Nueva Persona', 'seller', true]);
  await h.manualOrder({}, 'stranger');
  await h.fails('already_staff', () => add('nueva.persona@example.com'));
});

h.it('does not reveal to anyone else whether an email is registered', async () => {
  await register();
  for (const email of ['nueva.persona@example.com', 'nadie@example.com']) {
    for (const who of ['seller', 'inactive', 'stranger']) {
      await h.fails('not_authorized', () => add(email, 'Nueva Persona', 'seller', who));
    }
    for (const who of ['anon', 'service_role']) {
      await h.fails(/permission denied/, () => add(email, 'Nueva Persona', 'seller', who));
    }
  }
});

h.it('rejects unknown emails and invalid input without changing staff', async () => {
  await register();
  await h.fails('user_not_found', () => add('nadie@example.com'));
  await h.fails('user_not_found', () => add('   '));
  await h.fails('user_not_found', () => add(null));
  await h.fails('invalid_name', () => add('nueva.persona@example.com', 'a'));
  await h.fails('invalid_role', () => add('nueva.persona@example.com', 'Nueva Persona', 'admin'));
  assert.equal(await h.value('select count(*)::int from public.staff'), 3);
});
