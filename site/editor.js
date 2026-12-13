import { validateLayout, validateAppearance, backdrop } from './validate.js';

export const parts = {
  artwork: ['Artwork', 30, 20],
  close: ['Close player', 4, 4],
  volume: ['Volume', 9, 4],
  heading: ['Player heading', 18, 4],
  title: ['Track title', 22, 3],
  artist: ['Artist', 22, 2],
  album: ['Album', 20, 2],
  text: ['Custom text', 22, 3],
  favorite: ['Favorite', 5, 4],
  timeline: ['Timeline', 26, 4],
  seek: ['Seek bar', 26, 2],
  elapsed: ['Elapsed time', 6, 2],
  remaining: ['Time left', 6, 2],
  duration: ['Duration', 6, 2],
  shuffle: ['Shuffle'],
  previous: ['Previous'],
  toggle: ['Play / pause', 6, 6],
  next: ['Next'],
  repeat: ['Repeat'],
  lyrics: ['Lyrics'],
  queue: ['Queue'],
  output: ['Audio output'],
  more: ['More actions'],
  rating: ['Rating', 18, 3],
  download: ['Download'],
  playlist: ['Add to playlist'],
  sleep: ['Sleep timer'],
  levels: ['Visualizer'],
  play: ['Play'],
  pause: ['Pause'],
  'track-radio': ['Track radio'],
  quality: ['Audio quality', 12, 4],
  settings: ['Player settings'],
  transport: ['Playback controls', 30, 6],
  modes: ['Playback modes', 30, 6],
  'queue-panel': ['Queue panel', 11, 32],
  'up-next': ['Up next', 26, 8],
};
export const blank = () => ({ format: 'droppedneedle-player-layout', version: 3, sections: [] });
export const part = (id) => id.slice(7).replace(/^text-\d+$/, 'text');
export const label = (id) => parts[part(id)]?.[0] || id.slice(7);
export const fits = (sections, box, ignore) => {
  const { x, y, w, h } = box;
  return (
    [x, y, w, h].every(Number.isInteger) &&
    x >= 0 &&
    y >= 0 &&
    w > 0 &&
    h > 0 &&
    x + w <= 30 &&
    y + h <= 40 &&
    (sections.some((s) => s.id === ignore && backdrop(s)) ||
      !sections.some((s) => {
        const g = s.grid;
        return (
          s.id !== ignore &&
          !backdrop(s) &&
          x < g.x + g.w &&
          x + w > g.x &&
          y < g.y + g.h &&
          y + h > g.y
        );
      }))
  );
};
export function newTile(sections, key) {
  const [, width = 5, height = 4] = parts[key];
  let id = 'player-' + key;
  if (key === 'text')
    for (let n = 2; sections.some((s) => s.id === id); n++) id = 'player-text-' + n;
  if (sections.some((s) => s.id === id)) return;
  const minW = Math.min(width, 4),
    minH = Math.min(height, 2);
  for (const [w, h] of [
    [width, height],
    [Math.max(minW, Math.ceil(width / 2)), height],
    [minW, minH],
    [2, 2],
    [1, 1],
  ]) {
    for (let y = 0; y <= 40 - h; y++)
      for (let x = 0; x <= 30 - w; x++) {
        const grid = { x, y, w, h };
        if (fits(sections, grid))
          return {
            id,
            title: '',
            preview: true,
            grid,
            ...(key === 'seek' ? { showDuration: false, showElapsed: false } : {}),
            ...(key === 'text' ? { template: '{artist} · {album}' } : {}),
          };
      }
  }
}
export function encode(layout) {
  const { appearance, ...appLayout } = layout;
  validateLayout(appLayout);
  if (appearance !== undefined) validateAppearance(appLayout, appearance);
  const json = JSON.stringify(appLayout);
  if (new TextEncoder().encode(json).length > 65536)
    throw new Error('This layout is over 64 KiB. Remove a few items or shorten the text.');
  return json;
}
export function changeBox(box, dx, dy, handle) {
  const { x, y, w, h } = box;
  const clamp = (v, min, max) => Math.max(min, Math.min(v, max));
  if (!handle) return { ...box, x: clamp(x + dx, 0, 30 - w), y: clamp(y + dy, 0, 40 - h) };
  const left = handle.includes('w') ? clamp(x + dx, 0, x + w - 1) : x;
  const top = handle.includes('n') ? clamp(y + dy, 0, y + h - 1) : y;
  const right = handle.includes('e') ? clamp(x + w + dx, x + 1, 30) : x + w;
  const bottom = handle.includes('s') ? clamp(y + h + dy, y + 1, 40) : y + h;
  return { x: left, y: top, w: right - left, h: bottom - top };
}
