import test from 'node:test';
import assert from 'node:assert/strict';
import { readCatalog } from '../scripts/catalog.mjs';
import { validateLayout, validateTheme, parseFile, validateMetadata } from '../site/validate.js';
import { sync, verifyAsset } from '../scripts/github.mjs';
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { prepare, checkOwner } from '../scripts/review.mjs';
const designs = readCatalog();
const layout = designs.find((d) => d.kind === 'layout').versions[0].assets[0].data;
const theme = designs.find((d) => d.kind === 'theme').versions[0].assets[0].data;
test('download files have unique names and packs contain both formats', () => {
  const names = new Set();
  for (const d of designs)
    for (const v of d.versions) {
      if (d.kind === 'pack')
        assert.deepEqual([...new Set(v.assets.map((a) => a.role))], ['layout', 'theme']);
      for (const a of v.assets) {
        assert(!names.has(a.name));
        names.add(a.name);
      }
    }
});
test('refresh totals use only gallery release downloads across files and revisions', async (t) => {
  const originalToken = process.env.GH_TOKEN;
  process.env.GH_TOKEN = 'test';
  t.after(() => {
    if (originalToken === undefined) delete process.env.GH_TOKEN;
    else process.env.GH_TOKEN = originalToken;
  });
  const asset = (name) => ({ name, bytes: 10, sha256: 'abc' });
  const rows = [
    { versions: [{ assets: [asset('phone'), asset('tv')] }, { assets: [asset('revision')] }] },
    { versions: [{ assets: [asset('theme')] }] },
  ];
  const files = ['phone', 'tv', 'revision', 'theme', 'unused'].map((name, i) => ({
    name,
    state: 'uploaded',
    size: 10,
    digest: 'sha256:abc',
    download_count: i + 1,
    browser_download_url: 'https://example.org/' + name,
  }));
  const root = 'https://api.github.com/repos/phillip9933/OtoHari-Community/releases';
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.method, 'GET');
    const path = url.split('?')[0];
    if (path === root) return Response.json([{ tag_name: 'gallery', id: 42 }]);
    assert.equal(path, root + '/42/assets');
    return Response.json(files);
  });
  for (const mode of [false, true]) {
    await sync(rows, mode);
    assert.deepEqual(
      rows.map((d) => d.downloads),
      [6, 4],
    );
    assert.deepEqual(
      rows[0].versions[0].assets.map((a) => a.downloads),
      [1, 2],
    );
    assert.equal(rows[1].versions[0].assets[0].url, 'https://example.org/theme');
  }
});
test('overlapping, duplicate and out of bounds controls are rejected', () => {
  const a = layout.sections[0];
  for (const b of [
    a,
    { ...a, id: 'player-text-92' },
    { ...a, grid: { x: 29, y: 29, w: 2, h: 1 }, id: 'player-text-93' },
  ]) {
    assert.throws(() => validateLayout({ ...layout, sections: [a, b] }));
  }
  assert.throws(() => parseFile('layout', Buffer.alloc(65537)));
});
test('theme data cannot introduce markup or CSS', () => {
  assert.throws(() => validateTheme({ ...theme, css: 'anything' }));
  assert.throws(() => validateTheme({ ...theme, colors: { ...theme.colors, bg: 'red;' } }));
  assert.throws(() => validateTheme({ ...theme, roles: { '--unrecognized': '#aaaaaa' } }));
});
test('a revision needs the original numeric account ID', () => {
  const current = { ownerId: 1024 };
  checkOwner(current, { user: { id: 1024, login: 'new-handle' } });
  assert.throws(() => checkOwner(current, { user: { id: 321 } }));
  assert.throws(() => checkOwner(current));
  assert.throws(() => checkOwner({}, { user: { id: 321 } }));
});
test('versions cannot skip numbers and release files cannot be silently replaced', () => {
  const { id, kind, ...meta } = designs[0];
  const { assets, ...first } = meta.versions[0];
  assert.throws(() => validateMetadata({ ...meta, versions: [{ ...first, version: 2 }] }));
  const asset = meta.versions[0].assets[0];
  assert.throws(() =>
    verifyAsset({ state: 'uploaded', size: asset.bytes, digest: 'sha256:other' }, asset),
  );
  verifyAsset({ state: 'uploaded', size: asset.bytes, digest: 'sha256:' + asset.sha256 }, asset);
});
test('a creator can rename a pack and replace only its theme in v2', () => {
  const cwd = process.cwd();
  const temp = mkdtempSync(join(tmpdir(), 'gallery-'));
  const fixture = (number) => ({
    user: { id: 42, type: 'User', login: 'creator' },
    body: [
      '### Existing design ID',
      number === '1' ? '_No response_' : 'glass',
      '### Design name',
      number === '1' ? 'Glass' : 'Sea glass',
      '### Description',
      'My pack',
      '### Layout orientation',
      number === '1' ? 'Landscape' : 'Portrait',
      '### Changes',
      'New palette',
      '### Permission',
      '- [x] I have permission to share this design.',
    ].join('\n\n'),
  });
  try {
    process.chdir(temp);
    mkdirSync('designs');
    const path = (id, role) => join(cwd, 'designs', id, 'v1', role + '.json');
    prepare(
      {
        issue: '1',
        id: 'glass',
        layout: path('classic', 'layout-phone-landscape'),
        theme: path('paper', 'theme'),
      },
      fixture,
    );
    prepare({ issue: '2', id: 'glass', theme: path('studio', 'theme') }, fixture);
    const [current] = readCatalog();
    assert.equal(current.name, 'Sea glass');
    assert.equal(current.ownerId, 42);
    assert.equal(current.versions[0].assets[0].target, 'phone-landscape');
    const [v1, v2] = current.versions;
    assert.equal(v1.assets[0].sha256, v2.assets[0].sha256);
    assert.notEqual(v1.assets[1].sha256, v2.assets[1].sha256);
    const update = (files) => () => {
      const issue = fixture('3');
      issue.body = issue.body.replace('### Changes\n\nNew palette', '### Files\n\n' + files);
      return issue;
    };
    const edit = { issue: '3', id: 'glass' };
    assert.throws(() => prepare(edit, update('[file](attachment)')), /reviewed file/);
    assert.throws(() => prepare(edit, update('{"format":"droppedneedle-player-layout"}')));
    const replacement = designs.find((d) => d.id === 'cassette').versions[0].assets[1].data;
    prepare(edit, update(JSON.stringify(replacement)));
    prepare({ ...edit, issue: '4' }, update('unchanged'));
    const [, , v3, v4] = readCatalog()[0].versions;
    assert.deepEqual(v3.assets[0].data, replacement);
    assert.equal(v3.assets[1].sha256, v2.assets[1].sha256);
    assert.deepEqual(
      v3.assets.map((a) => a.sha256),
      v4.assets.map((a) => a.sha256),
    );
    assert.equal(v4.notes, 'Updated listing.');
  } finally {
    process.chdir(cwd);
    rmSync(temp, { force: true, recursive: true });
  }
});
test('new submissions require a GitHub issue from a user with a numeric account ID', () => {
  const submission = { id: 'new-layout', author: 'unverified', consent: true };
  assert.throws(() => prepare(submission), /GitHub issue number/);
  for (const user of [
    { type: 'Bot', id: 11, login: 'bot' },
    { type: 'User', login: 'unknown' },
  ]) {
    assert.throws(
      () => prepare({ id: 'new-layout', issue: '44' }, () => ({ user })),
      /GitHub account/,
    );
  }
});
