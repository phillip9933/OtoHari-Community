import { readdirSync, readFileSync, lstatSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { parseFile, validateMetadata } from '../site/validate.js';

export const repo = 'phillip9933/OtoHari-Community';
export const home = 'https://phillip9933.github.io/OtoHari-Community/';
const file = (path) => {
  assert(lstatSync(path).isFile(), path);
  return readFileSync(path);
};
const names = (path) => {
  assert(lstatSync(path).isDirectory(), path);
  return readdirSync(path).sort();
};
// Match the order of the mobile preset pickers.
const layouts =
  'classic cassette pocket-tape portable-tape recorder-tape turntable halo studio-cd clear-cd cd'.split(
    ' ',
  );
const builtIns = [
  ...layouts,
  ...layouts.map((id) => id + '-wide'),
  ...'dark light midnight studio paper ocean dusk'.split(' '),
];
const order = (id) => (builtIns.includes(id) ? builtIns.indexOf(id) : Infinity);
export function readCatalog(root = 'designs') {
  return names(root)
    .sort((a, b) => order(a) - order(b))
    .map((id) => {
      assert(/^[a-z0-9][a-z0-9-]{0,48}$/.test(id), id);
      const dir = root + '/' + id,
        meta = JSON.parse(file(dir + '/design.json'));
      validateMetadata(meta);
      assert.deepEqual(
        names(dir),
        ['design.json', ...meta.versions.map((v) => 'v' + v.version)].sort(),
      );
      let kind;
      const versions = meta.versions.map((v) => {
        const path = dir + '/v' + v.version;
        const files = names(path);
        const type = {
          'layout.json': 'layout',
          'theme.json': 'theme',
          'layout.json,theme.json': 'pack',
        }[files.join(',')];
        assert(type && (!kind || kind === type), 'Expected the same design type for every version');
        kind = type;
        const assets = files.map((name) => {
          const role = name.split('.')[0],
            bytes = file(path + '/' + name);
          const data = parseFile(role, bytes);
          return {
            role,
            path: path + '/' + name,
            bytes: bytes.length,
            formatVersion: data.version,
            sha256: createHash('sha256').update(bytes).digest('hex'),
            name: id + '-v' + v.version + '-' + name,
            data,
          };
        });
        return { ...v, assets };
      });
      return { id, ...meta, kind, versions };
    });
}
