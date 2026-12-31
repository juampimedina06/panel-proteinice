import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDatabase, setup, USERS } from './harness.js';

const h = setup();

const PUBLIC_TABLES = ['store_settings', 'flavors', 'sizes', 'combos', 'vote_candidates'];
const STAFF_TABLES = [
  'staff', 'stock', 'customers', 'orders', 'order_items', 'order_item_pots', 'order_events',
  'stock_movements', 'club_subscriptions', 'club_deliveries',
];
const OWNER_TABLES = ['cost_items', 'expenses'];
const ALL_TABLES = [...PUBLIC_TABLES, ...STAFF_TABLES, ...OWNER_TABLES, 'votes'];

const SERVICE_FUNCTIONS = ['cast_vote', 'create_web_order'];
const STAFF_FUNCTIONS = [
  'add_staff_by_email', 'adjust_stock', 'create_manual_order', 'delete_cost_item', 'delete_expense', 'is_owner',
  'is_staff', 'production_pending', 'sales_breakdown', 'sales_summary', 'save_cost_item', 'save_expense',
  'set_order_discount', 'set_order_payment', 'set_order_shipping', 'set_order_status', 'set_staff_member',
  'update_club_delivery', 'update_order_internal_note', 'vote_totals',
];

/** Data in every operational table, so that "sees nothing" is meaningful. */
async function populate() {
  await h.track('choco', 'q', 100);
  await h.manualOrder({ items: { 'c|club|4': 1, 'h|choco|q': 1 } });
  await h.as('service_role', () => h.rows("select public.cast_vote('voter-hash-0123456789', 'ddl')"));
}

const firstColumn = (table) =>
  h.value(`select column_name from information_schema.columns
           where table_schema = 'public' and table_name = $1 and is_identity = 'NO' order by ordinal_position limit 1`, [table]);

async function assertNoDirectWrites(who, tables) {
  for (const table of tables) {
    const column = await firstColumn(table);
    for (const sql of [
      `insert into public.${table} default values`,
      `update public.${table} set ${column} = ${column}`,
      `delete from public.${table}`,
      `truncate public.${table} cascade`,
    ]) {
      await h.fails(/permission denied/, () => h.as(who, () => h.db.query(sql)));
    }
  }
}

h.it('covers every table and has RLS on all of them', async () => {
  const tables = await h.rows(`select c.relname, c.relrowsecurity from pg_class c
    join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r'`);
  assert.deepEqual(tables.map((t) => t.relname).sort(), [...ALL_TABLES].sort());
  assert.deepEqual(tables.filter((t) => !t.relrowsecurity), []);
});

h.it('anon reads only the catalog and settings, and writes nothing', async () => {
  await populate();
  for (const table of PUBLIC_TABLES) {
    const rows = await h.as('anon', () => h.rows(`select * from public.${table}`));
    assert.ok(rows.length > 0, table);
  }
  for (const table of [...STAFF_TABLES, ...OWNER_TABLES, 'votes']) {
    await h.fails(/permission denied/, () => h.as('anon', () => h.rows(`select * from public.${table}`)));
  }
  await assertNoDirectWrites('anon', ALL_TABLES);
});

h.it('service_role reads the public catalog but has no direct table access otherwise', async () => {
  await h.as('service_role', () => h.rows('select * from public.combos'));
  await assertNoDirectWrites('service_role', ALL_TABLES);
});

h.it('active staff read operational tables; strangers and inactive staff see nothing', async () => {
  await populate();
  for (const table of STAFF_TABLES) {
    for (const who of ['seller', 'owner']) {
      const rows = await h.as(who, () => h.rows(`select * from public.${table}`));
      assert.ok(rows.length > 0, `${who} ${table}`);
    }
    for (const who of ['inactive', 'stranger']) {
      const rows = await h.as(who, () => h.rows(`select * from public.${table}`));
      assert.equal(rows.length, 0, `${who} ${table}`);
    }
  }
  for (const who of ['seller', 'owner']) {
    await h.fails(/permission denied/, () => h.as(who, () => h.rows('select * from public.votes')));
  }
});

h.it('no staff member writes orders, items, events, ledger or other function-only tables', async () => {
  await populate();
  const tables = [...STAFF_TABLES.filter((t) => t !== 'customers'), ...OWNER_TABLES, 'votes'];
  for (const who of ['seller', 'owner']) await assertNoDirectWrites(who, tables);
});

h.it('only active owners change catalog and settings', async () => {
  const changes = [
    "update public.sizes set price_pickup = 1 where id = 'q' returning 1",
    "update public.flavors set available = false where id = 'choco' returning 1",
    "update public.combos set price = 1 where id = 'sem' returning 1",
    'update public.store_settings set orders_open = false returning 1',
    "update public.vote_candidates set active = false where id = 'ddl' returning 1",
  ];
  for (const sql of changes) {
    for (const who of ['seller', 'inactive', 'stranger']) {
      assert.equal((await h.as(who, () => h.rows(sql))).length, 0, `${who}: ${sql}`);
    }
    assert.equal((await h.as('owner', () => h.rows(sql))).length, 1, sql);
  }
  await h.fails(/permission denied/, () =>
    h.as('owner', () => h.db.query("update public.flavors set id = 'x' where id = 'choco'")));
  await h.fails(/permission denied/, () =>
    h.as('owner', () => h.db.query('delete from public.combos')));
});

h.it('staff edit customer details but not the phone identity', async () => {
  await populate();
  const sql = "update public.customers set notes = 'vip' returning 1";
  assert.equal((await h.as('seller', () => h.rows(sql))).length, 1);
  assert.equal((await h.as('inactive', () => h.rows(sql))).length, 0);
  await h.fails(/permission denied/, () =>
    h.as('owner', () => h.db.query("update public.customers set phone = '1'")));
});

h.it('function execute privileges are exactly the documented ones', async () => {
  const functions = await h.rows(`
    select p.proname as name, p.prosecdef as definer, p.proconfig as config,
      has_function_privilege('anon', p.oid, 'execute') as anon,
      has_function_privilege('authenticated', p.oid, 'execute') as authenticated,
      has_function_privilege('service_role', p.oid, 'execute') as service_role
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'`);
  const names = (role) => functions.filter((f) => f[role]).map((f) => f.name).sort();
  assert.deepEqual(names('anon'), []);
  assert.deepEqual(names('authenticated'), STAFF_FUNCTIONS);
  assert.deepEqual(names('service_role'), SERVICE_FUNCTIONS);
  for (const f of functions) assert.ok(f.config?.includes('search_path=""'), `search_path: ${f.name}`);
});

h.it('staff functions reject inactive staff and strangers', async () => {
  const { id } = await h.manualOrder();
  const delivery = await h.value('select gen_random_uuid()');
  const calls = [
    ['set_order_status', [id, 'preparing']],
    ['set_order_payment', [id, 'paid', 'cash']],
    ['set_order_shipping', [id, 0]],
    ['set_order_discount', [id, 0]],
    ['update_order_internal_note', [id, 'x']],
    ['adjust_stock', ['choco', 'q', 1]],
    ['update_club_delivery', [delivery, 'delivered']],
    ['set_staff_member', [USERS.stranger, 'owner', true, 'Intruder']],
    ['production_pending', []],
    ['sales_summary', ['2026-01-01', '2026-01-02']],
    ['sales_breakdown', ['2026-01-01', '2026-01-02']],
    ['add_staff_by_email', ['a@example.com', 'Intruder']],
    ['vote_totals', []],
    ['save_cost_item', [null, 'Leche', null, 1, 1, 'g', 1, 1]],
    ['delete_cost_item', [delivery]],
    ['save_expense', [null, '2026-01-01', 'Intruder', 1]],
    ['delete_expense', [delivery]],
  ];
  for (const who of ['inactive', 'stranger']) {
    for (const [fn, args] of calls) await h.fails('not_authorized', () => h.call(fn, args, who));
    await h.fails('not_authorized', () => h.manualOrder({}, who));
  }
});

h.it('indexes every foreign key', async () => {
  const missing = await h.rows(`
    select c.conrelid::regclass::text as tbl, c.conname from pg_constraint c
    where c.contype = 'f' and c.connamespace = 'public'::regnamespace
      and not exists (
        select 1 from pg_index i where i.indrelid = c.conrelid
          and (i.indkey::int2[])[0:cardinality(c.conkey) - 1] @> c.conkey)`);
  assert.deepEqual(missing, []);
});

h.it('publishes orders to Realtime', async () => {
  const tables = await h.rows("select tablename from pg_publication_tables where pubname = 'supabase_realtime'");
  assert.deepEqual(tables, [{ tablename: 'orders' }]);
});

test('migrations also apply where the Realtime publication does not exist', async () => {
  const db = await createDatabase({ publication: false });
  assert.equal((await db.query('select * from pg_publication')).rows.length, 0);
  await db.close();
});
