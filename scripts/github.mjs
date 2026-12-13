import { repo, home } from './catalog.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

export async function request(path, body, file = false) {
  const url = 'https://' + (file ? 'uploads' : 'api') + '.github.com/repos/' + repo + path;
  const res = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: 'Bearer ' + process.env.GH_TOKEN,
      'Content-Type': file ? 'application/octet-stream' : 'application/json',
      Accept: 'application/vnd.github+json',
    },
    body: file ? body : JSON.stringify(body),
  });
  if (!res.ok) throw Error(path + ': ' + res.status + ' ' + (await res.text()).slice(0, 250));
  return res.json();
}
async function list(path) {
  const result = [];
  for (let page = 1; ; page++) {
    const rows = await request(
      path + (path.includes('?') ? '&' : '?') + 'per_page=100&page=' + page,
    );
    result.push(...rows);
    if (rows.length < 100) return result;
  }
}
export function verifyAsset(remote, local) {
  assert(
    remote.state === 'uploaded' &&
      remote.size === local.bytes &&
      remote.digest === 'sha256:' + local.sha256,
    'Published file differs from source. Add a new version instead of changing ' + local.name,
  );
}
export async function sync(designs, publish) {
  assert(process.env.GH_TOKEN, 'Missing GitHub token');
  const issues = (await list('/issues?state=all')).filter(
    (i) => i.user.login === 'github-actions[bot]' && !i.pull_request,
  );
  const releases = await list('/releases');
  let release = releases.find((r) => r.tag_name === 'gallery');
  if (!release && publish)
    release = await request('/releases', {
      tag_name: 'gallery',
      name: 'Community downloads',
      body: 'Versioned OtoHari layouts and themes. [Browse the gallery](' + home + ')',
    });
  assert(release, 'Missing gallery release');
  const path = '/releases/' + release.id + '/assets';
  const files = await list(path);
  for (const d of designs) {
    const marker = '<!-- gallery:' + d.id + ' -->';
    let issue = issues.find((i) => i.body?.startsWith(marker));
    if (!issue && publish)
      issue = await request('/issues', {
        title: 'Gallery · ' + d.name,
        body:
          marker +
          '\n\n[View this design](' +
          home +
          '#' +
          d.id +
          ')\n\nUse the heart reaction on this post to like the design. Your like carries over to future versions.',
      });
    assert(issue, 'Missing gallery issue for ' + d.id);
    d.issue = issue.number;
    d.likes = issue.reactions.heart;
    d.downloads = 0;
    for (const version of d.versions)
      for (const a of version.assets) {
        let asset = files.find((f) => f.name === a.name);
        if (!asset && publish)
          asset = await request(path + '?name=' + a.name, readFileSync(a.path), true);
        assert(asset, 'Missing release file ' + a.name);
        verifyAsset(asset, a);
        a.url = asset.browser_download_url;
        a.downloads = asset.download_count;
        d.downloads += a.downloads;
      }
  }
}
