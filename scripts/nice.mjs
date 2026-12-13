import { publicEncrypt } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { home } from './catalog.mjs';

const api = 'https://api.nice.sbs/api/v1/';
const publicKey = readFileSync(new URL('./nice-public.pem', import.meta.url));
const registry = 'Nice counters (encrypted backups, keep as draft)';

async function json(url, options) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(8000),
    redirect: 'error',
    ...options,
  });
  if (!res.ok) throw Error('HTTP ' + res.status);
  return res.json();
}
export function capacity(files, now = Date.now()) {
  const recent = (hours) =>
    files.filter((f) => now - Date.parse(f.created_at) < hours * 3600000).length;
  return Math.max(0, Math.min(10 - recent(1), 50 - recent(24)));
}
export function backup(id, data) {
  if (
    !/^n_[\w-]+$/.test(data.public_id) ||
    !/^ns_[\w-]+$/.test(data.private_id) ||
    data.multi_nice !== true ||
    data.restriction !== 'domain'
  )
    throw Error('Invalid Nice settings');
  const encrypted = publicEncrypt(
    { key: publicKey, oaepHash: 'sha256' },
    Buffer.from(data.private_id),
  );
  return { name: id + '.' + data.public_id + '.enc', encrypted };
}
// Only the trusted main branch build writes the registry. No owner credentials in Pages.
export async function syncNice(designs, releases, list, request) {
  const previous = await json(home + 'catalog.json').catch(() => null);
  const old = new Map(previous?.designs?.map((d) => [d.id, d]));
  let release = releases.find((r) => r.name === registry);
  if (!release && ![...old.values()].some((d) => d.niceId))
    release = await request('/releases', {
      tag_name: 'nice-registry',
      name: registry,
      draft: true,
    });
  const path = '/releases/' + release?.id + '/assets';
  const files = release?.draft ? await list(path) : [];
  let budget = release?.draft ? capacity(files) : 0;
  for (const d of designs) {
    const prior = old.get(d.id);
    const file = files.find((f) => f.state === 'uploaded' && f.name.startsWith(d.id + '.'));
    let id = file?.name.split('.')[1] || prior?.niceId;
    if (!id && budget > 0 && !file) {
      try {
        const data = await json(api + 'buttons', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: home + '#' + d.id,
            restriction: 'domain',
            multi_nice: true,
            label: 'Like',
          }),
        });
        const { name, encrypted } = backup(d.id, data);
        await request(path + '?name=' + encodeURIComponent(name), encrypted, true);
        id = data.public_id;
        budget--;
      } catch (error) {
        // Stop the batch on the first failure. Never print a service response.
        console.warn(
          'Nice setup paused at ' +
            d.id +
            ' ' +
            (/^HTTP \d+$/.test(error.message) ? error.message : ''),
        );
        budget = 0;
      }
    }
    if (!/^n_[\w-]+$/.test(id)) continue;
    d.niceId = id;
    const legacy = d.likes;
    d.legacyLikes = legacy;
    d.likes = Math.max(legacy, prior?.likes ?? 0);
    try {
      const stats = await json(api + 'nice/' + id + '/count');
      if (
        stats.button_id === id &&
        stats.multi_nice &&
        Number.isSafeInteger(stats.count) &&
        stats.count >= 0
      )
        d.likes = legacy + stats.count;
    } catch {
      console.warn('Cached count for ' + d.id);
    }
  }
  console.log(
    'Nice enabled for ' +
      designs.filter((d) => d.niceId).length +
      ' of ' +
      designs.length +
      ' designs',
  );
}
