import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backup, capacity } from '../scripts/nice.mjs';
test('Nice registration respects both creation windows', () => {
  const now = Date.now();
  const files = (n, h) => Array(n).fill({ created_at: new Date(now - h * 3600000).toISOString() });
  assert.equal(capacity([], now), 10);
  assert.equal(capacity(files(10, 0), now), 0);
  assert.equal(capacity(files(49, 3), now), 1);
  assert.equal(capacity(files(50, 25), now), 10);
});
test('only public button IDs are visible in encrypted backups', () => {
  const data = {
    public_id: 'n_public',
    private_id: 'ns_owner',
    multi_nice: true,
    restriction: 'domain',
  };
  const { name, encrypted } = backup('test', data);
  assert.equal(name, 'test.n_public.enc');
  assert.equal(encrypted.length, 384);
  assert(!encrypted.includes(data.private_id));
  assert.throws(() => backup('test', { ...data, multi_nice: false }));
});
