import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { STAFF_COLUMNS } from '../src/core/auth/auth.actions.ts';
import { resolveStaffGate } from '../src/core/auth/staff.ts';
import { toAppError } from '../src/core/errors/appError.ts';
import { ERROR_MESSAGES } from '../src/core/errors/errorMessages.ts';
import { pesos } from '../src/core/money.ts';
import { setup } from './harness.js';

const h = setup();
const active = { user_id: 'u1', full_name: 'Ana', role: 'seller', active: true };

test('the staff gate only opens for an active row of the signed-in user', () => {
  const gate = (userId, staff, failed = false) => resolveStaffGate({ userId, staff, failed });
  assert.equal(gate(undefined, undefined), 'loading');
  assert.equal(gate(null, active), 'signed_out');
  assert.equal(gate('u1', undefined), 'loading');
  assert.equal(gate('u1', undefined, true), 'error');
  assert.equal(gate('u1', null), 'denied');
  assert.equal(gate('u1', { ...active, active: false }), 'denied');
  assert.equal(gate('u2', active), 'denied');
  assert.equal(gate('u1', active), 'allowed');
});

test('every error code raised by the migrations has a Spanish message', async () => {
  const dir = new URL('../supabase/migrations/', import.meta.url);
  const sql = (await Promise.all((await readdir(dir)).map((file) => readFile(new URL(file, dir), 'utf8')))).join('\n');
  const codes = new Set([...sql.matchAll(/raise exception '([a-z_]+)'/g)].map((match) => match[1]));
  assert.ok(codes.size > 25);
  assert.deepEqual([...codes].filter((code) => !(code in ERROR_MESSAGES)), []);
});

test('maps server, permission, network and unknown failures', () => {
  const stock = toAppError({ message: 'insufficient_stock', details: 'choco|q' });
  assert.deepEqual([stock.code, stock.detail, stock.message], ['insufficient_stock', 'choco|q', ERROR_MESSAGES.insufficient_stock]);
  assert.equal(toAppError({ message: 'permission denied for table x', code: '42501' }).code, 'not_authorized');
  assert.equal(toAppError(new TypeError('Failed to fetch')).code, 'network');
  assert.equal(toAppError({ message: 'toString' }).code, 'unknown');
  assert.equal(toAppError(null).code, 'unknown');
});

test('formats pesos like the storefront', () => {
  assert.equal(pesos(33840), '$33.840');
  assert.equal(pesos(1000000), '$1.000.000');
  assert.equal(pesos(0), '$0');
});

h.it('reads staff columns that exist, and inactive staff see no row', async () => {
  const read = (who) => h.as(who, () => h.rows(`select ${STAFF_COLUMNS} from public.staff`));
  assert.ok((await read('seller')).length > 0);
  assert.deepEqual(await read('inactive'), []);
  assert.deepEqual(await read('stranger'), []);
});
