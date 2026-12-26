import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toAppError } from '../src/core/errors/appError.ts';
import { dayCount, parsePeriod, periodRange, previousRange } from '../src/core/reports/period.ts';
import { axisMax, barPercent, changePercent, fillDays, totals } from '../src/core/reports/sales.ts';

const row = (day, orders, total, paid = 0) => ({ day, orders, total, paid_total: paid, pending_total: total - paid });

test('builds each period from the Cordoba day', () => {
  const range = (period, from = null, to = null) => periodRange(period, '2026-03-05', from, to);
  assert.deepEqual(range('hoy'), { from: '2026-03-05', to: '2026-03-05' });
  assert.deepEqual(range('7'), { from: '2026-02-27', to: '2026-03-05' });
  assert.deepEqual(range('30'), { from: '2026-02-04', to: '2026-03-05' });
  assert.deepEqual(range('mes'), { from: '2026-03-01', to: '2026-03-05' });
  assert.deepEqual(range('rango', '2025-03-06', '2026-03-05'), { from: '2025-03-06', to: '2026-03-05' });
  for (const [from, to] of [[null, null], ['2026-03-05', ''], ['2026-03-06', '2026-03-05'], ['2026-02-30', '2026-03-05'], ['2020-01-01', '2026-01-01']]) {
    assert.equal(range('rango', from, to), null, `${from}..${to}`);
  }
  assert.equal(parsePeriod(null), '7');
  assert.equal(parsePeriod('toString'), '7');
  assert.equal(parsePeriod('mes'), 'mes');
});

test('compares with the same number of days immediately before', () => {
  assert.deepEqual(previousRange({ from: '2026-03-01', to: '2026-03-05' }), { from: '2026-02-24', to: '2026-02-28' });
  assert.deepEqual(previousRange({ from: '2026-01-01', to: '2026-01-01' }), { from: '2025-12-31', to: '2025-12-31' });
  assert.equal(dayCount({ from: '2026-02-27', to: '2026-03-01' }), 3);
  assert.equal(changePercent(150, 100), 50);
  assert.equal(changePercent(0, 100), -100);
  assert.equal(changePercent(100, 0), null);
});

test('averages only when there are orders', () => {
  assert.deepEqual(totals([]), { orders: 0, total: 0, paid: 0, pending: 0, average: null });
  assert.deepEqual(totals([row('2026-03-01', 2, 1001, 500), row('2026-03-02', 1, 500)]),
    { orders: 3, total: 1501, paid: 500, pending: 1001, average: 500 });
});

test('fills days without sales with zeros, in order', () => {
  const days = fillDays([row('2026-03-01', 1, 900)], { from: '2026-02-28', to: '2026-03-02' });
  assert.deepEqual(days.map((d) => [d.day, d.total]), [['2026-02-28', 0], ['2026-03-01', 900], ['2026-03-02', 0]]);
});

test('scales bars under a round axis top', () => {
  assert.deepEqual([0, 1, 7, 18720, 20000, 20001].map(axisMax), [1, 1, 10, 20000, 20000, 50000]);
  assert.equal(barPercent(0, 100), 0);
  assert.equal(barPercent(50, 100), 50);
  assert.equal(barPercent(1, 100000), 1);
});

test('tells a database function that is not there yet from other failures', () => {
  const missing = toAppError({ code: 'PGRST202', message: 'Could not find the function public.sales_breakdown' });
  assert.equal(missing.code, 'missing_function');
  assert.match(missing.message, /todavía no está activada/);
});
