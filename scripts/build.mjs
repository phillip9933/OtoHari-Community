import { readFileSync, writeFileSync, cpSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { readCatalog } from './catalog.mjs';
import { sync } from './github.mjs';

const designs = readCatalog();
const archived = readCatalog('archive');
const all = [...designs, ...archived];
assert.equal(new Set(all.map((d) => d.id)).size, all.length, 'Design IDs cannot be reused');
const mode = process.argv[2] ?? 'local';
assert(['publish', 'refresh', 'local'].includes(mode));
if (mode !== 'local') await sync(all, mode === 'publish', designs);
cpSync('site', 'dist', { recursive: true });
const previews = {};
for (const d of all) {
  previews[d.id] = {};
  for (const version of d.versions) {
    const preview = {};
    for (const asset of version.assets) {
      if (asset.target) (preview.layouts ??= {})[asset.target] = asset.data;
      else preview.theme = asset.data;
      if (mode === 'local') {
        mkdirSync('dist/files', { recursive: true });
        asset.url = 'files/' + asset.name;
        writeFileSync('dist/' + asset.url, readFileSync(asset.path));
      }
      delete asset.path;
      delete asset.data;
    }
    previews[d.id][version.version] = preview;
  }
}
const catalog = { schemaVersion: 2, updatedAt: new Date().toISOString(), designs };
writeFileSync('dist/catalog.json', JSON.stringify(catalog, null, 2) + '\n');
const entries = (rows) => Object.fromEntries(rows.map((d) => [d.id, previews[d.id]]));
writeFileSync('dist/previews.json', JSON.stringify({ previews: entries(designs) }));
writeFileSync(
  'dist/archive.json',
  JSON.stringify({ designs: archived, previews: entries(archived) }),
);
console.log('Built ' + designs.length + ' designs in dist/');
