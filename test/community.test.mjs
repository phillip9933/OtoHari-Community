import { preview, playerAppearance } from '../site/preview.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inflateRawSync } from 'node:zlib';
import { readCatalog } from '../scripts/catalog.mjs';
import { creatorPath, profile, reportLink, repo } from '../site/community.js';
import { qrPayload } from '../site/transfer.js';
import qr from '../site/vendor/qr.js';
import { newTile, blank } from '../site/editor.js';
import { validateMetadata } from '../site/validate.js';
import { createHash } from 'node:crypto';

const designs = readCatalog();
test('all portrait and wide presets encode as OtoHari QR payloads', async () => {
  for (const d of designs.filter((d) => !d.ownerId && d.kind === 'layout')) {
    for (const { data: layout, target } of d.versions[0].assets) {
      const payload = await qrPayload(layout);
      assert.match(payload, /^OTOHARI1:[a-zA-Z0-9_-]+$/);
      assert(payload.length <= 1200);
      assert.deepEqual(
        JSON.parse(inflateRawSync(Buffer.from(payload.slice(9), 'base64url'))),
        layout,
      );
      const cells = qr(payload, 'raw', { border: 4, ecc: 'high' });
      assert(cells.length > 20 && cells.every((row) => row.length === cells.length));
      if (target === 'phone-landscape') {
        assert(layout.sections.some((s) => s.id === 'player-queue-panel'));
      }
    }
  }
});
test('large layouts get an explicit QR size error with file fallback', async () => {
  const layout = blank();
  for (let n = 0; n < 6; n++) {
    const s = newTile(layout.sections, 'text');
    s.template = Array.from({ length: 8 }, (_, i) =>
      createHash('sha256')
        .update(n + '-' + i)
        .digest('hex'),
    ).join('');
    layout.sections.push(s);
  }
  await assert.rejects(qrPayload(layout), /too large.*JSON/);
});
test('profile links follow the numeric owner across renames, excluding other accounts', () => {
  const first = { ...designs[0], ownerId: 17, author: 'alice', likes: 3, downloads: 4 };
  const second = { ...first, author: 'renamed', versions: [{ date: '2026-12-14' }] };
  const other = { ...first, ownerId: 22 };
  const entries = [first, second, other];
  assert.equal(creatorPath(first), creatorPath(second));
  const result = profile(entries, '17');
  assert.equal(result.author, 'renamed');
  assert.deepEqual(result.entries, [second, first]);
  assert.equal(result.likes, 6);
  assert.equal(result.downloads, 8);
  assert.equal(profile(entries, '99'), null);
  assert.equal(
    profile(designs, 'otohari').entries.length,
    designs.filter((d) => !d.ownerId).length,
  );
});
test('reports send only the selected public revision to the GitHub report form', () => {
  const url = new URL(reportLink({ id: 'first-pack', name: 'not part of URL' }, { version: 3 }));
  assert.equal(url.origin + url.pathname, repo + '/issues/new');
  assert.equal(url.searchParams.get('template'), 'report.yml');
  assert.equal(
    url.searchParams.get('listing'),
    'https://phillip9933.github.io/OtoHari-Community/#first-pack/v3',
  );
  assert.deepEqual([...url.searchParams.keys()], ['template', 'title', 'listing']);
});
test('gallery orientation is validated separately from portable layout data', () => {
  const { kind, id, versions, ...meta } = designs[0];
  const { assets, ...version } = versions[0];
  validateMetadata({ ...meta, versions: [version], orientation: 'landscape' });
  assert.throws(() => validateMetadata({ ...meta, versions: [version], orientation: 'anything' }));
});

test('the preview distinguishes the three CD mechanisms and both orientations', () => {
  const render = (id, wide = false) => {
    const d = designs.find((d) => d.id === id);
    const layout = d.versions[0].assets[wide ? 1 : 0].data;
    return preview(d.cover, { layout, wide });
  };
  const portable = render('cd');
  assert.match(portable, /class="[^"]*\bportable-housing\b/);
  assert.match(portable, /class="[^"]*\bwindow-trim\b/);
  assert.match(portable, /class="[^"]*\bcompact-disc-mark\b/);
  assert.match(portable, /data-button-style="recessed"/);
  assert.match(portable, /class="times [^"]*"/);
  assert.doesNotMatch(render('cd', true), /class="[^"]*\bportable-housing\b/);
  assert.match(render('cd', true), /class="[^"]*\bwindow-trim\b/);
  assert.match(render('clear-cd'), /class="[^"]*\bprint\b/);
  assert.match(render('studio-cd'), /class="[^"]*\btext\b/);
  assert.doesNotMatch(render('studio-cd'), /class="[^"]*\bprint\b|class="[^"]*\bwindow-trim\b/);
  assert.match(render('portable-tape'), /class="[^"]*\btape-badge\b/);
  assert.doesNotMatch(render('portable-tape', true), /class="[^"]*\btape-badge\b/);
  assert.match(render('halo'), /class="[^"]*\bcropped\b/);
  assert.doesNotMatch(render('turntable'), /class="[^"]*\bcropped\b|class="[^"]*\bfull\b/);
});
test('whole-player finishes are independent of hardware finishes and preview preferences', () => {
  const layout = structuredClone(
    designs.find((d) => d.id === 'turntable').versions[0].assets[0].data,
  );
  const art = layout.sections.find((s) => s.id === 'player-artwork');
  assert.equal(art.artworkFinish, 'walnut');
  for (const finish of ['walnut', 'silver', 'graphite', 'theme', 'frosted']) {
    art.playerFinish = finish;
    const html = preview('ember', { layout });
    assert(html.includes('data-player-finish="' + finish + '"'));
    assert(html.includes('data-finish="walnut"'));
  }
  art.playerFinish = 'theme';
  const before = JSON.stringify(layout);
  assert.equal(playerAppearance(layout, null, 'blue', 'colors').finish, 'colors');
  assert.match(playerAppearance(layout, null, 'green', 'frosted').style, /green\.svg/);
  assert.equal(JSON.stringify(layout), before);
  art.playerFinish = 'silver';
  assert.equal(playerAppearance(layout, null, 'blue', 'colors').finish, 'silver');
});
