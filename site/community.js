export const repo = 'https://github.com/phillip9933/OtoHari-Community';
export function reactionLink(design) {
  return Number.isSafeInteger(design?.issue) && design.issue > 0
    ? repo + '/issues/' + design.issue
    : null;
}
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

export const appIssues = 'https://github.com/phillip9933/OtoHari/issues';
export const components = [
  'Cover artwork',
  'Cassette',
  'Record',
  'CD',
  'Playback controls',
  'Seek bar',
  'Volume control',
  'Other',
];
export function artworkRequest(component) {
  if (!components.includes(component)) throw Error('Choose a player component.');
  const url = new URL(appIssues + '/new');
  url.searchParams.set('title', '[Player artwork] ' + component + ' – describe the style');
  url.searchParams.set(
    'body',
    [
      '### Component',
      component,
      '### Proposed artwork',
      'Describe the new style and how it differs from the current options.',
      '### Where and how it should work',
      'Which screens or devices? Describe any moving parts, colors or controls.',
      '### References or original artwork (optional)',
      'Link a reference or attach a mockup you have permission to share. Remove personal information.',
      '### Credit and permission (only if contributing artwork)',
      'Who made it? How should they be credited? State the license or permission for OtoHari to modify and distribute it.',
    ].join('\n\n'),
  );
  return url.href;
}
