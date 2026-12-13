import test from 'node:test';
import assert from 'node:assert/strict';
import { readCatalog } from '../scripts/catalog.mjs';
import {
  validateLayout,
  validateTheme,
  parseFile,
  validateMetadata,
} from '../scripts/validate.mjs';
import { verifyAsset } from '../scripts/github.mjs';
import { checkOwner } from '../scripts/review.mjs';
const designs = readCatalog();
const layout = designs.find((d) => d.kind === 'layout').versions[0].assets[0].data;
const theme = designs.find((d) => d.kind === 'theme').versions[0].assets[0].data;
test('download files have unique names and packs contain both formats', () => {
  const names = new Set();
  for (const d of designs)
    for (const v of d.versions) {
      if (d.kind === 'pack')
        assert.deepEqual(
          v.assets.map((a) => a.role),
          ['layout', 'theme'],
        );
      for (const a of v.assets) {
        assert(!names.has(a.name));
        names.add(a.name);
      }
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
  assert.throws(() =>
    validateMetadata({ ...meta, versions: [{ ...meta.versions[0], version: 2 }] }),
  );
  const asset = meta.versions[0].assets[0];
  assert.throws(() =>
    verifyAsset({ state: 'uploaded', size: asset.bytes, digest: 'sha256:other' }, asset),
  );
  verifyAsset({ state: 'uploaded', size: asset.bytes, digest: 'sha256:' + asset.sha256 }, asset);
});
