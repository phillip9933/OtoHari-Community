import { validateAppearance } from './validate.js';
import { renderTile } from './vendor/otohari/player.js';
const paths = {
  qr: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4v4m-7-1v1m7-7v.2M6.5 6.5h.1M17.5 6.5h.1M6.5 17.5h.1',
  play: 'M6 3l15 9-15 9Z',
  pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
  'track-radio':
    'M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M8 7q-5 5 0 10M16 7q5 5 0 10M5 4q-8 8 0 16M19 4q8 8 0 16',
  settings: 'M3 6h6m4 0h8M3 12h11m4 0h3M3 18h3m4 0h11M9 4v4h4V4zM14 10v4h4v-4zM6 16v4h4v-4z',
  volume: 'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14',
  undo: 'M3 11l6-6m-6 6 6 6M4 11h10q7 0 7 8',
  redo: 'M21 11l-6-6m6 6-6 6m5-6H10q-7 0-7 8',
  artwork: 'M3 3h18v18H3zM3 16l5-5 4 4 3-3 6 6M15 8h1',
  title: 'M4 7V4h16v3M12 4v16m-4 0h8',
  artist: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
  timeline: 'M2 12h4m6 0h10M12 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  rating: 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  playlist: 'M3 5h14M3 11h9M3 17h8m4-1h7m-3.5-3.5v7',
  sleep: 'M21 14A10 10 0 0 1 10 3a9 9 0 1 0 11 11Z',
  levels: 'M3 11v2m4-6v10m5-15v20m5-16v12m4-8v4',
  eye: 'M2 12Q12-4 22 12 12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7',
  upload: 'M12 15V2m-5 5 5-5 5 5M3 15v5q0 1 1 1h16q1 0 1-1v-5',
  plus: 'M5 12h14M12 5v14',
  close: 'M6 6l12 12M6 18L18 6',
  down: 'M5 9l7 7 7-7',
  more: 'M5 12h.1m7 0h.1m7 0h.1',
  layout:
    'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm2 4h8v7H8zM8 17h8',
  bookmark: 'M6 3h12q1 0 1 1v17l-7-5-7 5V4q0-1 1-1Z',
  palette:
    'M12 22C6 22 2 18 2 12a10 10 0 1 1 20 0q0 4-5 4h-3c-4 0 2 6-2 6ZM7 12h.5M10 7h.5M16 8h.5',
  pack: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9c0-5 8-4 6 0-1 2-3 1-3 4m0 4h.1',
  search: 'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
  sort: 'M3 6h14M3 12h10M3 18h6m9-8v11m-3-3 3 3 3-3',
  heart: 'M12 21 3.8 13.1C-2.2 6.8 6-1 12 5.9 18-1 26.2 6.8 20.2 13.1Z',
  download: 'M12 2v13m-5-5 5 5 5-5M3 15v5q0 1 1 1h16q1 0 1-1v-5',
  toggle: 'M6 3l15 9-15 9Z',
  previous: 'M5 5v14M19 5 7 12l12 7Z',
  next: 'M19 5v14M5 5l12 7-12 7Z',
  shuffle: 'M3 6h3c6 0 6 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',
  repeat: 'M17 2l4 4-4 4M21 6H7q-4 0-4 5m4 11-4-4 4-4m-4 4h14q4 0 4-5',
  queue: 'M3 6h17M3 12h10M3 18h10M17 12l5 3-5 3Z',
  output: 'M3 13V5h18v12h-8M3 17a4 4 0 0 1 4 4M3 21h.1M3 13q8 0 8 8',
  lyrics: 'M4 4h16v13H9l-5 4zM8 9h8M8 13h5',
};
export function icon(id) {
  return (
    '<svg viewBox="0 0 24 24" aria-hidden="true" fill="' +
    (['previous', 'next', 'toggle', 'play', 'pause'].includes(id) ? 'currentColor' : 'none') +
    '" stroke="currentColor" stroke-width="' +
    (id === 'more' ? 4 : 1.8) +
    '" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    (paths[id] || paths.more) +
    '"/></svg>'
  );
}
export const escape = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
export const tracks = {
  ember: ['Solar Tide', 'Mira Vale'],
  blue: ['North Star', 'Tidal Arc'],
  green: ['Evergreen', 'Kiri & Co.'],
  bloom: ['Petal Talk', 'Amélie Sun'],
  amber: ['Rewind', 'Eastside Trio'],
  night: ['Moonlit', 'Harbor Club'],
};
// Keep CSS pixels, rem lengths and container queries in the same logical
// viewport as the app. The outer grid remains in browser pixels for dragging.
const screens =
  typeof ResizeObserver === 'undefined'
    ? null
    : new ResizeObserver((entries) => {
        for (const {
          target,
          contentRect: { width, height },
        } of entries) {
          if (!width || !height) continue;
          const display = target.closest('.device,.player');
          const tablet =
            display?.dataset.phone?.startsWith('tablet') ||
            display?.parentElement.dataset.target?.startsWith('tablet');
          const tv =
            display?.dataset.phone === 'tv' || display?.parentElement.dataset.target === 'tv';
          const scale = Math.min(width, height) / (tv ? 960 : tablet ? 720 : 360);
          target.style.setProperty('--screen-scale', scale);
          target.style.setProperty('--app-viewport-height', height / scale + 'px');
        }
      });
export function observeScreen(el) {
  screens?.observe(el);
}
if (typeof customElements !== 'undefined')
  customElements.define(
    'oh-screen',
    class extends HTMLElement {
      connectedCallback() {
        observeScreen(this);
      }
      disconnectedCallback() {
        screens?.unobserve(this);
      }
    },
  );
export function cells(layout, cover, wide = false, playing = false) {
  const options = layout.appearance;
  if (options) validateAppearance(layout, options);
  const [title, artist] = tracks[cover];
  const track = { title, artist, album: 'Open Roads' };
  const [first, ...others] = Object.entries(tracks)
    .filter(([key]) => key !== cover)
    .map(([, entry]) => entry);
  const queue = [first, tracks[cover], ...others.slice(0, 2)];
  const art = layout.sections.find((s) => s.id === 'player-artwork');
  return layout.sections
    .map((tile) => {
      const { x, y, w, h } = tile.grid;
      const backdrop = tile === art && tile.artworkBehind;
      const html = renderTile({ tile, art, cover, wide, track, queue, playing });
      let classes = backdrop ? ' backdrop' : '';
      let style = '';
      if (tile === art && options?.deckColor) {
        classes += ' custom-deck';
        style += '--deck-color:' + options.deckColor + ';';
      }
      if (tile === art && options?.tapeColor) {
        classes += ' custom-tape';
        style += '--tape-color:' + options.tapeColor + ';';
      }
      if (tile.id === 'player-volume' && options?.knobOnly) classes += ' knob-only';
      return `<div class="tile${classes}" style="${style}grid-area:${[y + 1, x + 1, y + h + 1, x + w + 1].join('/')}">${html}</div>`;
    })
    .join('');
}
export function themeStyle(theme) {
  const colors = theme?.colors;
  return colors
    ? '--bg:' +
        colors.bg +
        ';--accent:' +
        colors.accent +
        ';--fg:' +
        colors.text +
        ';--surface:' +
        colors.surface +
        ';--raised:' +
        colors.raised +
        ';--muted:' +
        colors.muted +
        ';--line:' +
        colors.line +
        ';--radius:' +
        theme.corners +
        'px;--gap:' +
        theme.spacing +
        'px' +
        ';font-family:' +
        (theme.typeface === 'serif' ? 'Georgia,serif' : 'system-ui')
    : '--bg:#090e0b;--fg:#f3f5ef;--accent:#b8ef64';
}
export function playerAppearance(layout, theme, cover, background = 'off') {
  let finish = layout?.sections.find((s) => s.id === 'player-artwork')?.playerFinish ?? 'theme';
  if (finish === 'theme' && background !== 'off') finish = background;
  const palette = {
    graphite: ['#292f33', '#f3f4f5', '#e3eef1'],
    silver: ['#9ca9ac', '#141d23', '#1d313b'],
    walnut: ['#412a1f', '#fff1e0', '#ffdcaa'],
    frosted: ['#14161b', '#ffffff', '#ffffff'],
    colors: {
      ember: ['#211416', '#fff', '#ff9b73'],
      blue: ['#101d33', '#fff', '#9ec9ff'],
      bloom: ['#fff0e8', '#441124', '#a32548'],
      green: ['#11221b', '#fff', '#daef9e'],
      amber: ['#211710', '#fff', '#ffba6e'],
      night: ['#1e1631', '#fff', '#e3baf6'],
    }[cover],
  }[finish];
  let style = themeStyle(theme);
  if (palette) style += `;--bg:${palette[0]};--fg:${palette[1]};--accent:${palette[2]}`;
  if (palette)
    style +=
      ';--muted:' +
      ({ silver: '#273740', graphite: '#d0d8db', walnut: '#ead3ba' }[finish] ?? palette[1]);
  if (finish === 'frosted') style += `;--cover:url(art/${cover}.svg)`;
  return { style, finish };
}
export function preview(cover, { theme, layout, wide, target = '' }) {
  const colors = theme?.colors;
  const { style, finish } = playerAppearance(layout, theme, cover);
  const inner = layout
    ? '<oh-screen class="canvas fixed-grid">' + cells(layout, cover, wide) + '</oh-screen>'
    : '<div class="library"><strong>Library</strong><img alt="" src="art/' +
      cover +
      '.svg"><b>' +
      tracks[cover][0] +
      '</b><span style="color:' +
      colors.muted +
      '">' +
      tracks[cover][1] +
      '</span><div style="background:' +
      colors.accent +
      ';color:' +
      colors['on-accent'] +
      ';border-radius:' +
      theme.corners / 4 +
      'cqw">▶　Play album</div><small>01　Distant light</small><small>02　Northbound</small></div>';
  return (
    '<div aria-hidden="true" class="stage ' +
    cover +
    (wide ? ' wide-stage' : '') +
    '" data-target="' +
    escape(target) +
    '" style="--image:url(art/' +
    cover +
    '.svg)"><div class="player" data-player-finish="' +
    finish +
    '" style="' +
    style +
    '">' +
    inner +
    '</div></div>'
  );
}
