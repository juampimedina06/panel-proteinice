// Real Postgres in-process (PGlite) running the actual migration files.
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const MIGRATIONS = new URL('../supabase/migrations/', import.meta.url);

export const USERS = {
  owner: '00000000-0000-4000-8000-000000000001',
  seller: '00000000-0000-4000-8000-000000000002',
  inactive: '00000000-0000-4000-8000-000000000003',
  stranger: '00000000-0000-4000-8000-000000000004',
};

// Only what Supabase provides before the migrations run. The permissive default privileges
// mirror the hosted project, so a missing revoke shows up as a failing test.
const STUBS = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`;

export async function createDatabase({ publication = true } = {}) {
  const db = new PGlite();
  await db.exec(STUBS);
  if (publication) await db.exec('create publication supabase_realtime');
  const files = (await readdir(MIGRATIONS)).filter((f) => f.endsWith('.sql')).sort();
  for (const file of files) {
    await db.exec(await readFile(new URL(file, MIGRATIONS), 'utf8'));
  }
  return db;
}

/** One database per test file; every test runs in a transaction that is rolled back. */
export function setup() {
  let db;
  let keys = 0;
  let savepoints = 0;

  before(async () => {
    db = await createDatabase();
    await db.exec(`
      insert into auth.users (id) values ${Object.values(USERS).map((id) => `('${id}')`).join(',')};
      insert into public.staff (user_id, full_name, role, active) values
        ('${USERS.owner}', 'Owner Test', 'owner', true),
        ('${USERS.seller}', 'Seller Test', 'seller', true),
        ('${USERS.inactive}', 'Inactive Test', 'owner', false);
    `);
  });
  after(() => db.close());

  const h = {
    get db() {
      return db;
    },

    it(name, fn) {
      test(name, async () => {
        await db.exec('begin');
        try {
          await fn();
        } finally {
          await db.exec('rollback');
        }
      });
    },

    async rows(sql, params = []) {
      return (await db.query(sql, params)).rows;
    },
    async row(sql, params = []) {
      return (await h.rows(sql, params))[0];
    },
    async value(sql, params = []) {
      return Object.values(await h.row(sql, params))[0];
    },

    /** Runs fn under an API role with JWT claims, then returns to the superuser. */
    async as(who, fn) {
      const role = who === 'anon' || who === 'service_role' ? who : 'authenticated';
      const claims = role === 'authenticated' ? { sub: USERS[who], role } : { role };
      await db.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(claims)]);
      await db.exec(`set local role ${role}`);
      let failed = true;
      try {
        const result = await fn();
        failed = false;
        return result;
      } finally {
        // After an error the transaction is aborted; fails() restores it with the savepoint.
        if (!failed) await db.exec("reset role; select set_config('request.jwt.claims', '', true)");
      }
    },

    /** Asserts that fn raises the given error code (exact message) or matches a RegExp. */
    async fails(expected, fn) {
      const name = `sp${(savepoints += 1)}`;
      await db.exec(`savepoint ${name}`);
      let error;
      try {
        await fn();
      } catch (e) {
        error = e;
      }
      await db.exec(`rollback to savepoint ${name}; release savepoint ${name}`);
      assert.ok(error, `expected error ${expected}`);
      if (expected instanceof RegExp) assert.match(error.message, expected);
      else assert.equal(error.message, expected);
    },

    newKey: () => `test-key-${(keys += 1)}-${'x'.repeat(8)}`,

    async webOrder(overrides = {}) {
      const o = {
        key: h.newKey(), ip: 'ip-hash-0123456789', name: 'Ana Test', phone: '351 555 0001',
        mode: 'r', items: { 'h|choco|q': 1 }, address: 'Calle Falsa 123', note: null, ...overrides,
      };
      return h.as('service_role', () =>
        h.value('select public.create_web_order($1,$2,$3,$4,$5,$6,$7,$8)', [
          o.key, o.ip, o.name, o.phone, o.mode, o.items, o.address, o.note,
        ]));
    },

    async manualOrder(overrides = {}, who = 'seller') {
      const o = {
        key: h.newKey(), name: 'Ana Test', phone: '351 555 0001', mode: 'r',
        items: { 'h|choco|q': 1 }, address: 'Calle Falsa 123', note: null, internal: null, ...overrides,
      };
      return h.as(who, () =>
        h.value('select public.create_manual_order($1,$2,$3,$4,$5,$6,$7,$8)', [
          o.key, o.name, o.phone, o.mode, o.items, o.address, o.note, o.internal,
        ]));
    },

    /** Calls a public function as a staff member and returns its first row. */
    call(fn, args, who = 'seller') {
      const marks = args.map((_, i) => `$${i + 1}`).join(',');
      return h.as(who, () => h.row(`select * from public.${fn}(${marks})`, args));
    },

    order: (id) => h.row('select * from public.orders where id = $1', [id]),

    async track(flavor, size, pots) {
      await db.query(
        'update public.stock set tracked = true, pots = $3 where flavor_id = $1 and size_id = $2',
        [flavor, size, pots]);
    },
    pots: (flavor, size) =>
      h.value('select pots from public.stock where flavor_id = $1 and size_id = $2', [flavor, size]),
  };
  return h;
}
