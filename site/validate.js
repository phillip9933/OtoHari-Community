function assert(condition, message = 'Invalid design data') {
  if (!condition) throw new Error(message);
}

const fields = (s) => s.split(' ');
const options = {
  iconMode: 'fixed fill',
  labelPosition: 'above below',
  seekStyle: 'standard animated waveform fader meter glow lcd',
  artworkStyle: 'cover cassette turntable record cd',
  artworkFinish: 'theme graphite silver walnut ivory cobalt berry',
  playerFinish: 'theme frosted graphite silver walnut',
  mediaLabel: 'artwork track',
  mediaOrientation: 'horizontal vertical',
  textOrientation: 'horizontal vertical',
  buttonOrientation: 'horizontal vertical',
  cassetteDesign: 'original portable deck',
  cdDesign: 'clear portable',
  deckDesign: 'classic listening-room halo',
  armDesign: 'classic listening-room',
  recordCoverage: 'label full',
  knobStyle: 'listening-room',
  controlColorMode: 'theme custom',
  buttonStyle:
    'outline deck round rocker square bar piano lit keycap glass glass-round recessed push',
  buttonFinish: 'silver graphite bronze gold black piano-black',
  buttonHaptics: 'soft firm off',
  infoStyle: 'plain display engraved label sleeve',
  lyricsMode: 'artwork sheet',
  align: 'start center end',
  vAlign: 'start center end',
  textSize: 'small normal large',
  placement: 'header header-start header-end hidden',
  icon: 'default none play circle-play square-play skip-back skip-forward rewind fast-forward shuffle repeat heart star disc music user-round album type list plus download settings cast chevron-down volume',
};
export const playerIcons = fields(options.icon);
const ranges = {
  width: [1, 12],
  contentWidth: [20, 100],
  minHeight: [0, 640],
  gap: [0, 32],
  padding: [0, 32],
  iconSize: [12, 64],
  knobSize: [12, 512],
  faderOpacity: [0, 100],
  maxLines: [0, 8],
};
const booleans = fields(
  'spinArtwork artworkBehind rotary stack showElapsed showDuration showRemaining sameRow showLabel reserveLines preview',
);
const navigation = fields('menu close settings queue output');
const ids = [
  ...navigation,
  ...fields(
    'volume queue-panel track-radio play pause artwork track timeline transport modes lyrics more up-next heading sleep favorite playlist download rating quality seek levels title artist album elapsed duration remaining previous toggle next repeat shuffle tools',
  ),
];
const hex = (c) => typeof c === 'string' && /^#[a-f0-9]{6}$/i.test(c);
const colorKeys = fields('buttonColor buttonIconColor controlFaceColor controlIndicatorColor');
export const backdrop = (s) => s.id === 'player-artwork' && s.artworkBehind === true;
const allowed = [
  ...colorKeys,
  'recordSpeed',
  ...Object.keys(options),
  ...Object.keys(ranges),
  ...booleans,
  ...fields('grid id title template labelName'),
];
const record = (x) => x && typeof x === 'object' && !Array.isArray(x);
const only = (o, keys) =>
  assert(
    record(o) && Object.keys(o).every((k) => keys.includes(k)),
    'Unknown field or invalid object',
  );
const string = (s, n) => typeof s === 'string' && s.length <= n;
const integer = (x, min, max) => Number.isInteger(x) && x >= min && x <= max;

// Optional builder metadata lives outside the app's strict v3 layout.
export function applicableAppearance({ sections }, options = {}) {
  const style = sections.find((s) => s.id === 'player-artwork')?.artworkStyle;
  const result = {};
  if (['cassette', 'cd'].includes(style) && options.deckColor) result.deckColor = options.deckColor;
  if (style === 'cassette' && options.tapeColor) result.tapeColor = options.tapeColor;
  if (options.knobOnly && sections.some((s) => s.id === 'player-volume' && s.rotary))
    result.knobOnly = true;
  return result;
}
function checkOptions(options) {
  only(options, fields('deckColor tapeColor knobOnly'));
  assert(Object.keys(options).length, 'Missing appearance options');
  for (const [key, value] of Object.entries(options))
    assert(key === 'knobOnly' ? value === true : hex(value), 'Invalid ' + key);
}
export function validateAppearance(layout, options) {
  checkOptions(options);
  assert(
    Object.keys(applicableAppearance(layout, options)).length === Object.keys(options).length,
    'Appearance does not match the player elements',
  );
}
export function validateAppearanceMap(map) {
  assert(record(map) && Object.keys(map).length, 'Invalid device appearance');
  for (const options of Object.values(map)) checkOptions(options);
}

export function validateLayout(data) {
  only(data, fields('format version sections'));
  assert(
    data.format === 'droppedneedle-player-layout' && data.version === 3,
    'Export a version 3 player layout',
  );
  assert(Array.isArray(data.sections) && data.sections.length, 'Missing player sections');
  const seen = new Set(),
    cells = new Set();
  for (const s of data.sections) {
    only(s, allowed);
    assert(string(s.id, 64) && s.id.startsWith('player-'));
    const id = s.id.slice(7);
    const custom = /^text(?:-(?:[2-9]|[1-9]\d+))?$/.test(id);
    assert(
      !seen.has(id) && (ids.includes(id) || custom || /^slot-[1-9]\d*$/.test(id)),
      'Unknown or duplicate player section',
    );
    seen.add(id);
    assert(string(s.title, 64) && typeof s.preview === 'boolean');
    if ('template' in s) assert(custom && string(s.template, 512));
    if ('labelName' in s) assert(string(s.labelName, 64));
    if ('placement' in s && s.placement !== 'header') assert(navigation.includes(id));
    for (const k of colorKeys) if (k in s) assert(hex(s[k]), k);
    if ('recordSpeed' in s)
      assert(
        ['lp', 'single', 'ludicrous'].includes(s.recordSpeed) ||
          (Number.isFinite(s.recordSpeed) && s.recordSpeed >= 5 && s.recordSpeed <= 45),
        'recordSpeed',
      );
    for (const k of booleans) if (k in s) assert(typeof s[k] === 'boolean', k);
    for (const [k, v] of Object.entries(options)) if (k in s) assert(fields(v).includes(s[k]), k);
    for (const [k, [min, max]] of Object.entries(ranges))
      if (k in s)
        assert(
          integer(s[k], min, max) ||
            (k === 'padding' && Number.isFinite(s[k]) && s[k] >= min && s[k] <= max),
          k,
        );
    only(s.grid, fields('x y w h'));
    const { x, y, w, h } = s.grid;
    assert(
      integer(w, 1, 30) && integer(h, 1, 40) && integer(x, 0, 30 - w) && integer(y, 0, 40 - h),
      'Outside grid',
    );
    if (backdrop(s)) continue;
    for (let col = x; col < x + w; col++)
      for (let row = y; row < y + h; row++) {
        const index = row * 30 + col;
        assert(!cells.has(index), 'Overlapping player sections');
        cells.add(index);
      }
  }
}
export function validateTheme(t) {
  only(t, fields('version name colors corners spacing typeface base roles'));
  assert(t.version === 1 && string(t.name, 40) && t.name.trim(), 'Invalid theme name or version');
  assert(
    integer(t.corners, 0, 24) &&
      integer(t.spacing, 8, 24) &&
      fields('sans serif system').includes(t.typeface),
  );
  if ('base' in t) assert(fields('light dark midnight').includes(t.base));
  const colors = fields('bg surface raised text muted accent on-accent line');
  only(t.colors, colors);
  assert(
    colors.every((k) => hex(t.colors[k])),
    'Expected eight hex colors',
  );
  if ('roles' in t) {
    only(
      t.roles,
      fields(
        '--dn-title --dn-action --dn-action-content --dn-action-edge --dn-focus --dn-edge --color-info --color-info-content --color-success --color-success-content --color-warning --color-warning-content --color-error --color-error-content',
      ),
    );
    assert(Object.values(t.roles).every(hex), 'Invalid role color');
  }
}
export function parseFile(type, bytes) {
  assert(bytes.length <= (type === 'layout' ? 65536 : 4096), 'File exceeds size limit');
  const value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  if (type === 'layout') validateLayout(value);
  else validateTheme(value);
  return value;
}
export const covers = fields('ember blue bloom green amber night');
export function validateMetadata(d) {
  only(d, fields('name author description cover tags versions ownerId orientation'));
  for (const [k, n] of Object.entries({ name: 60, author: 40, description: 320 }))
    assert(string(d[k], n) && d[k].trim(), k);
  assert(covers.includes(d.cover));
  assert(
    Array.isArray(d.tags) && d.tags.length <= 6 && d.tags.every((t) => string(t, 25) && t.trim()),
  );
  if ('orientation' in d)
    assert(['portrait', 'landscape'].includes(d.orientation), 'Invalid layout orientation');
  if ('ownerId' in d) assert(Number.isSafeInteger(d.ownerId) && d.ownerId > 0);
  assert(Array.isArray(d.versions) && d.versions.length);
  d.versions.forEach((v, i) => {
    only(v, fields('version date notes appearance'));
    if ('appearance' in v) validateAppearanceMap(v.appearance);
    assert(
      v.version === i + 1 &&
        string(v.notes, 300) &&
        v.notes.trim() &&
        /^\d{4}-\d\d-\d\d$/.test(v.date),
    );
    assert(new Date(v.date).toISOString().startsWith(v.date));
  });
}
