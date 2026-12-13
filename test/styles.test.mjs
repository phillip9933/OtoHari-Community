import test from 'node:test';
import assert from 'node:assert/strict';
import { readCatalog } from '../scripts/catalog.mjs';
import { playerStyle, styleTargets, styles } from '../site/styles.js';
import { artworkRequest, components } from '../site/community.js';
const layout = (artworkStyle) => ({ sections: [{ id: 'player-artwork', artworkStyle }] });

test('both arrangements of every built-in share the expected category, themes have none', () => {
  const expected = ['standard', ...Array(4).fill('cassette'), 'record', 'record', 'cd', 'cd', 'cd'];
  const stock = readCatalog().filter((d) => !d.ownerId);
  assert.deepEqual(styles, ['Standard', 'Cassette', 'Record', 'CD']);
  for (const design of stock) {
    const category = design.kind === 'layout' ? expected.shift() : undefined;
    for (const asset of design.versions[0].assets) {
      assert.equal(asset.style, category);
      assert(!Object.hasOwn(asset.data, 'style'));
    }
  }
  assert.equal(expected.length, 0);
});

test('classify only the player artwork, including old record and cover styles', () => {
  for (const style of ['record', 'turntable']) assert.equal(playerStyle(layout(style)), 'Record');
  assert.equal(playerStyle(layout('cover')), 'Standard');
  assert.equal(playerStyle({ sections: [{ id: 'player-next', artworkStyle: 'cd' }] }), 'Standard');
});

test('resolve device before style, retaining just one preview per style', () => {
  const set = {
    'phone-portrait': layout('cover'),
    'phone-landscape': layout('cassette'),
    'tablet-landscape': layout('cassette'),
    tv: layout('record'),
  };
  assert.deepEqual(
    [...styleTargets(set, 'all')],
    [
      ['Standard', 'phone-portrait'],
      ['Cassette', 'phone-landscape'],
      ['Record', 'tv'],
    ],
  );
  assert.deepEqual([...styleTargets(set, 'tv')], [['Record', 'tv']]);
  assert.deepEqual([...styleTargets(set, 'tablet-portrait')], [['Standard', 'tablet-portrait']]);
  assert.equal(styleTargets(set, 'tablet-portrait', true).size, 0);
  delete set.tv;
  assert.deepEqual([...styleTargets(set, 'tv')], [['Cassette', 'tv']]);
});

test('artwork requests open an editable main app issue with no private draft details', () => {
  for (const key of components) {
    const url = new URL(artworkRequest(key));
    assert.equal(url.origin + url.pathname, 'https://github.com/phillip9933/OtoHari/issues/new');
    assert.deepEqual([...url.searchParams.keys()], ['title', 'body']);
    assert(url.searchParams.get('title').includes(key));
    assert(url.searchParams.get('body').includes(key));
    assert.match(url.searchParams.get('body'), /permission/);
  }
  assert.throws(() => artworkRequest('private draft'));
});
