import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projects } from '../site/projects.js';
import { readCatalog } from '../scripts/catalog.mjs';
import { encode, fits, newTile } from '../site/editor.js';
import { validateLayout } from '../site/validate.js';
const catalog = readCatalog();
const layout = catalog.find((d) => d.id === 'halo').versions[0].assets[0].data;
test('mobile presets are available and archived sample IDs stay separate', () => {
  const builtIns = catalog.filter((d) => d.author === 'OtoHari' && !d.ownerId);
  assert.equal(builtIns[0].id, 'classic');
  assert.equal(builtIns.filter((d) => d.kind === 'layout').length, 10);

  assert.deepEqual(
    builtIns.filter((d) => d.kind === 'theme').map((d) => d.name),
    ['Dark', 'Light', 'Midnight', 'Studio', 'Paper', 'Ocean', 'Dusk'],
  );
  for (const d of readCatalog('archive')) assert(!catalog.some((c) => c.id === d.id));
  for (const d of builtIns.filter((d) => d.kind === 'layout')) {
    assert.deepEqual(
      d.versions[0].assets.map((a) => a.target),
      ['phone-portrait', 'phone-landscape'],
    );
    for (const { data } of d.versions[0].assets) {
      assert.deepEqual(JSON.parse(encode(data)), data);
      for (const s of data.sections) assert(fits(data.sections, s.grid, s.id));
    }
  }
});
test('only artwork can be behind controls, in either order', () => {
  const [art, close] = layout.sections;
  const controls = layout.sections.slice(1);
  assert(newTile(layout.sections, 'text'));
  validateLayout({ ...layout, sections: [...controls, art] });
  assert.throws(
    () => validateLayout({ ...layout, sections: [{ ...art, artworkBehind: false }, close] }),
    /Overlapping/,
  );
  assert.throws(
    () =>
      validateLayout({
        ...layout,
        sections: [close, { ...close, id: 'player-title', artworkBehind: true }],
      }),
    /Overlapping/,
  );
  for (const extra of [
    { artworkFinish: 'a;' },
    { buttonColor: 'red;' },
    { recordSpeed: 100 },
    { artworkBehind: 1 },
    { buttonStyle: 'bad' },
  ]) {
    assert.throws(() => validateLayout({ ...layout, sections: [{ ...art, ...extra }] }));
  }
});
test('named saves persist independently of the working draft and detect stale tabs', () => {
  const entries = new Map();
  const storage = {
    setItem: (k, v) => entries.set(k, v),
    getItem: (k) => entries.get(k) ?? null,
    removeItem: (k) => entries.delete(k),
    get length() {
      return entries.size;
    },
    key: (i) => [...entries.keys()][i],
  };
  const library = projects(storage);
  const first = library.save({ name: 'One', layout, theme: 'paper', cover: 'blue' });
  const second = library.save({ layout, theme: 'paper', cover: 'blue', name: 'Two', wide: true });
  const changed = library.save({ ...first, name: 'Edited' }, first);
  assert.equal(projects(storage).list().length, 2);
  assert.equal(library.get(first.id).name, 'Edited');
  assert.equal(library.get(second.id).name, 'Two');
  assert.equal(library.get(second.id).wide, true);
  assert.equal(library.get(first.id).wide, false);
  assert.throws(() => library.save(first, first), /changed/);
  assert.throws(() => library.remove(first), /changed/);
  library.remove(changed);
  assert.deepEqual(library.list(), [second]);
  assert.throws(() => library.save({ ...second, name: ' ' }));
});
