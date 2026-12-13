import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parts, newTile } from '../site/editor.js';
import { cells } from '../site/preview.js';
import { readCatalog } from '../scripts/catalog.mjs';
import { deckKey, supportsButtonStyle } from '../site/vendor/otohari/player.js';

const render = (id, extra = {}, art) =>
  cells({ sections: [...(art ? [art] : []), { ...newTile([], id), ...extra }] }, 'blue');
const css = readFileSync('site/vendor/otohari/player.css', 'utf8');

test('each available item renders app content and all 20 presets use the released deck defaults', () => {
  for (const name of Object.keys(parts)) {
    const html = render(name);
    assert.match(html, /<svg|<img|class="(metadata|progress|volume|field-time)/, name);
    assert.doesNotMatch(html, /<button|undefined|NaN/, name);
    if (supportsButtonStyle('player-' + name))
      assert.match(html, /data-button-style="outline"/, name);
  }
  for (const design of readCatalog().filter((d) => d.kind === 'layout')) {
    for (const { data, target } of design.versions[0].assets) {
      const art = data.sections.find((s) => s.id === 'player-artwork');
      const html = cells(data, design.cover, target === 'phone-landscape');
      for (const s of data.sections.filter((s) => supportsButtonStyle(s.id))) {
        const tile = html.split('data-section-id="' + s.id + '"')[1].split('data-section-id=')[0];
        const expected = s.buttonStyle ?? deckKey(art, s.id) ?? 'outline';
        assert(
          tile.includes('data-button-style="' + expected + '"'),
          design.id + ' ' + target + ' ' + s.id,
        );
      }
    }
  }
});
test('all seek styles have a live drawing with independent clip IDs and sample data', () => {
  const ids = new Set();
  for (const seekStyle of ['standard', 'animated', 'waveform', 'meter', 'fader', 'glow', 'lcd']) {
    const html = render('timeline', { seekStyle, showRemaining: true, faderOpacity: 37 });
    assert(html.includes('data-seek-style="' + seekStyle + '"'));
    assert(html.includes('1:24') && html.includes('3:58') && html.includes('−2:34'));
    const id = html.match(/id="([^"]+-track)"/)[1];
    assert(!ids.has(id));
    ids.add(id);
    assert(html.includes('href="#' + id + '"'));
    if (seekStyle === 'waveform')
      assert.equal(html.match(/d="(M[^"]+)"/)[1].split('M').length - 1, 112);
    if (seekStyle === 'animated') assert.match(html, /played wave/);
    if (seekStyle === 'fader') assert.match(html, /--fader-opacity: 37%/);
    if (['meter', 'fader', 'glow', 'lcd'].includes(seekStyle))
      assert(css.includes("data-seek-style='" + seekStyle + "'"));
  }
  assert.match(css, /stroke-dasharray: 4 2/);
});
test('volume slider, seek and volume dials share the app controls', () => {
  const slider = render('volume');
  assert.match(slider, /type="range"/);
  assert.match(slider, /70%/);
  for (const id of ['volume', 'seek', 'timeline']) {
    const html = render(id, { rotary: true, knobStyle: 'listening-room', knobSize: 91 });
    assert.match(html, /data-knob-style="listening-room"/);
    assert.match(html, /--dial-limit: 91px/);
    assert.equal(html.match(/<circle/g).length, 11);
  }
});
test('button styles and finishes use the released face rules, with explicit overrides', () => {
  for (const buttonStyle of [
    'outline',
    'deck',
    'round',
    'rocker',
    'square',
    'bar',
    'piano',
    'lit',
    'keycap',
    'glass',
    'glass-round',
    'recessed',
    'push',
  ]) {
    const html = render('toggle', { buttonStyle, buttonFinish: 'gold', icon: 'circle-play' });
    assert(html.includes('data-button-style="' + buttonStyle + '"'));
    assert(html.includes('data-button-finish="gold"'));
    assert(html.includes('data-player-icon="circle-play"'));
    assert(css.includes("data-button-style='" + buttonStyle + "'"), buttonStyle);
  }
  const art = { ...newTile([], 'artwork'), artworkStyle: 'turntable', artworkBehind: true };
  assert.match(render('favorite', {}, art), /data-button-style="push"/);
  assert.match(render('favorite', { buttonStyle: 'outline' }, art), /data-button-style="outline"/);
});
