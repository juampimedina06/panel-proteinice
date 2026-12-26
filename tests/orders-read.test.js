import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClient } from '@supabase/supabase-js';
import { Window } from 'happy-dom';
import { createServer } from 'vite';
import { detectArrivals, pendingAlerts, REPEAT_MS, shouldRepeat } from '../src/core/notifications/alerts.ts';
import { ORDER_COLUMNS, ORDER_DETAIL_SELECT, ITEM_COLUMNS, EVENT_COLUMNS } from '../src/core/orders/columns.ts';
import { dayBounds, elapsed } from '../src/core/orders/dates.ts';
import { PAGE_SIZE, parseFilters, searchExpression } from '../src/core/orders/filters.ts';
import { fetchActiveOrders, fetchHistory } from '../src/core/orders/orders.actions.ts';
import { TRANSITIONS } from '../src/core/orders/status.ts';
import { ORDER_STATUSES } from '../src/core/orders/order.ts';
import { setup } from './harness.js';

const h = setup();

const order = (number) => ({
  id: `00000000-0000-4000-9000-${String(number).padStart(12, '0')}`,
  number, source: 'web', status: 'new', delivery_mode: 'r', customer_name: 'Ana', customer_phone: '3515550001',
  customer_address: null, customer_note: null, internal_note: null, subtotal: 1, shipping_cost: 0,
  discount: 0, total: 1, payment_status: 'pending', payment_method: null,
  created_at: '2026-01-01T12:00:00Z', order_items: [],
});

/** A real supabase-js client whose HTTP layer records requests and serves canned pages. */
function fakeClient(respond) {
  const requests = [];
  const client = createClient('http://localhost:1', 'test-key', {
    global: {
      fetch: async (input, init) => {
        const url = new URL(String(input));
        requests.push({ url, headers: new Headers(init?.headers) });
        const { rows, total, status = 200 } = respond(url, requests.length);
        return new Response(JSON.stringify(rows), {
          status,
          headers: { 'content-type': 'application/json', 'content-range': `0-${rows.length}/${total}` },
        });
      },
    },
  });
  return { client, requests };
}

test('loads every active order even when the API caps each response', async () => {
  const all = [1, 2, 3, 4, 5].map(order);
  const { client, requests } = fakeClient((url) => {
    const after = Number(url.searchParams.get('number').slice('gt.'.length));
    const rest = all.filter((item) => item.number > after);
    return { rows: rest.slice(0, 2), total: rest.length };
  });
  const list = await fetchActiveOrders(client);
  assert.deepEqual(list.orders.map((item) => item.number), [1, 2, 3, 4, 5]);
  assert.deepEqual(list.broken, []);
  assert.equal(requests.length, 3);
  assert.equal(requests[0].url.searchParams.get('status'), 'in.(new,preparing,ready)');
});

test('sends history filters and pagination to the server', async () => {
  const { client, requests } = fakeClient(() => ({ rows: [order(9)], total: 40 }));
  const filters = parseFilters(new URLSearchParams(
    'estado=ready&entrega=d&pago=paid&desde=2026-03-01&hasta=2026-03-02&q=ana&pagina=2'));
  assert.equal((await fetchHistory(client, filters)).total, 40);
  const params = requests[0].url.searchParams;
  assert.equal(params.get('status'), 'eq.ready');
  assert.equal(params.get('delivery_mode'), 'eq.d');
  assert.equal(params.get('payment_status'), 'eq.paid');
  assert.deepEqual(params.getAll('created_at'), ['gte.2026-03-01T03:00:00.000Z', 'lt.2026-03-03T03:00:00.000Z']);
  assert.equal(params.get('customer_name'), 'ilike.%ana%');
  assert.equal(params.get('offset'), String(PAGE_SIZE));
  assert.equal(params.get('limit'), String(PAGE_SIZE));
});

test('one malformed order stays visible as a problem without hiding the others', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  const bad = { ...order(2), total: 'x', customer_name: 'Secreta' };
  const { client } = fakeClient((url) => {
    const after = Number(url.searchParams.get('number').slice('gt.'.length));
    const rest = [order(1), bad, order(3)].filter((item) => item.number > after);
    return { rows: rest.slice(0, 2), total: rest.length };
  });
  const list = await fetchActiveOrders(client);
  assert.deepEqual(list.orders.map((item) => item.number), [1, 3]);
  assert.deepEqual(list.broken, [{ id: bad.id, number: 2, source: 'web', status: 'new', customer_name: 'Secreta' }]);
  assert.deepEqual(pendingAlerts([...list.orders, ...list.broken], new Set()).length, 3);
  assert.equal(log.mock.callCount(), 1);
  assert.doesNotMatch(JSON.stringify(log.mock.calls[0].arguments), /Secreta|351555/);
});

test('a page past the last one still reports the real total', async () => {
  const { client, requests } = fakeClient((_url, count) =>
    count === 1 ? { rows: { code: 'PGRST103', message: 'Requested range not satisfiable' }, status: 416 } : { rows: [], total: 30 });
  const result = await fetchHistory(client, parseFilters(new URLSearchParams('estado=ready&pagina=9')));
  assert.deepEqual(result, { orders: [], broken: [], total: 30 });
  assert.equal(requests[1].url.searchParams.get('status'), 'eq.ready');
});

test('parses URL filters and ignores invalid values', () => {
  const filters = parseFilters(new URLSearchParams('estado=nope&entrega=x&desde=2026-02-30&hasta=ayer&pagina=-4'));
  assert.deepEqual(filters, { status: null, mode: null, payment: null, from: null, to: null, search: '', page: 1 });
  const swapped = parseFilters(new URLSearchParams('desde=2026-03-05&hasta=2026-03-01'));
  assert.deepEqual([swapped.from, swapped.to], ['2026-03-01', '2026-03-05']);
});

test('builds Cordoba day bounds across month ends', () => {
  assert.deepEqual(dayBounds('2026-12-31', '2026-12-31'), { gte: '2026-12-31T03:00:00.000Z', lt: '2027-01-01T03:00:00.000Z' });
  assert.deepEqual(dayBounds(null, null), { gte: null, lt: null });
});

test('searches by number, phone or name without letting input break the filter', () => {
  assert.deepEqual(searchExpression('#42'), { or: 'number.eq.42,customer_phone.ilike."*42*"' });
  assert.deepEqual(searchExpression('+54 9 351 555-0001'), { or: 'customer_phone.ilike."*3515550001*"' });
  assert.deepEqual(searchExpression('an"a*%'), { name: '%ana%' });
  assert.equal(searchExpression(''), null);
  assert.equal(searchExpression('()'), null);
});

test('describes elapsed time', () => {
  const at = '2026-01-01T12:00:00Z';
  const after = (minutes) => elapsed(at, Date.parse(at) + minutes * 60_000);
  assert.equal(after(0), 'recién');
  assert.equal(after(-5), 'recién');
  assert.equal(after(12), 'hace 12 min');
  assert.equal(after(60), 'hace 1 h');
  assert.equal(after(125), 'hace 2 h 5 min');
  assert.equal(after(60 * 24), 'hace 1 día');
  assert.equal(after(60 * 72), 'hace 3 días');
});

test('mirrors every status transition the database allows', async () => {
  for (const from of ORDER_STATUSES) {
    const { next, back, canCancel } = TRANSITIONS[from];
    const allowed = [next, back, canCancel ? 'cancelled' : null].filter(Boolean).sort();
    const accepted = [];
    for (const to of ORDER_STATUSES.filter((status) => status !== from)) {
      await h.db.exec('begin');
      try {
        const { id } = await h.manualOrder();
        await h.db.query('update public.orders set status = $1 where id = $2', [from, id]);
        await h.call('set_order_status', [id, to]);
        accepted.push(to);
      } catch (error) {
        assert.equal(error.message, 'invalid_transition');
      } finally {
        await h.db.exec('rollback');
      }
    }
    assert.deepEqual(accepted.sort(), allowed, from);
  }
});

test('rings only for new web orders, silently on first load, until acknowledged', () => {
  const web = { id: 'w', source: 'web', status: 'new' };
  const manual = { id: 'm', source: 'manual', status: 'new' };
  const first = detectArrivals(null, [web, manual]);
  assert.deepEqual(first.arrivals, []);
  const later = detectArrivals(first.seen, [web, manual, { ...web, id: 'w2' }, { ...manual, id: 'm2' }]);
  assert.deepEqual(later.arrivals, ['w2']);
  // Leaving and coming back (step back) is not a new arrival.
  assert.deepEqual(detectArrivals(detectArrivals(later.seen, []).seen, [web]).arrivals, []);
  assert.deepEqual(pendingAlerts([web, manual, { ...web, id: 'p', status: 'preparing' }], new Set()), ['w']);
  assert.deepEqual(pendingAlerts([web], new Set(['w'])), []);
  assert.equal(shouldRepeat(1, true, 0, REPEAT_MS), true);
  assert.equal(shouldRepeat(1, true, 0, REPEAT_MS - 1), false);
  assert.equal(shouldRepeat(1, false, 0, REPEAT_MS), false);
  assert.equal(shouldRepeat(0, true, 0, REPEAT_MS), false);
});

h.it('reads only order columns that exist and staff may see', async () => {
  await h.as('seller', async () => {
    await h.rows(`select ${ORDER_COLUMNS} from public.orders`);
    await h.rows(`select ${ITEM_COLUMNS} from public.order_items`);
    await h.rows(`select ${EVENT_COLUMNS} from public.order_events`);
  });
  assert.ok(ORDER_DETAIL_SELECT.includes('order_items(') && ORDER_DETAIL_SELECT.includes('order_events('));
});

// Keep this last: the simulated browser stays global, and other tests must run as plain Node.
test('panel rendering', async (t) => {
  const browser = new Window({ url: 'http://localhost/' });
  Object.assign(globalThis, {
    window: browser, document: browser.document, sessionStorage: browser.sessionStorage, HTMLElement: browser.HTMLElement,
    FileList: browser.FileList, IS_REACT_ACT_ENVIRONMENT: true,
  });
  const vite = await createServer({
    // No env files: these tests must never be able to reach a real project.
    configFile: false, envDir: false, appType: 'custom', logLevel: 'error',
    server: { middlewareMode: true, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
  });
  t.after(async () => {
    await vite.close();
    await browser.happyDOM.close();
  });

  await t.test('the printed ticket leaves out the staff-only note', async () => {
    const { act, createElement } = await import('react');
    const { createRoot } = await import('react-dom/client');
    const { Ticket } = await vite.ssrLoadModule('/src/presentation/orderDetail/Ticket.tsx');
    const root = createRoot(document.createElement('div'));
    const printed = { ...order(3), customer_note: 'Sin timbre', internal_note: 'Debe dos pedidos' };
    await act(async () => root.render(createElement(Ticket, { order: printed })));
    const text = document.querySelector('.print-ticket').textContent;
    assert.match(text, /Sin timbre/);
    assert.doesNotMatch(text, /Debe dos pedidos/);
    await act(async () => root.unmount());
  });

  await t.test('the manual order form keeps what was typed after leaving it', async () => {
    const { act, createElement } = await import('react');
    const { createRoot } = await import('react-dom/client');
    const { createMemoryRouter, RouterProvider } = await import('react-router');
    const { QueryClient, QueryClientProvider } = await vite.ssrLoadModule('@tanstack/react-query');
    const { ManualOrderPage } = await vite.ssrLoadModule('/src/presentation/manualOrder/ManualOrderPage.tsx');
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
    client.setQueryData(['catalog'], { flavors: [], sizes: [], combos: [] });
    const open = async () => {
      const router = createMemoryRouter([{ path: '/', element: createElement(ManualOrderPage) }]);
      const container = document.createElement('div');
      document.body.append(container);
      const root = createRoot(container);
      await act(async () => root.render(createElement(QueryClientProvider, { client }, createElement(RouterProvider, { router }))));
      return { container, close: () => act(async () => root.unmount()) };
    };
    const first = await open();
    const name = first.container.querySelector('input[name="name"]');
    await act(async () => {
      Object.getOwnPropertyDescriptor(browser.HTMLInputElement.prototype, 'value').set.call(name, 'Ana Test');
      name.dispatchEvent(new browser.Event('input', { bubbles: true }));
    });
    await first.close();
    const second = await open();
    assert.equal(second.container.querySelector('input[name="name"]').value, 'Ana Test');
    assert.match(second.container.textContent, /Descartar pedido/);
    await second.close();
    client.clear();
  });

  await t.test('every app route renders inside the toast layout', async () => {
    const { router, RootLayout } = await vite.ssrLoadModule('/src/presentation/app/router.tsx');
    assert.equal(router.routes.length, 1);
    assert.equal(router.routes[0].element.type, RootLayout);
  });

  await t.test('a toast with a link renders without crashing the panel', async () => {
    const { act, createElement } = await import('react');
    const { createRoot } = await import('react-dom/client');
    const { createMemoryRouter, RouterProvider } = await import('react-router');
    const { RootLayout } = await vite.ssrLoadModule('/src/presentation/app/router.tsx');
    const { useToast } = await vite.ssrLoadModule('/src/presentation/shared/Toasts.tsx');
    let push;
    const Page = () => {
      push = useToast();
      return 'Tablero';
    };
    const router = createMemoryRouter([{ element: createElement(RootLayout), children: [{ path: '/', element: createElement(Page) }] }]);
    const container = document.createElement('div');
    const root = createRoot(container);
    await act(async () => root.render(createElement(RouterProvider, { router })));
    await act(async () => push({ message: 'Pedido nuevo #1', link: { to: '/pedidos/1', label: 'Ver' } }));
    assert.match(container.textContent, /Tablero.*Pedido nuevo #1/);
    assert.equal(container.querySelector('a').getAttribute('href'), '/pedidos/1');
    await act(async () => root.unmount());
  });
});
