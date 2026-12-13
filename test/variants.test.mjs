import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readCatalog } from '../scripts/catalog.mjs';
import { prepare } from '../scripts/review.mjs';
import { bundle, parseBundle, resolve, targets, format, maxBytes } from '../site/variants.js';
import { encode } from '../site/editor.js';
import { cells } from '../site/preview.js';
import { parseFile } from '../site/validate.js';
import { qrPayload } from '../site/transfer.js';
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
const cassette = catalog.find((d) => d.id === 'cassette').versions[0].assets[0].data;
const options = { deckColor: '#228984', tapeColor: '#b53d64', knobOnly: true };
const customized = { ...cassette, appearance: options };
test('hardware colors and bare knob survive backups while app files and QR stay unchanged', async () => {
  const layouts = { 'phone-portrait': customized, tv: wide };
  const file = bundle(layouts);
  const parsed = JSON.parse(file);
  assert.deepEqual(parsed.appearance, { 'phone-portrait': options });
  assert.deepEqual(parsed.layouts['phone-portrait'], cassette);
  assert.deepEqual(parseBundle(Buffer.from(file)), layouts);
  assert.equal(encode(customized), encode(cassette));
  assert.equal(await qrPayload(customized), await qrPayload(cassette));
  assert.throws(() => parseFile('layout', Buffer.from(JSON.stringify(customized))));
  const html = cells(customized, 'blue');
  assert.match(html, /custom-deck custom-tape/);
  assert.match(html, /--deck-color:#228984;--tape-color:#b53d64/);
  assert.match(html, /tile knob-only/);
  assert.doesNotMatch(cells(cassette, 'blue'), /custom-deck|custom-tape|knob-only/);
});
test('reject invalid or misplaced options before rendering or reviewing', () => {
  const data = JSON.parse(bundle({ tv: customized }));
  const parse = (input) => parseBundle(Buffer.from(JSON.stringify(input)));
  for (const value of [
    null,
    [],
    {},
    { knobOnly: false },
    { knobOnly: 1 },
    { deckColor: 'red;' },
    { tapeColor: '#112233\"' },
    { unknown: 1 },
  ]) {
    assert.throws(() => parse({ ...data, appearance: { tv: value } }));
  }
  assert.throws(() => parse({ ...data, appearance: { 'phone-portrait': options } }));
  assert.throws(() => parse({ ...data, layouts: { tv: customized } }));
  const standard = catalog.find((d) => d.id === 'classic').versions[0].assets[0].data;
  assert.throws(() => parse({ ...data, layouts: { tv: standard } }));
  assert.throws(() => cells({ ...customized, appearance: { deckColor: 'url(x)' } }, 'blue'));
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
    const enhanced = {
      ...all,
      tv: customized,
      'tablet-portrait': customized,
      'phone-portrait': customized,
    };
    prepare({ ...values, theme }, issue(bundle(enhanced), 1));
    assert.throws(() => prepare(values, issue(bundle(all), 2, 8)), /original account/);
    prepare(values, issue(JSON.stringify(portrait), 2));
    writeFileSync('change.json', bundle({ 'tablet-portrait': wide }));
    prepare({ ...values, variants: 'change.json' }, issue('Attached', 3));
    const [design] = readCatalog();
    assert.equal(design.kind, 'pack');
    assert.deepEqual(
      design.versions.map((v) => v.appearance),
      [
        { tv: options, 'tablet-portrait': options, 'phone-portrait': options },
        { 'tablet-portrait': options, 'phone-portrait': options },
        { 'phone-portrait': options },
      ],
    );
    for (const v of design.versions) {
      for (const asset of v.assets.filter((a) => a.target)) {
        assert.deepEqual(asset.data.appearance, v.appearance[asset.target]);
        assert.doesNotThrow(() => parseFile('layout', readFileSync(asset.path)));
      }
    }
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
