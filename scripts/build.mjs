import { readFileSync, writeFileSync, cpSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { readCatalog } from './catalog.mjs';
import { sync } from './github.mjs';

const { tallyFormId } = JSON.parse(readFileSync('settings.json'));
assert(
  tallyFormId === null ||
    (typeof tallyFormId === 'string' && /^[a-zA-Z0-9]{3,32}$/.test(tallyFormId)),
);
const designs = readCatalog();
const mode = process.argv[2] ?? 'local';
assert(['publish', 'refresh', 'local'].includes(mode));
if (mode !== 'local') await sync(designs, mode === 'publish');
cpSync('site', 'dist', { recursive: true });
const previews = {};
for (const d of designs) {
  previews[d.id] = {};
  for (const version of d.versions) {
    const preview = {};
    for (const asset of version.assets) {
      preview[asset.role] = asset.data;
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
const catalog = { schemaVersion: 1, updatedAt: new Date().toISOString(), designs };
writeFileSync('dist/catalog.json', JSON.stringify(catalog, null, 2) + '\n');
writeFileSync('dist/previews.json', JSON.stringify({ tallyFormId, previews }));
console.log('Built ' + designs.length + ' designs in dist/');
