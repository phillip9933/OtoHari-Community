import test from 'node:test';
import assert from 'node:assert/strict';
import { blank, parts, newTile, encode, fits, changeBox } from '../site/editor.js';
import { parseFile } from '../site/validate.js';
test('every element can be added and exported as a portable layout', () => {
  const layout = blank();
  assert.throws(() => encode(layout));
  for (const key of Object.keys(parts)) {
    const tile = newTile(layout.sections, key);
    assert.ok(tile, key);
    assert.ok(fits(layout.sections, tile.grid));
    if (key === 'artwork') tile.artworkBehind = true;
    layout.sections.push(tile);
  }
  assert.equal(newTile(layout.sections, 'toggle'), undefined);
  const second = newTile(layout.sections, 'text');
  assert.equal(second.id, 'player-text-2');
  layout.sections.push(second);
  assert.deepEqual(parseFile('layout', new TextEncoder().encode(encode(layout))), layout);
});
test('resizing keeps the opposite corner fixed and moving clamps to the phone grid', () => {
  const box = { x: 4, y: 5, w: 10, h: 12 };
  assert.deepEqual(changeBox(box, -9, 50), { x: 0, y: 28, w: 10, h: 12 });
  assert.deepEqual(changeBox(box, -9, 3, 'nw'), { x: 0, y: 8, w: 14, h: 9 });
  assert.deepEqual(changeBox(box, 50, 40, 'se'), { x: 4, y: 5, w: 26, h: 35 });
  assert.deepEqual(changeBox(box, 5, 70, 'ne'), { x: 4, y: 16, w: 15, h: 1 });
  assert.deepEqual(changeBox(box, 15, -30, 'sw'), { x: 13, y: 5, w: 1, h: 1 });
});
test('a tile may move over itself but cannot cover another tile', () => {
  const sections = [
    { id: 'player-toggle', grid: { x: 0, y: 0, w: 4, h: 4 } },
    { id: 'player-next', grid: { x: 5, y: 0, w: 4, h: 4 } },
  ];
  const tile = sections[0];
  assert.ok(fits(sections, changeBox(tile.grid, 1, 0), tile.id));
  assert.equal(fits(sections, changeBox(tile.grid, 2, 0), tile.id), false);
  assert.equal(
    newTile([{ id: 'player-artwork', grid: { x: 0, y: 0, w: 30, h: 40 } }], 'title'),
    undefined,
  );
});
test('size is checked in bytes before saving a custom layout', () => {
  const layout = blank();
  for (let i = 0; i < 44; i++) {
    const tile = newTile(layout.sections, 'text');
    tile.template = '針'.repeat(512);
    layout.sections.push(tile);
  }
  assert.throws(() => encode(layout), /64 KiB/);
});

test('the player picker includes the app controls and previews custom text as text', async () => {
  const { cells } = await import('../site/preview.js');
  const cell = (tile, cover) => cells({ sections: [tile] }, cover);
  for (const key of [
    'settings',
    'heading',
    'play',
    'pause',
    'track-radio',
    'quality',
    'queue-panel',
    'modes',
    'transport',
  ]) {
    const tile = newTile([], key);
    assert.ok(encode({ ...blank(), sections: [tile] }));
    assert.match(cell(tile, 'blue'), /<svg|field-heading/);
  }
  const custom = {
    ...newTile([], 'text'),
    template: '<strong>{title}</strong> {artist} {album} {unknown}',
  };
  const html = cell(custom, 'blue');
  assert.match(
    html,
    /&lt;strong(?:&gt;|>)North Star&lt;\/strong(?:&gt;|>) Tidal Arc Open Roads {unknown}/,
  );
  assert(!html.includes('<strong>'));
});
