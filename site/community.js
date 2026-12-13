export const repo = 'https://github.com/phillip9933/OtoHari-Community';
export const creatorKey = (design) => (design.ownerId ? String(design.ownerId) : 'otohari');
export const creatorPath = (design) => '#/creator/' + creatorKey(design);

export function profile(designs, key) {
  const entries = designs
    .filter((d) => creatorKey(d) === key)
    .sort((a, b) => b.versions.at(-1).date.localeCompare(a.versions.at(-1).date));
  if (!entries.length) return null;
  return {
    author: entries[0].author,
    entries,
    likes: entries.reduce((total, d) => total + (d.likes || 0), 0),
    downloads: entries.reduce((total, d) => total + (d.downloads || 0), 0),
  };
}
export function reportLink(design, version, target) {
  const url = new URL(repo + '/issues/new');
  url.searchParams.set('template', 'report.yml');
  const revision = design.id + '/v' + version.version + (target ? '/' + target : '');
  url.searchParams.set('title', 'Report design · ' + revision);
  url.searchParams.set('listing', 'https://phillip9933.github.io/OtoHari-Community/#' + revision);
  return url.href;
}
