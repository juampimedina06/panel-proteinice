import assert from 'node:assert/strict';
import { test } from 'node:test';
import { draftValue } from '../src/core/draft.ts';

test('untouched inputs follow refetched values', () => {
  assert.equal(draftValue(null, '200'), '200');
  assert.equal(draftValue({ text: '9', base: '100', sent: false }, '200'), '9');
  assert.equal(draftValue({ text: '$ 300', base: '100', sent: true }, '100'), '$ 300');
  assert.equal(draftValue({ text: '$ 300', base: '100', sent: true }, '300'), '300');
});
