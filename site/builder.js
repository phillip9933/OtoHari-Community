import { repo } from './community.js';
import { showTransfer } from './transfer.js';
import { projects } from './projects.js';
import { cell, samples, themeStyle, escape, icon, tracks } from './preview.js';
import { blank, part, label, parts, fits, newTile, changeBox, encode } from './editor.js';
import { covers, validateTheme, parseFile } from './validate.js';

const $ = (s) => document.querySelector(s);
const canvas = $('.canvas'),
  device = $('.device'),
  modal = $('dialog'),
  inspector = $('#inspector');
const storageKey = 'otohari.builder.v3';
const textParts = ['title', 'artist', 'album', 'text', 'heading'];
const bars = ['timeline', 'seek'];
const history = [],
  future = [];
const templates = new Map(),
  themes = new Map();
let project = null,
  wide = false;
let layout = blank(),
  selected = '',
  cover = 'ember',
  preview = false,
  drag = null,
  timeout;
const current = () => layout.sections.find((s) => s.id === selected);
const glyph = (key) =>
  icon(
    {
      favorite: 'heart',
      album: 'artwork',
      heading: 'title',
      'queue-panel': 'queue',
      transport: 'toggle',
      modes: 'repeat',
      quality: 'levels',
      play: 'toggle',
      text: 'title',
      seek: 'timeline',
      'up-next': 'queue',
      elapsed: 'timeline',
      remaining: 'timeline',
      duration: 'timeline',
    }[key] || key,
  );
for (const el of document.querySelectorAll('[data-icon]')) el.outerHTML = icon(el.dataset.icon);
function message(text) {
  clearTimeout(timeout);
  $('#message').textContent = text;
  if (text) timeout = setTimeout(() => ($('#message').textContent = ''), 4200);
}
function persist() {
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        layout,
        cover,
        project,
        wide,
        phone: $('#phone').value,
        theme: $('#theme').value,
        revision: 2,
      }),
    );
    $('#saveStatus').textContent = project
      ? 'Working draft · ' + project.name
      : 'Draft saved in this browser';
  } catch {
    $('#saveStatus').textContent = 'Storage unavailable · export to save';
  }
}
function snapshot() {
  return { layout, selected, cover, project, wide, theme: $('#theme').value };
}
function restore(state) {
  wide = state.wide === true;
  layout = state.layout;
  project = state.project || null;
  $('#theme').value = themes.has(state.theme) ? state.theme : 'dark';
  selected = state.selected;
  cover = state.cover;
  persist();
  render();
}
function commit(
  next,
  id = selected,
  sample = cover,
  ref = project,
  theme = $('#theme').value,
  landscape = wide,
) {
  try {
    if (next.sections.length) encode(next);
  } catch (error) {
    message(error.message);
    render();
    return false;
  }
  history.push(snapshot());
  if (history.length > 80) history.shift();
  future.length = 0;
  message('');
  restore({ layout: next, selected: id, cover: sample, project: ref, theme, wide: landscape });
  return true;
}
function travel(from, to) {
  if (!from.length || drag) return;
  to.push(snapshot());
  message('');
  restore(from.pop());
}
function patch(changes) {
  if (!current()) return;
  if (changes.grid && !fits(layout.sections, changes.grid, selected)) {
    message('Choose an empty space inside the grid.');
    render();
    return;
  }
  commit({
    ...layout,
    sections: layout.sections.map((s) => (s.id === selected ? { ...s, ...changes } : s)),
  });
}
function loadLayout(data, sample, ref = null, theme, landscape = wide) {
  const id = data.sections.find((s) => s.id === 'player-title')?.id || data.sections[0]?.id || '';
  commit(data, id, sample, ref, theme, landscape);
}
function remove() {
  const sections = layout.sections.filter((s) => s.id !== selected);
  commit({ ...layout, sections }, sections[0]?.id || '');
}
function show(html) {
  $('#modal').innerHTML = html;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function add() {
  const buttons = Object.entries(parts).map(([key, [name]]) => {
    const used = key !== 'text' && layout.sections.some((s) => s.id === 'player-' + key);
    return (
      '<button class="libraryBtn" data-key="' +
      key +
      '" ' +
      (used ? 'disabled' : '') +
      '>' +
      glyph(key) +
      name +
      (used ? '<small>Added</small>' : '') +
      '</button>'
    );
  });
  show(
    '<h2 id="modalHeading">Add an element</h2><div class="picker">' + buttons.join('') + '</div>',
  );
}
$('#modal').onclick = (e) => {
  const key = e.target.closest('[data-key]')?.dataset.key;
  if (!key) return;
  modal.close();
  const s = newTile(layout.sections, key);
  if (!s) {
    message('Make space by shrinking or removing another element.');
    return;
  }
  if (commit({ ...layout, sections: [...layout.sections, s] }, s.id)) {
    canvas.focus({ preventScroll: true });
    if (s.grid.w < 3 || s.grid.h < 2) message('Placed in a small gap. Drag or resize to fit.');
  }
};
$('#close').onclick = () => modal.close();
modal.onclick = (e) => {
  if (e.target === modal) modal.close();
};
$('#add').onclick = add;
$('#undo').onclick = () => travel(history, future);
$('#redo').onclick = () => travel(future, history);
$('#grid').onclick = () => $('#grid').setAttribute('aria-pressed', canvas.classList.toggle('grid'));
function togglePreview() {
  preview = !preview;
  document.body.classList.toggle('playback', preview);
  for (const el of [$('.left'), inspector]) el.inert = preview;
  $('#preview').setAttribute('aria-pressed', preview);
  $('#preview').innerHTML =
    icon(preview ? 'layout' : 'eye') + (preview ? 'Edit layout' : 'Preview');
  canvas.classList.toggle('grid', !preview && $('#grid').getAttribute('aria-pressed') === 'true');
  $('#grid').disabled = preview;
  render();
}
$('#preview').onclick = togglePreview;
function orient(next) {
  if (next === wide || drag) return;
  // A pristine built-in can switch to its native companion. Preserve custom grids verbatim.
  const stock =
    !project &&
    [...templates.values()].find(
      (t) => t.builtIn && t.wide === wide && JSON.stringify(t.layout) === JSON.stringify(layout),
    );
  const target = stock && (next ? stock.id + '-wide' : stock.id.replace(/-wide$/, ''));
  const pair =
    target &&
    [...templates.values()].findLast((t) => t.id === target && t.builtIn && t.wide === next);
  if (pair) loadLayout(pair.layout, cover, null, $('#theme').value, next);
  else if (
    commit(layout, selected, cover, project, $('#theme').value, next) &&
    layout.sections.length
  )
    message('Kept your grid. Choose a starting layout for a different arrangement.');
}
$('#landscape').onclick = () => orient(true);
$('#portrait').onclick = () => orient(false);
$('#qr').onclick = () => {
  show(
    '<h2 id="modalHeading">Send to phone</h2><div class="transfer"></div><div class="actions"><button id="qrFile" class="button">Export JSON</button></div>',
  );
  $('#qrFile').onclick = download;
  showTransfer($('.transfer'), layout, wide);
};
$('#preset').onchange = (e) => {
  const key = e.target.value;
  if (key === 'blank') loadLayout(blank(), cover);
  else if (templates.has(key)) {
    const t = templates.get(key);
    loadLayout(t.layout, t.cover, null, t.theme, t.wide);
  }
  e.target.value = '';
};
$('#import').disabled = true;
$('main').inert = true;
$('#import').onclick = () => $('#file').click();
$('#file').onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    if (file.size > 65536) throw Error('Choose a layout up to 64 KiB.');
    const data = parseFile('layout', new Uint8Array(await file.arrayBuffer()));
    const known = [...templates.values()].find(
      (t) => JSON.stringify(t.layout) === JSON.stringify(data),
    );
    loadLayout(
      data,
      cover,
      null,
      undefined,
      known?.wide ?? (/-wide(?:-v[0-9]+-layout)?\.json$/i.test(file.name) || wide),
    );
    message('Imported layout. Undo to restore your last draft.');
  } catch (error) {
    message('Import failed. ' + error.message);
  }
};
function saveDialog() {
  if (!layout.sections.length) return;
  show(`<h2 id="modalHeading">Save layout</h2>
    <label for="projectName">Layout name</label>
    <input id="projectName" maxlength="60" placeholder="My player" value="${escape(project?.name || '')}">
    <p>Private to this browser. Export JSON to back up a copy or move it to another device.</p>
    <div class="actions">
      <button class="primary" id="saveHere">${project ? 'Update saved layout' : 'Save in browser'}</button>
      ${project ? '<button class="button" id="duplicate">Save a copy</button>' : ''}
      <button class="button" id="backup">Export JSON</button>
    </div><p role="alert"></p>`);
  const name = $('#projectName');
  function save(copy) {
    try {
      const saved = projects(localStorage).save(
        { name: name.value, layout, cover, wide, theme: $('#theme').value },
        copy ? null : project,
      );
      project = reference(saved);
      // Undo affects layout contents, never the version of a named save.
      for (const state of [...history, ...future]) {
        if (state.project?.id === project.id) state.project = project;
      }
      persist();
      modal.close();
      message('Saved “' + saved.name + '” in My layouts.');
    } catch (e) {
      $('#modal [role=alert]').textContent =
        e instanceof DOMException
          ? 'Browser storage is unavailable or full. Export JSON to keep a copy.'
          : e.message;
    }
  }
  $('#saveHere').onclick = () => save(false);
  if (project) $('#duplicate').onclick = () => save(true);
  $('#backup').onclick = download;
  name.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) save(false);
  };
  name.select();
}
function reference({ id, revision, name }) {
  return { id, revision, name };
}
function library() {
  let items;
  try {
    items = projects(localStorage).list();
  } catch {}
  show(`<h2 id="modalHeading">My layouts</h2><p>${!items ? 'Browser storage is unavailable. Export JSON to save your work.' : items.length ? 'These copies live in this browser. Opening one replaces the working draft. Undo restores it.' : 'Use Save to keep a named layout in this browser.'}</p>
    ${(items || [])
      .map(
        (item, i) => `<div class="project">
    <button data-open="${i}">${escape(item.name)}<small>${item.wide ? 'Landscape' : 'Portrait'} · ${new Date(item.updated).toLocaleString()} · Open</small></button>
    <button data-remove="${i}" aria-label="Delete ${escape(item.name)}">${icon('trash')}</button></div>`,
      )
      .join('')}
    <p role="alert"></p>`);
  for (const button of document.querySelectorAll('.project button'))
    button.onclick = () => {
      const { open, remove } = button.dataset;
      try {
        if (open !== undefined) {
          const item = projects(localStorage).get(items[open].id);
          modal.close();
          loadLayout(item.layout, item.cover, reference(item), item.theme, item.wide === true);
          message('Opened “' + item.name + '”. Undo to go back.');
        } else {
          const item = items[remove];
          if (!confirm('Delete “' + item.name + '” from My layouts?')) return;
          projects(localStorage).remove(item);
          for (const state of [...history, ...future])
            if (state.project?.id === item.id) state.project = null;
          if (item.id === project?.id) {
            project = null;
            persist();
          }
          library();
        }
      } catch (e) {
        $('#modal [role=alert]').textContent = e.message;
      }
    };
}
$('#save').onclick = saveDialog;
$('#projects').onclick = library;
$('#phone').onchange = () => {
  device.dataset.phone = $('#phone').value;
  persist();
};
$('#theme').onchange = () => {
  persist();
  render();
};

function download() {
  try {
    const url = URL.createObjectURL(new Blob([encode(layout)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    const name = project?.name.replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '');
    a.download = 'otohari-' + (name || 'player-layout') + (wide ? '-wide' : '') + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  } catch (error) {
    message(error.message);
  }
}
$('#export').onclick = download;
$('#share').onclick = () => {
  show(
    '<h2 id="modalHeading">Share your layout</h2><p>Copy your layout and paste it into Files on the GitHub form, or attach the exported JSON. Check custom text for personal information. Submissions are public and reviewed before publication.</p><div class="actions"><button class="primary" id="copyLayout">Copy layout</button><button class="button" id="saveFile">Export JSON</button><a id="submitLayout" target="_blank" rel="noopener">Open GitHub form ↗</a></div><p>Updating a published design? Use the edit link on its gallery page with the same GitHub account.</p>',
  );
  const form = $('#submitLayout');
  const url = new URL(repo + '/issues/new?template=design.yml');
  url.searchParams.set('orientation', wide ? 'Landscape' : 'Portrait');
  form.href = url.href;
  $('#saveFile').onclick = download;
  $('#copyLayout').onclick = async (e) => {
    try {
      await navigator.clipboard.writeText(encode(layout));
      e.target.textContent = 'Copied · paste in Files';
    } catch {
      e.target.textContent = 'Copy unavailable · use Export JSON';
    }
  };
};
function paintTile(el, s) {
  const unit = wide ? 'cqh' : 'cqw';
  const key = part(s.id);
  el.dataset.id = s.id;
  el.title = preview ? '' : label(s.id);
  if (s.padding !== undefined) el.style.padding = s.padding / 3.6 + unit;
  el.style.justifyContent = s.align || (textParts.includes(key) ? 'start' : 'center');
  el.style.alignItems = s.vAlign || 'center';
  if (textParts.includes(key) || Object.hasOwn(samples, key)) {
    const node = el.firstElementChild;
    node.style.fontSize =
      (key === 'title' ? 6.8 : 4.8) * ({ small: 0.8, normal: 1, large: 1.2 }[s.textSize] || 1) +
      unit;
    if (s.maxLines !== 1) {
      Object.assign(node.style, {
        whiteSpace: 'normal',
        display: '-webkit-box',
        webkitLineClamp: s.maxLines || 'unset',
        webkitBoxOrient: 'vertical',
        textAlign: s.align || 'start',
      });
    }
  } else if (bars.includes(key)) {
    el.style.flexDirection = 'column';
    el.style.alignItems = 'stretch';
    el.style.justifyContent = s.vAlign || 'center';
    if (s.seekStyle === 'animated')
      el.innerHTML =
        '<div class="animated"><svg viewBox="0 0 100 12" preserveAspectRatio="none"><path d="M-20 6' +
        'q5 -9 10 0t10 0'.repeat(6) +
        '" stroke="currentColor" fill="none" stroke-width="2"/></svg></div>';
    const times = [
      (s.showElapsed ?? true) ? samples.elapsed : '',
      (s.showDuration ?? true) ? samples.duration : '',
      s.showRemaining ? samples.remaining : '',
    ].filter(Boolean);
    if (times.length)
      el.insertAdjacentHTML(
        'beforeend',
        '<span class="times">' + times.map((t) => '<span>' + t + '</span>').join('') + '</span>',
      );
  } else if (key === 'rating') {
    el.style.fontSize = (s.iconSize ?? 22) / 3.6 + unit;
    el.style.color = 'var(--accent)';
  } else if (el.querySelector('svg')) {
    el.style.setProperty(
      '--iconSize',
      s.iconMode === 'fill' ? '100%' : (s.iconSize ?? (key === 'toggle' ? 34 : 22)) / 3.6 + unit,
    );
    if (s.showLabel) {
      el.style.flexDirection = s.labelPosition === 'above' ? 'column-reverse' : 'column';
      el.insertAdjacentHTML(
        'beforeend',
        '<small>' + escape(s.labelName || label(s.id)) + '</small>',
      );
    }
  }
}
function highlight() {
  for (const el of canvas.children) {
    const active = el.dataset.id === selected && !preview;
    el.classList.toggle('selected', active);
    for (const handle of el.querySelectorAll('.handle')) handle.remove();
    if (active)
      for (const corner of ['nw', 'ne', 'sw', 'se']) {
        el.insertAdjacentHTML(
          'beforeend',
          '<i class="handle ' + corner + '" data-corner="' + corner + '"></i>',
        );
      }
  }
  for (const b of $('#layers').children) b.setAttribute('aria-pressed', b.dataset.id === selected);
}
function choose(id) {
  selected = id;
  highlight();
  properties();
}
function render() {
  const sections = layout.sections;
  device.classList.toggle('wide', wide);
  $('#portrait').setAttribute('aria-pressed', !wide);
  $('#landscape').setAttribute('aria-pressed', wide);
  $('#qr').disabled = !sections.length;
  $('#count').textContent = sections.length;
  $('#save').disabled = $('#export').disabled = $('#share').disabled = !sections.length;
  $('#undo').disabled = !history.length;
  $('#redo').disabled = !future.length;
  if (!sections.length && preview) {
    togglePreview();
    return;
  }
  $('#preview').disabled = !sections.length;
  $('#layers').innerHTML = [...sections]
    .sort((a, b) => a.grid.y - b.grid.y || a.grid.x - b.grid.x)
    .map(
      (s) =>
        '<button data-id="' + s.id + '">' + glyph(part(s.id)) + escape(label(s.id)) + '</button>',
    )
    .join('');
  $('#covers').innerHTML = covers
    .map(
      (c) =>
        '<button data-cover="' +
        c +
        '" title="' +
        tracks[c][0] +
        '" aria-pressed="' +
        (cover === c) +
        '"><img src="art/' +
        c +
        '.svg" alt="' +
        tracks[c][0] +
        '"></button>',
    )
    .join('');

  device.style.cssText = themeStyle(themes.get($('#theme').value));
  device.dataset.phone = $('#phone').value;
  canvas.innerHTML = sections.map((s) => cell(s, cover)).join('');
  sections.forEach((s, i) => paintTile(canvas.children[i], s));
  if (!sections.length)
    canvas.innerHTML = '<button class="empty">' + icon('plus') + 'Add your first element</button>';
  choose(selected);
}
$('#layers').onclick = (e) => {
  const id = e.target.closest('button')?.dataset.id;
  if (id) {
    choose(id);
    canvas.focus({ preventScroll: true });
  }
};
$('#covers').onclick = (e) => {
  const sample = e.target.closest('button')?.dataset.cover;
  if (sample) {
    cover = sample;
    persist();
    render();
  }
};
function properties() {
  const s = current();
  if (!s) {
    inspector.innerHTML =
      '<p class="hint">Add an element or choose a starting layout to edit its properties.</p>';
    return;
  }
  const key = part(s.id),
    text = textParts.includes(key);
  const input = (field, name, min, max, value, cls = '') =>
    '<label class="' +
    cls +
    '">' +
    name +
    '<input data-field="' +
    field +
    '" type="number" min="' +
    min +
    '" max="' +
    max +
    '" value="' +
    value +
    '"></label>';
  const select = (field, name, items, fallback, cls = '') =>
    '<label class="' +
    cls +
    '">' +
    name +
    '<select data-field="' +
    field +
    '">' +
    items
      .map((item) => {
        const [value, label] = item.split('|');
        return (
          '<option value="' +
          value +
          '" ' +
          ((s[field] ?? fallback) === value ? 'selected' : '') +
          '>' +
          (label || value[0].toUpperCase() + value.slice(1)) +
          '</option>'
        );
      })
      .join('') +
    '</select></label>';
  const check = (field, name, fallback = false) =>
    '<label class="check full"><input type="checkbox" data-field="' +
    field +
    '" ' +
    ((s[field] ?? fallback) ? 'checked' : '') +
    '>' +
    name +
    '</label>';
  const string = (field, name, value, limit) =>
    '<label class="full">' +
    name +
    '<input type="text" data-field="' +
    field +
    '" maxlength="' +
    limit +
    '" value="' +
    escape(value) +
    '"></label>';
  const fields = [
    input('x', 'X', 0, 30 - s.grid.w, s.grid.x),
    input('y', 'Y', 0, 40 - s.grid.h, s.grid.y),
    input('w', 'Width', 1, 30 - s.grid.x, s.grid.w),
    input('h', 'Height', 1, 40 - s.grid.y, s.grid.h),
    select('align', 'Horizontal', ['start|Left', 'center', 'end|Right'], text ? 'start' : 'center'),
    select('vAlign', 'Vertical', ['start|Top', 'center', 'end|Bottom'], 'center'),
    input('padding', 'Padding (px)', 0, 32, s.padding ?? 0),
  ];
  if (text) {
    fields.push(
      select('textSize', 'Text size', ['small', 'normal', 'large'], 'normal'),
      input('maxLines', 'Max lines (0 for unlimited)', 0, 8, s.maxLines ?? 0, 'full'),
    );
    if (key === 'text')
      fields.push(
        string('template', 'Text template', s.template ?? '{title} · {artist}', 512),
        '<p class="hint full">Use {title}, {artist}, {album}, {position} or {count}.</p>',
      );
  } else if (key === 'artwork') {
    fields.push(
      select('artworkStyle', 'Artwork', ['cover', 'cassette', 'turntable', 'cd|CD'], 'cover'),
      check('artworkBehind', 'Behind controls'),
    );
    if (s.artworkStyle && s.artworkStyle !== 'cover') {
      fields.push(
        select(
          'artworkFinish',
          'Finish',
          ['theme', 'graphite', 'silver', 'walnut', 'ivory', 'cobalt', 'berry'],
          'theme',
          'full',
        ),
      );
      if (s.artworkStyle === 'cassette')
        fields.push(
          select('mediaOrientation', 'Orientation', ['horizontal', 'vertical'], 'horizontal'),
          select('cassetteDesign', 'Cassette', ['original', 'portable', 'deck'], 'original'),
        );
      if (s.artworkStyle === 'cd')
        fields.push(select('cdDesign', 'CD player', ['clear', 'portable'], 'clear'));
      if (s.artworkStyle === 'turntable')
        fields.push(
          select('deckDesign', 'Turntable', ['classic', 'listening-room', 'halo'], 'classic'),
        );
      else fields.push(select('mediaLabel', 'Label', ['artwork', 'track'], 'artwork'));
    }
  } else if (key === 'volume') {
    fields.push(check('rotary', 'Rotary knob'));
  } else if (bars.includes(key)) {
    fields.push(
      select(
        'seekStyle',
        'Seek bar',
        ['standard', 'waveform', 'animated', 'meter', 'fader', 'glow', 'lcd|LCD'],
        'standard',
      ),
      check('showElapsed', 'Elapsed time', true),
      check('showDuration', 'Duration', true),
      check('showRemaining', 'Remaining time'),
    );
  } else if (
    parts[key] &&
    !['artwork', 'elapsed', 'duration', 'remaining', 'up-next', 'queue-panel', 'quality'].includes(
      key,
    )
  ) {
    if (key !== 'rating')
      fields.push(select('iconMode', 'Icon size', ['fixed', 'fill|Fill tile'], 'fixed'));
    if (s.iconMode !== 'fill')
      fields.push(
        input('iconSize', 'Size (px)', 12, 64, s.iconSize ?? (key === 'toggle' ? 34 : 22)),
      );
    if (key === 'lyrics')
      fields.push(
        select('lyricsMode', 'Lyrics', ['artwork|On artwork', 'sheet|Sheet'], 'artwork', 'full'),
      );
    if (key !== 'rating') {
      fields.push(
        select(
          'buttonStyle',
          'Button style',
          [
            'outline',
            'deck',
            'round',
            'rocker',
            'square',
            'bar',
            'piano',
            'lit',
            'keycap',
            'glass',
            'glass-round',
            'recessed',
            'push',
          ],
          'outline',
          'full',
        ),
      );
      fields.push(check('showLabel', 'Show label'));
      if (s.showLabel)
        fields.push(
          string('labelName', 'Label', s.labelName || '', 64),
          select('labelPosition', 'Label position', ['above', 'below'], 'below', 'full'),
        );
    }
  }
  inspector.innerHTML =
    '<h2>' +
    glyph(key) +
    escape(label(s.id)) +
    '</h2><div class="fields">' +
    fields.join('') +
    '</div><button id="remove">' +
    icon('trash') +
    'Remove element</button>';
  $('#remove').onclick = remove;
}
inspector.onchange = (e) => {
  const input = e.target,
    key = input.dataset.field;
  if (!key) return;
  if (
    !input.checkValidity() ||
    (input.type === 'number' && !Number.isFinite(input.valueAsNumber))
  ) {
    message('Enter a number from ' + input.min + ' to ' + input.max + '.');
    properties();
    return;
  }
  const value =
    input.type === 'number'
      ? input.valueAsNumber
      : input.type === 'checkbox'
        ? input.checked
        : input.value;
  if (['x', 'y', 'w', 'h'].includes(key)) patch({ grid: { ...current().grid, [key]: value } });
  else patch({ [key]: value });
};
canvas.onclick = (e) => {
  if (e.target.closest('.empty')) add();
};
canvas.onpointerdown = (e) => {
  if (preview || drag || e.button !== 0) return;
  const el = e.target.closest('[data-id]');
  if (!el) return;
  e.preventDefault();
  const corner = e.target.dataset.corner;
  canvas.focus({ preventScroll: true });
  choose(el.dataset.id);
  const box = current().grid;
  drag = {
    el,
    corner,
    box,
    next: box,
    pointer: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    rect: canvas.getBoundingClientRect(),
  };
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if (!drag || e.pointerId !== drag.pointer) return;
  const { box, rect, x, y, corner, el } = drag;
  const dx = Math.round(((e.clientX - x) * 30) / rect.width),
    dy = Math.round(((e.clientY - y) * 40) / rect.height);
  const next = (drag.next = changeBox(box, dx, dy, corner));
  device.classList.add('drag');
  el.classList.toggle('bad', !fits(layout.sections, next, selected));
  el.style.gridArea = [next.y + 1, next.x + 1, next.y + 1 + next.h, next.x + 1 + next.w].join('/');
  for (const k of ['x', 'y', 'w', 'h'])
    inspector.querySelector('[data-field="' + k + '"]').value = next[k];
};
function endDrag(cancel) {
  if (!drag) return;
  const { next, box, pointer } = drag;
  drag = null;
  device.classList.remove('drag');
  if (canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
  if (cancel || ['x', 'y', 'w', 'h'].every((k) => next[k] === box[k])) render();
  else patch({ grid: next });
}
canvas.onpointerup = (e) => {
  if (e.pointerId === drag?.pointer) endDrag(false);
};
canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
  if (e.pointerId === drag?.pointer) endDrag(true);
};
window.onkeydown = (e) => {
  if (!modal.open && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault();
    if (!drag) saveDialog();
    return;
  }
  if (modal.open || e.target.matches('select,input,textarea')) return;
  if (e.key === 'Escape') {
    if (drag) endDrag(true);
    else if (preview) togglePreview();
    return;
  }
  if (drag) return;
  const key = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey) {
    if (key === 'z' || key === 'y') {
      e.preventDefault();
      if (e.shiftKey || key === 'y') travel(future, history);
      else travel(history, future);
    }
    return;
  }
  if (preview || !current()) return;
  if (e.key === 'Delete') {
    e.preventDefault();
    remove();
    return;
  }
  const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
    e.key
  ];
  if (delta) {
    e.preventDefault();
    const grid = current().grid;
    const next = changeBox(grid, ...delta, e.shiftKey ? 'se' : null);
    if (JSON.stringify(grid) !== JSON.stringify(next)) patch({ grid: next });
  }
};
async function start() {
  const query = new URLSearchParams(location.search);
  let draft;
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (stored && covers.includes(stored.cover)) {
      if (stored.layout.sections.length) encode(stored.layout);
      else stored.layout = blank();
      draft = stored;
      if (stored.phone === 'iphone') $('#phone').value = 'iphone';
      if (stored.project) {
        try {
          const item = projects(localStorage).get(stored.project.id);
          draft.project = item.revision === stored.project.revision ? reference(item) : null;
        } catch {
          draft.project = null;
        }
      }
    }
  } catch {}
  let error = '';
  try {
    const read = async (path) =>
      (await fetch(path, { cache: 'no-cache', signal: AbortSignal.timeout(10000) })).json();
    const [{ designs }, { previews }] = await Promise.all([
      read('catalog.json'),
      read('previews.json'),
    ]);
    // Retire only untouched first-beta samples. Never discard a customized draft.
    const requested = new Set([query.get('design')]);
    const includePack = (key) => {
      if (typeof key === 'string' && key.includes('@')) requested.add(key.split('@')[0]);
    };
    includePack(draft?.theme);
    try {
      for (const item of projects(localStorage).list()) includePack(item.theme);
    } catch {}
    if (
      (draft && !draft.revision) ||
      [...requested].some((id) => id && !Object.hasOwn(previews, id))
    ) {
      try {
        const old = await read('archive.json');
        if (
          draft &&
          !draft.revision &&
          Object.values(old.previews).some(
            (v) => JSON.stringify(v[1].layout) === JSON.stringify(draft.layout),
          )
        )
          draft = null;
        for (const linked of old.designs) {
          if (!requested.has(linked.id)) continue;
          designs.push({ ...linked, archived: true });
          previews[linked.id] = old.previews[linked.id];
        }
      } catch {}
    }
    for (const d of designs) {
      if (d.kind === 'theme' && !d.archived) {
        const theme = previews[d.id][d.versions.at(-1).version].theme;
        validateTheme(theme);
        themes.set(d.id, theme);
        $('#theme').add(new Option(d.name, d.id));
      }
      if (d.kind === 'theme') continue;
      if (!query.has('v') && query.get('design') === d.id)
        query.set('v', d.versions.at(-1).version);
      for (const version of d.versions) {
        const data = previews[d.id][version.version].layout;
        encode(data);
        if (!covers.includes(d.cover)) continue;
        const key = d.id + '@' + version.version;
        const theme = d.kind === 'pack' ? key : undefined;
        if (theme) {
          const palette = previews[d.id][version.version].theme;
          validateTheme(palette);
          themes.set(theme, palette);
          $('#theme').add(new Option(d.name + ' · pack v' + version.version, theme));
        }
        templates.set(key, {
          id: d.id,
          builtIn: !d.ownerId && !d.archived,
          layout: data,
          cover: d.cover,
          name: d.name,
          theme,
          wide: d.orientation === 'landscape',
        });

        if (!d.archived && version === d.versions.at(-1)) {
          const group = d.orientation === 'landscape' ? 'Landscape' : 'Portrait';
          let choices = $('#preset optgroup[label="' + group + '"]');
          if (!choices) {
            choices = document.createElement('optgroup');
            choices.label = group;
            $('#preset').append(choices);
          }
          choices.append(new Option(d.name, key));
        }
      }
    }
  } catch {
    error = 'Gallery layouts could not be loaded. You can still import or build from scratch.';
  }

  const fromGallery = templates.get(query.get('design') + '@' + query.get('v'));
  if (query.has('design') && !fromGallery) error = 'That gallery version is unavailable.';
  const starter = templates.values().next().value;
  const initial = draft || starter || { layout: blank(), cover: 'ember' };
  const init = (data) => ({
    layout: data.layout,
    theme: data.theme,
    wide: data.wide,
    project: data.project,
    cover: data.cover,
    selected:
      data.layout.sections.find((s) => s.id === 'player-title')?.id ||
      data.layout.sections[0]?.id ||
      '',
  });
  const customDraft =
    draft &&
    draft.layout.sections.length &&
    ![...templates.values()].some((t) => JSON.stringify(t.layout) === JSON.stringify(draft.layout));
  if (fromGallery && customDraft) {
    restore(init(draft));
    show(
      '<h2 id="modalHeading">Open ' +
        escape(fromGallery.name) +
        '?</h2><p>You have an edited draft in this browser. Opening this layout replaces the saved draft. Export a copy first if you want to keep it.</p><div class="actions"><button class="button" id="keepDraft">Keep editing</button><button class="button" id="exportDraft">Export draft</button><button class="primary" id="openDesign">Open layout</button></div>',
    );
    $('#keepDraft').onclick = () => modal.close();
    $('#exportDraft').onclick = download;
    $('#openDesign').onclick = () => {
      modal.close();
      loadLayout(fromGallery.layout, fromGallery.cover, null, fromGallery.theme, fromGallery.wide);
    };
  } else restore(init(fromGallery || initial));
  $('main').inert = false;
  $('#projects').disabled = $('#import').disabled = false;
  if (query.has('design')) window.history.replaceState(null, '', location.pathname);
  message(error);
}
start();
