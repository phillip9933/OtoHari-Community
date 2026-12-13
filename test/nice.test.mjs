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

import { likeButton, sendLikes } from '../site/likes.js';
import { syncNice } from '../scripts/nice.mjs';
test('only registered designs get a repeatable inline heart', () => {
  assert.equal(likeButton({ issue: 22 }), '');
  assert.equal(likeButton({ niceId: 'ns_owner' }), '');
  const html = likeButton({ niceId: 'n_abc', name: '<title>', likes: 3 }, true);
  assert.match(html, /data-like="n_abc"/);
  assert.match(html, /Like &lt;title&gt;/);
  assert.doesNotMatch(html, /href=/);
});
test('repeat likes only submit valid tap batches with a clean page address', async (t) => {
  const real = globalThis.location;
  globalThis.location = new URL('https://preview.local/builder.html?draft=private#other');
  t.after(() => {
    if (real) globalThis.location = real;
    else delete globalThis.location;
  });
  const api = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.nice.sbs/api/v1/nice/n_test/multi');
    assert.equal(options.credentials, 'omit');
    assert.deepEqual(JSON.parse(options.body), {
      count: 20,
      referrer: 'https://preview.local/builder.html',
    });
    return Response.json({ count: 32, success: true, added: 20 });
  });
  for (const n of [0, 21, -1, 1.5]) await assert.rejects(sendLikes('n_test', n));
  await assert.rejects(sendLikes('ns_owner', 1));
  assert.equal(api.mock.callCount(), 0);
  assert.equal(await sendLikes('n_test', 20), 32);
  api.mock.mockImplementation(async () => new Response(null, { status: 429 }));
  await assert.rejects(sendLikes('n_test', 1), /Slow down/);
  assert.equal(api.mock.callCount(), 2);
});
test('scheduled builds reuse counters and add legacy likes once, falling back to cached totals on outage', async (t) => {
  const previous = [
    { id: 'first', likes: 2, niceId: 'n_first' },
    { id: 'second', likes: 9, niceId: 'n_second' },
  ];
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (url.endsWith('catalog.json')) return Response.json({ designs: previous });
    if (url.endsWith('/n_first/count'))
      return Response.json({ button_id: 'n_first', count: 7, multi_nice: true });
    throw Error('Unavailable');
  });
  const rows = [
    { id: 'first', likes: 2 },
    { id: 'second', likes: 0 },
  ];
  await syncNice(
    rows,
    [],
    () => assert.fail(),
    () => assert.fail(),
  );
  assert.deepEqual(
    rows.map((d) => [d.niceId, d.likes]),
    [
      ['n_first', 9],
      ['n_second', 9],
    ],
  );
});
