import { cell, escape, icon, tracks } from './preview.js';
import { blank, part, label, parts, fits, newTile, changeBox, encode } from './editor.js';
import { covers, parseFile } from './validate.js';

const $ = (s) => document.querySelector(s);
const canvas = $('.canvas'),
  device = $('.device'),
  modal = $('dialog'),
  inspector = $('#inspector');
const storageKey = 'otohari.builder.v3';
const samples = {
  album: 'Open Roads',
  elapsed: '1:16',
  duration: '3:31',
  remaining: '−2:15',
  position: '1',
  count: '12',
};
const textParts = ['title', 'artist', 'album', 'text'];
const bars = ['timeline', 'seek'];
const history = [],
  future = [];
const templates = new Map();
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
    localStorage.setItem(storageKey, JSON.stringify({ layout, cover }));
    $('#saveStatus').textContent = 'Draft saved in this browser';
  } catch {
    $('#saveStatus').textContent = 'Storage unavailable · export to save';
  }
}
function snapshot() {
  return { layout, selected, cover };
}
function restore(state) {
  layout = state.layout;
  selected = state.selected;
  cover = state.cover;
  persist();
  render();
}
function commit(next, id = selected, sample = cover) {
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
  restore({ layout: next, selected: id, cover: sample });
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
function loadLayout(data, sample) {
  const id = data.sections.find((s) => s.id === 'player-title')?.id || data.sections[0]?.id || '';
  commit(data, id, sample);
}
function remove() {
  const sections = layout.sections.filter((s) => s.id !== selected);
  commit({ ...layout, sections }, sections[0]?.id || '');
}
function show(html) {
  $('#modal').innerHTML = html;
  modal.showModal();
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
$('#preset').onchange = (e) => {
  const key = e.target.value;
  if (key === 'blank') loadLayout(blank(), cover);
  else if (templates.has(key)) {
    const t = templates.get(key);
    loadLayout(t.layout, t.cover);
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
    loadLayout(data, cover);
    message('Imported layout. Undo to restore your last draft.');
  } catch (error) {
    message('Import failed. ' + error.message);
  }
};
function download() {
  try {
    const url = URL.createObjectURL(new Blob([encode(layout)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'otohari-player-layout.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  } catch (error) {
    message(error.message);
  }
}
$('#export').onclick = download;
$('#share').onclick = () => {
  show(
    '<h2 id="modalHeading">Share your layout</h2><p>Export your design, then attach the JSON file to the GitHub form. Check custom text for personal information. Submissions are public and reviewed before publication.</p><div class="actions"><button class="primary" id="saveFile">Export JSON</button><a href="https://github.com/phillip9933/OtoHari-Community/issues/new?template=design.yml" target="_blank" rel="noopener">Open GitHub form ↗</a></div><p>Updating a published design? Use the edit link on its gallery page with the same GitHub account.</p>',
  );
  $('#saveFile').onclick = download;
};
function paintTile(el, s) {
  const key = part(s.id);
  el.dataset.id = s.id;
  el.title = preview ? '' : label(s.id);
  el.style.padding = (s.padding || 0) / 3.6 + 'cqw';
  el.style.justifyContent = s.align || (textParts.includes(key) ? 'start' : 'center');
  el.style.alignItems = s.vAlign || 'center';
  const [title, artist] = tracks[cover];
  const sample = { ...samples, title, artist };
  if (textParts.includes(key) || Object.hasOwn(sample, key)) {
    const value =
      key === 'text'
        ? (s.template ?? '{title} · {artist}').replace(/\{(\w+)\}/g, (t, k) =>
            Object.hasOwn(sample, k) ? sample[k] : t,
          )
        : sample[key];
    const node = document.createElement(key === 'title' ? 'b' : 'small');
    node.textContent = value;
    node.style.fontSize =
      (key === 'title' ? 6.8 : 4.8) * ({ small: 0.8, normal: 1, large: 1.2 }[s.textSize] || 1) +
      'cqw';
    if (s.maxLines !== 1) {
      Object.assign(node.style, {
        whiteSpace: 'normal',
        display: '-webkit-box',
        webkitLineClamp: s.maxLines || 'unset',
        webkitBoxOrient: 'vertical',
        textAlign: s.align || 'start',
      });
    }
    el.replaceChildren(node);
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
    el.style.fontSize = (s.iconSize ?? 22) / 3.6 + 'cqw';
    el.style.color = 'var(--accent)';
  } else if (el.querySelector('svg')) {
    el.style.setProperty(
      '--iconSize',
      s.iconMode === 'fill' ? '100%' : (s.iconSize ?? (key === 'toggle' ? 34 : 22)) / 3.6 + 'cqw',
    );
    if (s.showLabel) {
      el.style.flexDirection = s.labelPosition === 'above' ? 'column-reverse' : 'column';
      el.insertAdjacentHTML(
        'beforeend',
        '<small style="font-size:3cqw">' + escape(s.labelName || label(s.id)) + '</small>',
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
  $('#count').textContent = sections.length;
  $('#export').disabled = $('#share').disabled = !sections.length;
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
  device.className = 'device ' + cover;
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
  } else if (bars.includes(key)) {
    fields.push(
      select('seekStyle', 'Seek bar', ['standard', 'waveform', 'animated'], 'standard'),
      check('showElapsed', 'Elapsed time', true),
      check('showDuration', 'Duration', true),
      check('showRemaining', 'Remaining time'),
    );
  } else if (
    parts[key] &&
    !['artwork', 'elapsed', 'duration', 'remaining', 'up-next'].includes(key)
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
  let draft;
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (stored && covers.includes(stored.cover)) {
      if (stored.layout.sections.length) encode(stored.layout);
      else stored.layout = blank();
      draft = stored;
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
    for (const d of designs) {
      if (d.kind === 'theme') continue;
      for (const version of d.versions) {
        const data = previews[d.id][version.version].layout;
        encode(data);
        if (!covers.includes(d.cover)) continue;
        const key = d.id + '@' + version.version;
        templates.set(key, { layout: data, cover: d.cover, name: d.name });
        if (version === d.versions.at(-1)) $('#preset').add(new Option(d.name, key));
      }
    }
  } catch {
    error = 'Gallery layouts could not be loaded. You can still import or build from scratch.';
  }
  const query = new URLSearchParams(location.search);
  const fromGallery = templates.get(query.get('design') + '@' + query.get('v'));
  if (query.has('design') && !fromGallery) error = 'That gallery version is unavailable.';
  const starter = templates.values().next().value;
  const initial = draft || starter || { layout: blank(), cover: 'ember' };
  const init = (data) => ({
    layout: data.layout,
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
      loadLayout(fromGallery.layout, fromGallery.cover);
    };
  } else restore(init(fromGallery || initial));
  $('main').inert = false;
  $('#import').disabled = false;
  if (query.has('design')) window.history.replaceState(null, '', location.pathname);
  message(error);
}
start();
