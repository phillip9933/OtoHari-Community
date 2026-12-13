import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { parseFile, validateMetadata } from '../site/validate.js';
import { repo, readCatalog } from './catalog.mjs';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';

export function checkOwner(previous, issue) {
  if (!previous) return;
  assert(
    previous.ownerId && previous.ownerId === issue?.user.id,
    'Only the linked original account can submit a revision',
  );
}
function answer(body, label) {
  return (
    body
      .split('### ' + label + '\n')[1]
      ?.split('\n### ')[0]
      .trim()
      .replace(/^_No response_$/, '') || ''
  );
}
function fetchIssue(number) {
  return JSON.parse(
    execFileSync(process.env.GH_BIN || 'gh', ['api', 'repos/' + repo + '/issues/' + number], {
      encoding: 'utf8',
    }),
  );
}
export function prepare(values, getIssue = fetchIssue) {
  const { id, issue: number } = values;
  assert(/^[a-z0-9][a-z0-9-]{0,48}$/.test(id), 'Supply --id with a short lowercase slug');
  assert(/^[1-9]\d*$/.test(number), 'Supply --issue with the GitHub issue number');
  const issue = getIssue(number);
  assert(
    !issue.pull_request &&
      issue.user?.type === 'User' &&
      Number.isSafeInteger(issue.user.id) &&
      issue.user.id > 0 &&
      issue.user.login,
    'Use a submission issue from a GitHub account',
  );
  assert(!existsSync('archive/' + id), 'Choose a new ID. This one is archived.');
  const current = readCatalog().find((d) => d.id === id);
  checkOwner(current, issue);
  const body = (issue.body ?? '').replaceAll('\r', '');
  assert(answer(body, 'Existing design ID') === (current ? id : ''), 'Design ID mismatch');
  assert(
    answer(body, 'Permission').startsWith('- [x] I have permission'),
    'Missing publication consent',
  );
  const submitted = answer(body, 'Files');
  const unchanged = /^unchanged[.]?$/i.test(submitted);
  const pasted = {};
  if (unchanged) {
    assert(
      current && !values.layout && !values.theme,
      'Use unchanged only for a metadata-only revision',
    );
  } else {
    // Only consume a complete JSON object. Attachments always need manual review.
    const json = submitted.match(/^`{3}(?:json)?\s*\n([\s\S]+?)\n`{3}$/i)?.[1] ?? submitted;
    if (json.startsWith('{')) {
      const type = JSON.parse(json)?.format === 'droppedneedle-player-layout' ? 'layout' : 'theme';
      assert(!values[type], 'Provide either pasted JSON or a reviewed file for ' + type);
      pasted[type] = Buffer.from(json);
      parseFile(type, pasted[type]);
    } else
      assert(
        values.layout || values.theme,
        'Supply the reviewed file(s), paste JSON in Files or specify unchanged for a text-only edit',
      );
  }
  const orientation = (
    values.orientation ||
    answer(body, 'Layout orientation') ||
    'portrait'
  ).toLowerCase();
  assert(['portrait', 'landscape'].includes(orientation), 'Use portrait or landscape');
  const version = (current?.versions.length ?? 0) + 1;
  const meta = {
    ...(current?.orientation === 'landscape' || (!current && orientation === 'landscape')
      ? { orientation: 'landscape' }
      : {}),
    name: values.name || answer(body, 'Design name'),
    author: issue.user.login,
    ownerId: issue.user.id,
    description: values.description || answer(body, 'Description'),
    cover: values.cover || current?.cover || 'blue',
    tags: values.tags ? values.tags.split(',') : current?.tags || [],
    versions: [
      ...(current?.versions || []).map(({ version, date, notes }) => ({ version, date, notes })),
      {
        version,
        date: new Date().toISOString().slice(0, 10),
        notes:
          values.notes ||
          answer(body, 'Changes') ||
          (current ? (unchanged ? 'Updated listing.' : 'Updated design.') : 'First release.'),
      },
    ],
  };
  validateMetadata(meta);
  const dir = 'designs/' + id;
  const files = {};
  for (const type of ['layout', 'theme']) {
    const previous = dir + '/v' + (version - 1) + '/' + type + '.json';
    const supplied = pasted[type] || (values[type] && readFileSync(values[type]));
    if (current && supplied) assert(existsSync(previous), 'Cannot change design type');
    const bytes = supplied || (existsSync(previous) && readFileSync(previous));
    if (!bytes) continue;
    parseFile(type, bytes);
    files[type] = bytes;
  }
  assert(Object.keys(files).length, 'Provide --layout or --theme');
  assert(!meta.orientation || files.layout, 'Landscape requires a layout');
  const versionDir = dir + '/v' + version;
  if (!current) mkdirSync(dir);
  mkdirSync(versionDir);
  for (const [role, bytes] of Object.entries(files))
    writeFileSync(versionDir + '/' + role + '.json', bytes, { flag: 'wx' });
  writeFileSync(dir + '/design.json', JSON.stringify(meta, null, 2) + '\n');
  console.log('Prepared ' + id + ' v' + version + '. Review files and metadata before committing.');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const options = Object.fromEntries(
    'id issue name description tags cover notes layout theme orientation'
      .split(' ')
      .map((k) => [k, { type: 'string' }]),
  );
  prepare(parseArgs({ options }).values);
}
