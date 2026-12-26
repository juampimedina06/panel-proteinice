import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const read = (path) => readFile(new URL(`../${path}`, import.meta.url));

test('the manifest icons exist with the sizes it declares', async () => {
  const manifest = JSON.parse(await read('public/manifest.webmanifest'));
  assert.equal(manifest.display, 'standalone');
  for (const icon of manifest.icons) {
    const png = await read(`public${icon.src}`);
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, icon.sizes, icon.src);
  }
  assert.match(String(await read('index.html')), /rel="manifest"[\s\S]*<\/head>/);
});

test('the static host serves deep links with the security headers, and nothing is indexed', async () => {
  const config = JSON.parse(await read('vercel.json'));
  const [rewrite] = config.rewrites;
  const matches = (path) => new RegExp(`^${rewrite.source}$`).test(path);
  assert.ok(matches('/pedidos/123') && matches('/resumen'));
  assert.ok(!matches('/assets/missing.js'), 'a removed chunk must fail, not return the page');
  const headers = Object.fromEntries(config.headers[0].headers.map(({ key, value }) => [key, value]));
  for (const directive of ["default-src 'self'", "frame-ancestors 'none'", 'https://*.supabase.co', 'wss://*.supabase.co']) {
    assert.ok(headers['Content-Security-Policy'].includes(directive), directive);
  }
  assert.ok(!/unsafe-/.test(headers['Content-Security-Policy']));
  assert.equal(headers['X-Content-Type-Options'], 'nosniff');
  assert.equal(headers['Referrer-Policy'], 'no-referrer');
  assert.match(String(await read('index.html')), /name="robots" content="noindex/);
});
