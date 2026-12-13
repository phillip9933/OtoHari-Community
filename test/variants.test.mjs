import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readCatalog } from '../scripts/catalog.mjs';
import { prepare } from '../scripts/review.mjs';
import { bundle, parseBundle, resolve, targets, format, maxBytes } from '../site/variants.js';
import { projects } from '../site/projects.js';

const catalog = readCatalog();
const [portrait, wide] = catalog[0].versions[0].assets.map((asset) => asset.data);
const all = Object.fromEntries(
  targets.map((key) => [key, key.endsWith('portrait') ? portrait : wide]),
);
test('fallback depends on matching phone orientation and never fabricates a variant', () => {
  const layouts = { 'phone-portrait': portrait, 'phone-landscape': wide };
  for (const target of targets) {
    assert.equal(resolve(all, target), target);
    assert.equal(
      resolve(layouts, target),
      target.endsWith('portrait') ? 'phone-portrait' : 'phone-landscape',
    );
    assert.equal(resolve(layouts, target, true), target.startsWith('phone') ? target : undefined);
  }
  assert.equal(resolve({ 'tablet-landscape': wide }, 'tv'), undefined);
  assert.equal(resolve({ 'phone-portrait': portrait }, 'tv'), undefined);
  assert.equal(resolve(layouts, 'constructor'), undefined);
  assert.equal(Object.keys(layouts).length, 2);
});
test('builder backup validates the envelope and every v3 layout', () => {
  assert.deepEqual(parseBundle(Buffer.from(bundle(all))), all);
  const data = { version: 1, format, layouts: all };
  for (const invalid of [
    { ...data, version: 2 },
    { ...data, format: 'other' },
    { ...data, extra: true },
    ...[{}, null, [], { laptop: portrait }, { ...all, tv: { ...wide, version: 4 } }].map(
      (layouts) => ({ ...data, layouts }),
    ),
  ])
    assert.throws(() => parseBundle(Buffer.from(JSON.stringify(invalid))));
  assert.throws(() => parseBundle(Buffer.alloc(maxBytes + 1)));
});
test('migrate a previous wide save without altering the original storage', () => {
  const item = { id: 'old', name: 'Before', wide: true, layout: wide, cover: 'blue' };
  const ref = projects({ getItem: () => JSON.stringify(item) }).get('old');
  assert.equal(ref.target, 'phone-landscape');
  assert.deepEqual(ref.variants, { 'phone-landscape': wide });
});
test('one pack retains untouched screens and theme on single and multi-screen revisions', () => {
  const cwd = process.cwd();
  const dir = mkdtempSync(join(tmpdir(), 'devices-'));
  try {
    process.chdir(dir);
    mkdirSync('designs');
    const issue =
      (files, number, owner = 7) =>
      () => ({
        user: { type: 'User', login: 'author', id: owner },
        body: [
          '### Design name',
          'Example',
          '### Existing design ID',
          number === 1 ? '_No response_' : 'example',
          '### Description',
          'All screens',
          '### Layout target',
          'tv',
          '### Files',
          files,
          '### Permission',
          '- [x] I have permission to share',
        ].join('\n\n'),
      });
    const values = { id: 'example', issue: '1' };
    const theme = join(cwd, 'designs/dark/v1/theme.json');
    prepare({ ...values, theme }, issue(bundle(all), 1));
    assert.throws(() => prepare(values, issue(bundle(all), 2, 8)), /original account/);
    prepare(values, issue(JSON.stringify(portrait), 2));
    writeFileSync('change.json', bundle({ 'tablet-portrait': wide }));
    prepare({ ...values, variants: 'change.json' }, issue('Attached', 3));
    const [design] = readCatalog();
    assert.equal(design.kind, 'pack');
    const [one, two, three] = design.versions.map((v) => v.assets);
    assert.deepEqual(
      one.map((a) => a.target),
      [...targets, undefined],
    );
    for (const [i, asset] of one.entries()) {
      assert.equal(asset.sha256 === two[i].sha256, asset.target !== 'tv');
      assert.equal(two[i].sha256 === three[i].sha256, asset.target !== 'tablet-portrait');
    }
    writeFileSync('designs/example/v3/layout-phone-portrait.json', JSON.stringify(wide));
    assert.throws(() => readCatalog(), /duplicate/);
  } finally {
    process.chdir(cwd);
    rmSync(dir, { recursive: true, force: true });
  }
});
