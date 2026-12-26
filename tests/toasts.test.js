import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Window } from 'happy-dom';
import { createServer } from 'vite';

const window = new Window({ url: 'http://localhost/' });
let vite;

before(async () => {
  Object.assign(globalThis, { window, document: window.document, IS_REACT_ACT_ENVIRONMENT: true });
  vite = await createServer({
    configFile: false, appType: 'custom', logLevel: 'error',
    server: { middlewareMode: true, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
  });
});
after(async () => {
  await vite.close();
  await window.happyDOM.close();
});

test('every app route renders inside the toast layout', async () => {
  const { router } = await vite.ssrLoadModule('/src/presentation/app/router.tsx');
  const { RootLayout } = await vite.ssrLoadModule('/src/presentation/app/RootLayout.tsx');
  assert.equal(router.routes.length, 1);
  assert.equal(router.routes[0].element.type, RootLayout);
});

test('a toast with a link renders without crashing the panel', async () => {
  const { act, createElement } = await import('react');
  const { createRoot } = await import('react-dom/client');
  const { createMemoryRouter, RouterProvider } = await import('react-router');
  const { RootLayout } = await vite.ssrLoadModule('/src/presentation/app/RootLayout.tsx');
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
