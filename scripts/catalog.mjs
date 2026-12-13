import { readdirSync, readFileSync, lstatSync } from 'node:fs';
import { playerStyle } from '../site/styles.js';
import { phone, targets } from '../site/variants.js';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { parseFile, validateMetadata, validateAppearance } from '../site/validate.js';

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
const builtIns = [...layouts, ...'dark light midnight studio paper ocean dusk'.split(' ')];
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
        const layouts = new Map();
        for (const name of files) {
          if (name === 'theme.json') continue;
          const target =
            name === 'layout.json'
              ? phone(meta.orientation === 'landscape')
              : /^layout-([a-z-]+)\.json$/.exec(name)?.[1];
          assert(
            targets.includes(target) && !layouts.has(target),
            'Invalid or duplicate layout in ' + path,
          );
          layouts.set(target, name);
        }
        const type = layouts.size
          ? files.includes('theme.json')
            ? 'pack'
            : 'layout'
          : files.includes('theme.json') && 'theme';
        assert(type && (!kind || kind === type), 'Expected the same design type for every version');
        kind = type;
        const ordered = targets
          .filter((key) => layouts.has(key))
          .map((target) => ({ target, name: layouts.get(target) }));
        if (files.includes('theme.json')) ordered.push({ name: 'theme.json' });
        for (const key of Object.keys(v.appearance ?? {}))
          assert(layouts.has(key), 'Missing layout for appearance');
        const assets = ordered.map(({ name, target }) => {
          const role = target ? 'layout' : 'theme',
            bytes = file(path + '/' + name);
          const data = parseFile(role, bytes);
          if (target && v.appearance?.[target]) {
            validateAppearance(data, v.appearance[target]);
            data.appearance = v.appearance[target];
          }
          return {
            role,
            ...(target ? { target, style: playerStyle(data).toLowerCase() } : {}),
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
