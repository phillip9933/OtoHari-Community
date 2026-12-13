const paths = {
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
    (['previous', 'next', 'toggle'].includes(id) ? 'currentColor' : 'none') +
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
function artwork(s, cover) {
  const img = '<img alt="" src="art/' + cover + '.svg">';
  const style = s.artworkStyle;
  if (!style || style === 'cover') return img;
  const [track, artist] = tracks[cover];
  const label = `<span class="print">${track}<br>${artist}</span>`;
  if (style === 'cassette')
    return `<div class="machine tape ${s.cassetteDesign || 'original'} ${s.mediaOrientation || 'horizontal'}">
    <div class="tape-shell">${s.mediaLabel === 'track' ? label : img}<div class="reels"><i></i><i></i></div></div></div>`;
  if (style === 'cd')
    return `<div class="machine disc ${s.cdDesign || 'clear'}"><div class="platter">${img}${s.mediaLabel === 'track' ? label : ''}</div></div>`;
  return `<div class="machine record ${s.deckDesign || 'classic'}"><div class="platter">${img}</div><i class="arm"></i></div>`;
}
export function cell(s, cover) {
  const { x, y, w, h } = s.grid;
  let id = s.id.slice(7),
    content = '',
    cls = '';
  const [track, artist] = tracks[cover];
  if (id === 'artwork') {
    content = artwork(s, cover);
    cls =
      (s.artworkBehind ? 'backdrop ' : '') +
      (s.artworkStyle && s.artworkStyle !== 'cover'
        ? 'hardware finish-' + (s.artworkFinish || 'theme')
        : '');
  } else if (id === 'volume')
    content = s.rotary ? '<span class="knob"></span>' : '<div class="volume-bar"></div>';
  else if (['elapsed', 'duration', 'remaining'].includes(id))
    content =
      '<small>' + { elapsed: '1:16', duration: '3:31', remaining: '−2:15' }[id] + '</small>';
  else if (id === 'title' || id === 'artist') {
    content = id === 'title' ? '<b>' + track + '</b>' : '<small>' + artist + '</small>';
    cls = s.align === 'end' ? 'right-text' : s.align === 'center' ? '' : 'left';
  } else if (id === 'timeline' || id === 'seek') {
    cls = 'bar-' + (s.seekStyle || 'standard');
    content =
      s.seekStyle === 'waveform'
        ? '<div class="wave">' +
          Array.from(
            { length: 38 },
            (_, i) =>
              '<i style="height:' +
              Math.round(22 + 74 * Math.abs(Math.sin(i * 3.9) * Math.cos(i * 0.13))) +
              '%"></i>',
          ).join('') +
          '</div>'
        : '<div class="seek"></div>';
  } else if (id === 'rating') content = '★★★★☆';
  else if (id === 'up-next') {
    cls = 'up-next';
    content = 'UP NEXT<br>02　 Breakwater<br>03　 Low Sun<br>04　 Pale Blue';
  } else if (id.startsWith('slot-')) content = '';
  else {
    if (id === 'close') id = 'down';
    if (id === 'favorite') id = 'heart';
    cls = id === 'toggle' ? 'play' : id;
    content = Object.hasOwn(paths, id)
      ? icon(id)
      : '<small>' + escape(s.labelName || s.title || id) + '</small>';
  }
  if (s.infoStyle) cls += ' info-' + s.infoStyle;
  let style = '';
  if (s.buttonStyle && s.buttonStyle !== 'outline') {
    cls += ' physical key-' + s.buttonStyle;
    style =
      '--face:' +
      (s.buttonColor || (s.buttonFinish === 'silver' ? '#b9c7cc' : '#161c23')) +
      ';--mark:' +
      (s.buttonIconColor ||
        (s.buttonFinish === 'silver' && !s.buttonColor ? '#172328' : '#f9faf1')) +
      ';';
  }
  return (
    '<div class="' +
    cls +
    '" style="' +
    style +
    'grid-area:' +
    [y + 1, x + 1, y + 1 + h, x + 1 + w].join('/') +
    '">' +
    content +
    '</div>'
  );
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
        ';font-family:' +
        (theme.typeface === 'serif' ? 'Georgia,serif' : 'system-ui')
    : '--bg:#090e0b;--fg:#f3f5ef;--accent:#b8ef64';
}
export function preview(cover, { theme, layout }) {
  const colors = theme?.colors;
  const style = themeStyle(theme);
  const inner = layout
    ? '<div class="canvas">' + layout.sections.map((s) => cell(s, cover)).join('') + '</div>'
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
    '" style="--image:url(art/' +
    cover +
    '.svg)"><div class="player" style="' +
    style +
    '">' +
    inner +
    '</div></div>'
  );
}
