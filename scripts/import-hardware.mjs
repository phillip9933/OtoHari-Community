// Optional refresh from a reviewed OtoHari release checkout. No app checkout
// or network is needed for gallery builds or in visitors' browsers.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const [root, release = 'android-v1.8.0'] = process.argv.slice(2);
assert(
  root && /^android-v\d+\.\d+\.\d+$/.test(release),
  'Supply the app repository path and release tag',
);
const dir = 'site/vendor/otohari/';
const source = 'mobile/src/lib/player/';
const read = (path) => execFileSync('git', ['-C', root, 'show', release + ':' + path]);
for (const file of [
  'satin-grain.webp',
  'walnut-veneer.webp',
  'compact-disc-digital-audio.svg',
  'LICENSE',
]) {
  writeFileSync(dir + file, read(file === 'LICENSE' ? file : source + file));
}
let css =
  '/* Adapted from https://github.com/phillip9933/OtoHari/tree/' +
  release +
  '/' +
  source +
  ' (AGPL-3.0, see LICENSE).\n * Regenerate with scripts/import-hardware.mjs. Gallery-only rules belong in gallery.css. */\n';
for (const [name, scope] of Object.entries({
  HardwareArtwork: '.hardware',
  CdDeck: '.oh-artwork[data-mechanism="cd"]',
  CassetteDeck: '.oh-artwork[data-mechanism="cassette"]',
  Turntable: '.oh-artwork[data-mechanism="turntable"]',
})) {
  const raw = read(source + name + '.svelte').toString();
  const style = raw.split('<style>')[1].split('</style>')[0];
  // The gallery uses static thumbnails. Scope component selectors and scale
  // physical units by the short edge of the preview instead of the browser.
  const adapted = style
    .split('@keyframes')[0]
    .replace(/:global\(([^\n]*?)\)(?=[\s,{]|$)/g, '$1')
    .replace(/url\([^)]+\)|\.[a-zA-Z][\w-]*/g, (token) =>
      token.startsWith('.') ? '.oh-' + token.slice(1) : token,
    )
    .replace(
      /(-?\d*\.?\d+)(rem|px)\b/g,
      (_, value, unit) => 'calc(var(--oh-px) * ' + Number(value) * (unit === 'rem' ? 16 : 1) + ')',
    )
    .replace(/^\s*animation[^;]*;/gm, '')
    .replace(/[^{};]+\{\s*\}/g, '');
  assert(!adapted.includes(':global('), name);
  css += '\n/* ' + name + '.svelte */\n' + scope + ' {' + adapted + '}\n';
}
writeFileSync(dir + 'hardware.css', css);
