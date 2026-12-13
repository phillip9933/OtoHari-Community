import { targets, resolve } from './variants.js';

export const styles = ['Standard', 'Cassette', 'Record', 'CD'];
export function playerStyle(layout) {
  const artwork = layout.sections.find((section) => section.id === 'player-artwork');
  switch (artwork?.artworkStyle) {
    case 'cassette':
      return 'Cassette';
    case 'record':
    case 'turntable':
      return 'Record';
    case 'cd':
      return 'CD';
    default:
      return 'Standard';
  }
}

// A design can look different on each device. Keep the first matching preview
// for each style so a mixed submission still appears only once in the grid.
export function styleTargets(layouts, device, exact) {
  const matches = new Map();
  if (device !== 'all') {
    const source = resolve(layouts, device, exact);
    if (source) matches.set(playerStyle(layouts[source]), device);
  } else {
    for (const key of targets) {
      if (!layouts[key]) continue;
      const style = playerStyle(layouts[key]);
      if (!matches.has(style)) matches.set(style, key);
    }
  }
  return matches;
}
