import { playerStyle, styles } from './styles.js';
import {
  labels,
  targets,
  first,
  phone,
  isWide,
  resolve,
  format,
  validateVariants,
  parseBundle,
  bundle,
  maxBytes,
} from './variants.js';
import { likeButton } from './likes.js';
import { repo } from './community.js';
import { showTransfer, appearanceNote } from './transfer.js';
import { projects } from './projects.js';
import {
  deckKey,
  supportsButtonStyle,
  usesFieldCaption,
  defaultFieldLabel,
} from './vendor/otohari/player.js';
import { cells, observeScreen, playerAppearance, escape, icon, tracks } from './preview.js';
import { blank, part, label, parts, fits, newTile, changeBox, encode } from './editor.js';
import { covers, validateTheme, parseFile, playerIcons, applicableAppearance } from './validate.js';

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
const published = new Map();
let originKey = null;
const templates = new Map(),
  themes = new Map();
let target = phone(false),
  variants = {},
  model = 'pixel';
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
        variants,
        target,
        cover,
        project,
        phone: model,
        theme: $('#theme').value,
        background: $('#background').value,
        origin: originKey,
        revision: 3,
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
  return {
    layout,
    variants,
    target,
    model,
    selected,
    cover,
    project,
    origin: originKey,
    theme: $('#theme').value,
    background: $('#background').value,
  };
}
function restore(state) {
  variants = state.variants;
  originKey = templates.has(state.origin) ? state.origin : null;
  target = state.target;
  wide = isWide(target);
  model = deviceModel(target, state.model || model);
  $('#phone').value = model;
  layout = state.layout || variants[resolve(variants, target)] || blank();
  project = state.project || null;
  $('#theme').value = themes.has(state.theme) ? state.theme : 'dark';
  $('#background').value = ['colors', 'frosted'].includes(state.background)
    ? state.background
    : 'off';
  selected = state.selected;
  cover = state.cover;
  persist();
  render();
}
function updateAppearance(changes) {
  commit({ ...layout, appearance: { ...layout.appearance, ...changes } });
}
function commit(
  next,
  id = selected,
  sample = cover,
  ref = project,
  theme = $('#theme').value,
  key = target,
  group,
  origin = originKey,
  background = $('#background').value,
) {
  try {
    // Clear overrides when an element changes type or is removed.
    if (next.appearance && !group) {
      const { appearance, ...base } = next;
      const options = applicableAppearance(base, appearance);
      next = Object.keys(options).length ? { ...base, appearance: options } : base;
    }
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
  const layouts = group || { ...variants, [key]: next };
  if (!group && !next.sections.length) {
    delete layouts[key];
    next = layouts[resolve(layouts, key)] || next;
    id = selection(next);
  }
  restore({
    layout: next,
    variants: layouts,
    target: key,
    model,
    origin,
    selected: id,
    cover: sample,
    project: ref,
    theme,
    background,
  });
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
    sections: layout.sections.map((s) =>
      s.id === selected
        ? Object.fromEntries(
            Object.entries({ ...s, ...changes }).filter(([, value]) => value !== undefined),
          )
        : s,
    ),
  });
}
function startLayout(data, key = target, ref = null) {
  const group = data.variants;
  if (!resolve(group, key)) key = first(group) || key;
  const next = group[resolve(group, key)] || blank();
  commit(
    next,
    selection(next),
    data.cover,
    ref,
    data.theme,
    key,
    group,
    data.origin ?? null,
    data.background,
  );
}
function selection(data) {
  return data.sections.find((s) => s.id === 'player-title')?.id || data.sections[0]?.id || '';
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
function deviceModel(key, preferred) {
  if (key === 'tv') return 'tv';
  if (key.startsWith('tablet')) return preferred === 'tablet10' ? preferred : 'tablet';
  return preferred === 'iphone' ? preferred : 'pixel';
}
function switchTarget(key, preferred = model) {
  if (drag) return;
  const next = variants[resolve(variants, key)] || blank();
  restore({
    ...snapshot(),
    target: key,
    model: preferred,
    layout: next,
    selected: key === target ? selected : selection(next),
  });
}
function orient(landscape) {
  if (model === 'tv') return;
  switchTarget(
    model.startsWith('tablet')
      ? landscape
        ? 'tablet-landscape'
        : 'tablet-portrait'
      : phone(landscape),
  );
}
$('#landscape').onclick = () => orient(true);
$('#portrait').onclick = () => orient(false);
$('#phone').onchange = (e) => {
  const next = e.target.value;
  switchTarget(
    next === 'tv'
      ? 'tv'
      : next.startsWith('tablet')
        ? wide
          ? 'tablet-landscape'
          : 'tablet-portrait'
        : phone(wide),
    next,
  );
};
$('#variants').onclick = (e) => {
  const key = e.target.closest('button')?.dataset.target;
  if (key) switchTarget(key);
};
$('#variantAction').onclick = () => {
  if (!variants[target]) {
    const copy = variants[resolve(variants, target) || first(variants)];
    commit(copy, selection(copy));
    return;
  }
  const group = { ...variants };
  delete group[target];
  startLayout({ variants: group, cover, origin: originKey }, target, project);
};
function renderVariants() {
  const keys = targets.filter((key) => variants[key]);
  const source = resolve(variants, target);
  $('#variants').innerHTML = keys
    .map(
      (key) =>
        `<button data-target="${key}" aria-pressed="${target === key}">${labels[key]}</button>`,
    )
    .join('');
  $('#variantHint').textContent =
    (source === target
      ? 'Editing ' + labels[target] + '.'
      : source
        ? 'Previewing ' +
          labels[source] +
          '. Editing creates a separate ' +
          labels[target] +
          ' variant.'
        : 'Add an element to start ' + labels[target] + '.') +
    (target === 'tv' ? ' Check text size and leave room for remote navigation.' : '');
  const action = $('#variantAction');
  action.disabled = !keys.length || (source === target && keys.length === 1);
  action.textContent =
    source === target
      ? 'Remove variant'
      : source
        ? 'Add ' + labels[target]
        : keys.length
          ? 'Copy ' + labels[first(variants)]
          : 'No variants yet';
  $('#bundle').disabled = !keys.length;
  $('#portrait').disabled = target === 'tv';
  device.dataset.target = target;
}
$('#qr').onclick = () => {
  show(
    '<h2 id="modalHeading">Send to phone</h2><div class="transfer"></div><div class="actions"><button id="qrFile" class="button">Export JSON</button></div>',
  );
  $('#qrFile').onclick = () => download();
  showTransfer($('.transfer'), layout, wide);
};
function groupPresets() {
  const picker = $('#preset');
  if (picker.dataset.device === target) return;
  picker.dataset.device = target;
  for (const group of picker.querySelectorAll('optgroup')) group.remove();
  const groups = new Map(
    styles.map((style) => {
      const group = document.createElement('optgroup');
      group.label = style;
      return [style, group];
    }),
  );
  for (const [key, item] of templates) {
    if (!item.listed) continue;
    const screen = resolve(item.variants, target) || first(item.variants);
    const style = playerStyle(item.variants[screen]);
    groups.get(style).append(new Option(item.name, key));
  }
  for (const group of groups.values()) if (group.childElementCount) picker.append(group);
}
$('#preset').onchange = (e) => {
  const key = e.target.value;
  if (key === 'blank') startLayout({ variants: {}, cover });
  else if (templates.has(key)) {
    const t = templates.get(key);
    startLayout(t);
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
    if (file.size > maxBytes) throw Error('Choose a layout or variant file up to 336 KiB.');
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (JSON.parse(new TextDecoder().decode(bytes))?.format === format) {
      startLayout({ variants: parseBundle(bytes), cover });
      message('Imported variants. Undo to restore your last draft.');
      return;
    }
    const data = parseFile('layout', bytes);
    const key =
      targets.find((k) => file.name.endsWith('-' + k + '.json')) ||
      (/-wide\.json$/i.test(file.name) ? phone(true) : target);
    show(`<h2 id="modalHeading">Import layout</h2>
      <label>Device <select id="importTarget">${targets.map((k) => '<option value="' + k + '" ' + (key === k ? 'selected' : '') + '>' + labels[k] + '</option>').join('')}</select></label>
      <p>Replace only this screen in the current project or start a new project with this file. Undo restores your draft.</p>
      <div class="actions"><button class="primary" id="importOne">Add or replace variant</button><button class="button" id="importNew">Start new project</button></div>`);
    for (const button of ['#importOne', '#importNew'])
      $(button).onclick = () => {
        const destination = $('#importTarget').value;
        modal.close();
        if (button === '#importNew')
          startLayout({ variants: { [destination]: data }, cover }, destination);
        else commit(data, selection(data), cover, project, $('#theme').value, destination);
        message('Imported ' + labels[destination] + '. Undo to restore your last draft.');
      };
  } catch (error) {
    message('Import failed. ' + error.message);
  }
};
function saveDialog() {
  if (!first(variants)) return;
  show(`<h2 id="modalHeading">Save layout</h2>
    <label for="projectName">Layout name</label>
    <input id="projectName" maxlength="60" placeholder="My player" value="${escape(project?.name || '')}">
    <p>Saves all device variants in this browser. Export all variants for a portable builder backup.</p>
    <div class="actions">
      <button class="primary" id="saveHere">${project ? 'Update saved layout' : 'Save in browser'}</button>
      ${project ? '<button class="button" id="duplicate">Save a copy</button>' : ''}
      <button class="button" id="backup">Export all variants</button>
    </div><p role="alert"></p>`);
  const name = $('#projectName');
  function save(copy) {
    try {
      const saved = projects(localStorage).save(
        {
          name: name.value,
          origin: originKey,
          variants,
          target: resolve(variants, target) ? target : first(variants),
          cover,
          theme: $('#theme').value,
          background: $('#background').value,
        },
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
          ? 'Browser storage is unavailable or full. Use Export all variants to keep a copy.'
          : e.message;
    }
  }
  $('#saveHere').onclick = () => save(false);
  if (project) $('#duplicate').onclick = () => save(true);
  $('#backup').onclick = exportAll;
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
  show(`<h2 id="modalHeading">My layouts</h2><p>${!items ? 'Browser storage is unavailable. Use Export all variants to save your work.' : items.length ? 'These copies live in this browser. Opening one replaces the working draft. Undo restores it.' : 'Use Save to keep a named layout in this browser.'}</p>
    ${(items || [])
      .map(
        (item, i) => `<div class="project">
    <button data-open="${i}">${escape(item.name)}<small>${Object.keys(item.variants)
      .map((k) => labels[k])
      .join(' · ')} · ${new Date(item.updated).toLocaleString()} · Open</small></button>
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
          startLayout(item, item.target, reference(item));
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
const sharedFinish = (value) => ['silver', 'graphite', 'walnut', 'theme'].includes(value);
const hasHardware = (art) => !!art?.artworkStyle && art.artworkStyle !== 'cover';
const linked = (art) =>
  hasHardware(art) &&
  sharedFinish(art.playerFinish) &&
  art.playerFinish !== 'theme' &&
  art.playerFinish === art.artworkFinish;
function matchMaterial(art) {
  return [art?.artworkFinish, art?.playerFinish].find((v) => v !== 'theme' && sharedFinish(v));
}
function updateFinish(changes) {
  commit({
    ...layout,
    sections: layout.sections.map((s) => (s.id === 'player-artwork' ? { ...s, ...changes } : s)),
  });
}
$('#playerFinish').onchange = (e) => {
  const art = layout.sections.find((s) => s.id === 'player-artwork');
  if (!art) return;
  const playerFinish = e.target.value;
  updateFinish({
    playerFinish,
    ...(linked(art) && playerFinish !== 'theme' && sharedFinish(playerFinish)
      ? { artworkFinish: playerFinish }
      : {}),
  });
};
$('#usePlayerFinish').onclick = () => updateFinish({ artworkFinish: $('#playerFinish').value });
$('#extendFinish').onchange = (e) => {
  const art = layout.sections.find((s) => s.id === 'player-artwork');
  if (!hasHardware(art)) return;
  if (!e.target.checked) return updateFinish({ playerFinish: 'theme' });
  const finish = matchMaterial(art);
  if (finish && sharedFinish(finish)) updateFinish({ playerFinish: finish, artworkFinish: finish });
};
$('#background').onchange = $('#theme').onchange = () => {
  persist();
  render();
};

function exportAll() {
  download(true);
}
$('#bundle').onclick = exportAll;
function download(all = false, key = resolve(variants, target)) {
  try {
    const url = URL.createObjectURL(
      new Blob([all ? bundle(variants) : encode(variants[key])], { type: 'application/json' }),
    );
    const a = document.createElement('a');
    a.href = url;
    const name = project?.name.replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '');
    a.download = 'otohari-' + (name || 'player-layout') + '-' + (all ? 'variants' : key) + '.json';
    a.click();
    if (!all && variants[key].appearance) message(appearanceNote(variants[key]));
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  } catch (error) {
    message(error.message);
  }
}
$('#export').onclick = () => download();
$('#share').onclick = () => {
  const keys = targets.filter((k) => variants[k]);
  const useBundle = keys.length > 1 || keys.some((key) => variants[key].appearance);
  show(`<h2 id="modalHeading">Share your layout</h2><p>${keys.map((k) => labels[k]).join(' · ')}</p>
    <p>Attach the exported JSON to Files on GitHub or paste the copied text. ${useBundle ? 'The variants file keeps all device and appearance settings for the gallery.' : 'Choose ' + labels[keys[0]] + ' in Layout target.'} Check custom text for personal information. Submissions are public and reviewed.</p>
    <div class="actions"><button class="primary" id="copyLayout">Copy ${useBundle ? 'variants' : 'layout'}</button><button class="button" id="saveFile">Export ${useBundle ? 'all variants' : 'JSON'}</button><a id="submitLayout" target="_blank" rel="noopener">Open GitHub form ↗</a></div><p>Updating a published design? Use the edit link on its gallery page with the same GitHub account.</p>`);
  const form = $('#submitLayout');
  const url = new URL(repo + '/issues/new?template=design.yml');
  if (!useBundle) url.searchParams.set('target', keys[0]);
  form.href = url.href;
  $('#saveFile').onclick = useBundle ? exportAll : () => download(false, keys[0]);
  $('#copyLayout').onclick = async (e) => {
    try {
      await navigator.clipboard.writeText(useBundle ? bundle(variants) : encode(variants[keys[0]]));
      e.target.textContent = 'Copied · paste in Files';
    } catch {
      e.target.textContent =
        'Copy unavailable · use ' + (useBundle ? 'Export all variants' : 'Export JSON');
    }
  };
};
observeScreen(canvas);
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
function renderLikes() {
  const source = published.get(originKey);
  const theme = published.get($('#theme').value);
  for (const [selector, design] of [
    ['#layoutLike', source],
    ['#themeLike', theme === source ? null : theme],
  ]) {
    $(selector).innerHTML = likeButton(design, true);
  }
}
function render() {
  renderLikes();
  const sections = layout.sections;
  groupPresets();
  renderVariants();
  device.classList.toggle('wide', wide);
  $('#portrait').setAttribute('aria-pressed', !wide);
  $('#landscape').setAttribute('aria-pressed', wide);
  $('#qr').disabled = !sections.length;
  $('#count').textContent = sections.length;
  $('#save').disabled = $('#share').disabled = !first(variants);
  $('#export').disabled = !sections.length;
  $('#export').title = appearanceNote(layout) || 'Export current layout for OtoHari';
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

  const art = sections.find((s) => s.id === 'player-artwork');
  const appearance = playerAppearance(
    layout,
    themes.get($('#theme').value),
    cover,
    $('#background').value,
  );
  $('#playerFinish').value = art?.playerFinish ?? 'theme';
  $('#playerFinish').disabled = !art;
  $('#finishHint').hidden = !!art;
  $('#background').disabled = $('#playerFinish').value !== 'theme';
  $('#themeHint').textContent = $('#background').disabled
    ? 'Choose Theme below to preview album colors.'
    : 'Preview only. Your music and theme stay local.';
  const match = $('#extendFinish');
  match.checked = linked(art);
  const material = matchMaterial(art);
  match.parentElement.hidden = !hasHardware(art) || !material;
  $('#extendLabel').textContent =
    'Extend ' + (material === 'silver' ? 'brushed silver' : material) + ' across the whole player';
  $('#usePlayerFinish').hidden =
    !hasHardware(art) ||
    !sharedFinish(art.playerFinish) ||
    art.playerFinish === 'theme' ||
    art.playerFinish === material;
  if (!$('#usePlayerFinish').hidden)
    $('#usePlayerFinish').textContent = 'Apply ' + art.playerFinish + ' to artwork too';

  device.style.cssText = appearance.style;
  device.dataset.playerFinish = appearance.finish;
  device.dataset.phone = $('#phone').value;
  canvas.innerHTML = cells(layout, cover, wide, preview);
  sections.forEach((s, i) => {
    const el = canvas.children[i];
    el.dataset.id = s.id;
    el.title = preview ? '' : label(s.id);
  });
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
const groupState = new Map();
inspector.addEventListener(
  'toggle',
  (e) => {
    if (e.target.isConnected && e.target.dataset.group)
      groupState.set(e.target.dataset.group, e.target.open);
  },
  true,
);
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
    '" type="number" step="' +
    (['padding', 'recordSpeed'].includes(field) ? 'any' : '1') +
    '" min="' +
    min +
    '" max="' +
    max +
    '" value="' +
    value +
    '"></label>';
  const select = (field, name, items, fallback, cls = '', selectedValue = s[field] ?? fallback) =>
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
          (selectedValue === value ? 'selected' : '') +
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
  const position = [
    input('x', 'X · column', 0, 30 - s.grid.w, s.grid.x),
    input('y', 'Y · row', 0, 40 - s.grid.h, s.grid.y),
  ];
  const size = [
    input('w', 'Width · cells', 1, 30 - s.grid.x, s.grid.w),
    input('h', 'Height · cells', 1, 40 - s.grid.y, s.grid.h),
  ];
  const spacing = [
    select('align', 'Horizontal', ['start|Left', 'center', 'end|Right'], text ? 'start' : 'center'),
    select('vAlign', 'Vertical', ['start|Top', 'center', 'end|Bottom'], 'center'),
    input('padding', 'Padding (px)', 0, 32, s.padding ?? 0),
    input('contentWidth', 'Content (%)', 20, 100, s.contentWidth ?? 100),
  ];
  const fields = [],
    labels = [],
    playback = [],
    colors = [];
  const adjustableControl = bars.includes(key) || key === 'volume';
  const sizing = (name) => select('iconMode', name, ['fixed', 'fill|Fill tile'], 'fixed');
  const color = (field, name, fallback) =>
    `<label>${name}<input type="color" data-field="${field}" value="${s[field] ?? fallback}"></label>`;
  const customColor = (field, name) => {
    const value = layout.appearance?.[field];
    fields.push(
      select(
        field + 'Mode',
        name,
        ['auto|Original', 'custom|Custom'],
        value ? 'custom' : 'auto',
        value ? '' : 'full',
      ),
    );
    if (value)
      fields.push(
        `<label>${value.toUpperCase()}<input type="color" aria-label="${name} color" data-field="${field}" value="${value}"></label>`,
      );
  };
  if (adjustableControl && s.rotary) {
    if (key === 'volume')
      fields.push(
        select(
          'knobOnly',
          'Knob display',
          ['standard|Standard', 'only|Knob only'],
          layout.appearance?.knobOnly ? 'only' : 'standard',
          'full',
        ),
      );
    size.push(sizing('Knob size'));
    if (s.iconMode !== 'fill')
      size.push(
        input(
          'knobSize',
          'Diameter (px)',
          12,
          512,
          s.knobSize ?? s.iconSize ?? (key === 'volume' ? 48 : 38),
        ),
      );
    fields.push(
      select('knobStyle', 'Knob style', ['|Original', 'listening-room|Listening Room'], '', 'full'),
    );
  }
  if (adjustableControl) {
    colors.push(
      select(
        'controlColorMode',
        'Colors',
        ['|Hardware finish', 'theme|Follow theme', 'custom'],
        '',
        'full',
      ),
    );
    if (s.controlColorMode === 'custom')
      colors.push(
        color('controlFaceColor', s.rotary ? 'Knob' : 'Rail', '#515960'),
        color('controlIndicatorColor', 'Indicator', '#eceff2'),
      );
  }
  if (text || (supportsButtonStyle(s.id) && !['transport', 'modes', 'rating'].includes(key))) {
    fields.push(select('icon', 'Icon', playerIcons, 'default', 'full'));
    if (text && s.icon && s.icon !== 'default' && s.icon !== 'none')
      size.push(input('iconSize', 'Icon (px)', 12, 64, s.iconSize ?? 20, 'full'));
  }
  if (text) {
    size.push(select('textSize', 'Text size', ['small', 'normal', 'large'], 'normal', 'full'));
    fields.push(
      select('infoStyle', 'Style', ['plain', 'display', 'engraved', 'label', 'sleeve'], 'plain'),
      select('textOrientation', 'Orientation', ['horizontal', 'vertical'], 'horizontal'),
      input('maxLines', 'Max lines (0 for unlimited)', 0, 8, s.maxLines ?? 0, 'full'),
      check('reserveLines', 'Reserve lines'),
    );
    if (key === 'text')
      fields.push(
        string('template', 'Text template', s.template ?? '{title} · {artist}', 512),
        '<p class="hint full">Use {title}, {artist}, {album}, {position} or {count}.</p>',
      );
  } else if (key === 'artwork') {
    fields.push(
      select(
        'artworkStyle',
        'Artwork',
        [
          'cover|Standard',
          'cassette',
          s.artworkStyle === 'record' ? 'record|Record' : 'turntable|Record',
          'cd|CD',
        ],
        'cover',
      ),
      check('artworkBehind', 'Behind controls'),
    );
    if (s.artworkStyle && s.artworkStyle !== 'cover') {
      fields.push(
        select(
          'artworkFinish',
          'Artwork finish',
          ['theme', 'graphite', 'silver', 'walnut', 'ivory', 'cobalt', 'berry'],
          'theme',
          'full',
        ),
      );
      if (['cassette', 'cd'].includes(s.artworkStyle)) customColor('deckColor', 'Player body');
      if (s.artworkStyle === 'cassette') customColor('tapeColor', 'Tape shell');
      if (s.artworkStyle === 'cassette')
        fields.push(
          select('mediaOrientation', 'Orientation', ['horizontal', 'vertical'], 'horizontal'),
          select('cassetteDesign', 'Cassette', ['original', 'portable', 'deck'], 'original'),
        );
      if (s.artworkStyle === 'cd') {
        fields.push(select('cdDesign', 'CD player', ['clear', 'portable'], 'clear'));
        playback.push(check('spinArtwork', 'Spin CD', true));
      }
      if (s.artworkStyle === 'turntable' || s.artworkStyle === 'record') {
        fields.push(
          select(
            'deckDesign',
            'Deck design',
            ['classic', 'listening-room|Listening Room', 'halo'],
            'classic',
          ),
          select('armDesign', 'Tonearm', ['classic', 'listening-room|Listening Room'], 'classic'),
          select(
            'recordCoverage',
            'Record artwork',
            ['label|Center label', 'full|Full record'],
            'label',
            'full',
          ),
        );
        playback.push(
          check('spinArtwork', 'Spin artwork with record', true),
          input(
            'recordSpeed',
            'Speed (RPM)',
            5,
            45,
            typeof s.recordSpeed === 'number'
              ? s.recordSpeed
              : s.recordSpeed === 'single'
                ? 45
                : 33.33,
            'full',
          ),
        );
        if (s.recordSpeed === 'ludicrous')
          playback.push('<small class="full">Ludicrous speed active until you set an RPM.</small>');
      } else fields.push(select('mediaLabel', 'Label', ['artwork', 'track'], 'artwork'));
    }
  } else if (key === 'volume') {
    fields.unshift(
      select(
        'volumeStyle',
        'Volume style',
        ['slider|Slider', 'rotary|Rotary knob'],
        s.rotary ? 'rotary' : 'slider',
        'full',
      ),
    );
  } else if (bars.includes(key)) {
    fields.unshift(
      select(
        'seekStyle',
        'Seek bar style',
        [
          'standard',
          'animated',
          'waveform',
          'meter',
          'fader',
          'glow',
          'lcd|LCD',
          'rotary|Rotary knob',
        ],
        'standard',
        'full',
        s.rotary ? 'rotary' : (s.seekStyle ?? 'standard'),
      ),
    );
    if (!s.rotary && s.seekStyle === 'fader')
      fields.push(
        input('faderOpacity', 'Background opacity (%)', 0, 100, s.faderOpacity ?? 100, 'full'),
      );
    labels.push(
      check('showElapsed', 'Elapsed time', true),
      check('showDuration', 'Duration', true),
      check('showRemaining', 'Remaining time'),
    );
  } else if (supportsButtonStyle(s.id)) {
    size.push(sizing(key === 'rating' ? 'Star size' : 'Icon size'));
    if (s.iconMode !== 'fill')
      size.push(
        input(
          'iconSize',
          key === 'rating' ? 'Star size (px)' : 'Icon (px)',
          12,
          64,
          s.iconSize ?? (['toggle', 'play', 'pause'].includes(key) ? 34 : 22),
        ),
      );
    if (key === 'lyrics')
      fields.push(
        select('lyricsMode', 'Lyrics', ['artwork|On artwork', 'sheet|Sheet'], 'artwork', 'full'),
      );
    const inherited = deckKey(
      layout.sections.find((tile) => tile.id === 'player-artwork'),
      s.id,
    );
    fields.push(
      select(
        'buttonStyle',
        'Button style',
        [
          '|Auto · ' + (inherited || 'outline'),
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
        '',
        'full',
      ),
    );
    if ((s.buttonStyle ?? inherited ?? 'outline') !== 'outline') {
      fields.push(
        select(
          'buttonFinish',
          'Button finish',
          [
            '|Original',
            'silver|Brushed silver',
            'graphite',
            'bronze',
            'gold',
            'black',
            'piano-black|Piano black',
          ],
          '',
          'full',
        ),
        select(
          'buttonOrientation',
          'Key orientation',
          ['|Auto', 'horizontal', 'vertical'],
          '',
          'full',
        ),
      );
      colors.push(color('buttonColor', 'Button face', '#161c23'));
    }
    colors.push(color('buttonIconColor', 'Icon color', '#f9faf1'));
  }
  if (['elapsed', 'duration', 'remaining'].includes(key))
    fields.push(
      select('infoStyle', 'Style', ['plain', 'display', 'engraved', 'label', 'sleeve'], 'plain'),
      select('textOrientation', 'Orientation', ['horizontal', 'vertical'], 'horizontal'),
    );
  if (text || supportsButtonStyle(s.id) || usesFieldCaption(s.id)) {
    const defaultLabel = defaultFieldLabel(s);
    if (!(s.icon === 'none' && supportsButtonStyle(s.id)))
      labels.push(check('showLabel', 'Show label', defaultLabel));
    if (s.showLabel ?? defaultLabel)
      labels.push(
        string('labelName', 'Label', s.labelName || '', 64),
        select('labelPosition', 'Label position', ['above', 'below'], 'below', 'full'),
      );
  }
  if ((adjustableControl && s.rotary) || supportsButtonStyle(s.id) || s.artworkStyle === 'cassette')
    playback.push(
      select('buttonHaptics', 'Haptics', ['|Default', 'soft', 'firm', 'off'], '', 'full'),
    );
  if (layout.appearance && (key === 'artwork' || key === 'volume'))
    fields.push(`<p class="hint full">${appearanceNote(layout)}</p>`);
  const section = (name, items, summary = '', expanded = false) =>
    items.length
      ? `<details data-group="${name}" ${(groupState.get(name) ?? expanded) ? 'open' : ''}><summary>${name}<small>${summary}</small></summary><div class="fields">${items.join('')}</div></details>`
      : '';
  if (
    colors.length &&
    ['buttonColor', 'buttonIconColor', 'controlFaceColor', 'controlIndicatorColor'].some(
      (k) => s[k],
    )
  )
    colors.push('<button class="full" id="resetColors">Reset colors</button>');
  inspector.innerHTML =
    `<h2>${glyph(key)}${escape(label(s.id))}</h2>` +
    section('Size', size, `${s.grid.w} × ${s.grid.h}`, true) +
    section('Position', position, `X ${s.grid.x} · Y ${s.grid.y}`) +
    section('Spacing & alignment', spacing, `${s.padding ?? 0} px`) +
    section('Appearance', fields, '', true) +
    section('Colors', colors) +
    section('Labels & time', labels) +
    section('Playback', playback) +
    `<button id="remove">${icon('trash')}Remove element</button>`;
  if ($('#resetColors'))
    $('#resetColors').onclick = () =>
      patch({
        buttonColor: undefined,
        buttonIconColor: undefined,
        controlFaceColor: undefined,
        controlIndicatorColor: undefined,
      });
  $('#remove').onclick = remove;
}
// Preview the picker as it moves. Commit a single undo step on change.
inspector.oninput = ({ target }) => {
  const field = target.dataset.field;
  if (field === 'deckColor' || field === 'tapeColor')
    canvas
      .querySelector('[data-id="player-artwork"]')
      .style.setProperty(field === 'deckColor' ? '--deck-color' : '--tape-color', target.value);
};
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
  else if (key === 'artworkFinish' && linked(current()) && sharedFinish(value))
    patch({ artworkFinish: value, playerFinish: value });
  else if (key === 'icon' && value === 'none' && supportsButtonStyle(current().id))
    patch({ icon: value, showLabel: true });
  else if (key === 'knobOnly') updateAppearance({ knobOnly: value === 'only' });
  else if (key === 'deckColor' || key === 'tapeColor') updateAppearance({ [key]: value });
  else if (key === 'deckColorMode' || key === 'tapeColorMode') {
    const field = key.slice(0, -4);
    updateAppearance({
      [field]: value === 'custom' ? (field === 'deckColor' ? '#44749a' : '#963953') : undefined,
    });
  } else if (key === 'volumeStyle') patch({ rotary: value === 'rotary' });
  else if (key === 'seekStyle')
    patch(value === 'rotary' ? { rotary: true } : { rotary: false, seekStyle: value });
  else patch({ [key]: value === '' && input.tagName === 'SELECT' ? undefined : value });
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
      stored.target ??= phone(stored.wide);
      if (!targets.includes(stored.target)) throw Error();
      stored.variants ??= stored.layout.sections.length ? { [stored.target]: stored.layout } : {};
      if (Object.keys(stored.variants).length) validateVariants(stored.variants);
      draft = stored;
      model = deviceModel(stored.target, stored.phone);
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
            (v) =>
              JSON.stringify(v[1].layouts?.['phone-portrait']) === JSON.stringify(draft.layout),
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
        published.set(d.id, d);
        $('#theme').add(new Option(d.name, d.id));
      }
      if (d.kind === 'theme') continue;
      if (!query.has('v') && query.get('design') === d.id)
        query.set('v', d.versions.at(-1).version);
      for (const version of d.versions) {
        const data = validateVariants(previews[d.id][version.version].layouts);
        if (!covers.includes(d.cover)) continue;
        const key = d.id + '@' + version.version;
        const theme = d.kind === 'pack' ? key : undefined;
        if (theme) {
          const palette = previews[d.id][version.version].theme;
          validateTheme(palette);
          themes.set(theme, palette);
          $('#theme').add(new Option(d.name + ' · pack v' + version.version, theme));
        }
        if (!d.archived) published.set(key, d);
        templates.set(key, {
          origin: key,
          listed: !d.archived && version === d.versions.at(-1),
          variants: data,
          cover: d.cover,
          name: d.name,
          theme,
        });
      }
    }
  } catch {
    error = 'Gallery layouts could not be loaded. You can still import or build from scratch.';
  }

  const fromGallery = templates.get(query.get('design') + '@' + query.get('v'));
  if (query.has('design') && !fromGallery) error = 'That gallery version is unavailable.';
  if (draft && draft.origin === undefined && first(draft.variants)) {
    draft.origin =
      [...templates.values()].find(
        (t) => JSON.stringify(draft.variants) === JSON.stringify(t.variants),
      )?.origin || null;
  }
  const starter = templates.values().next().value;
  const requested = query.get('target');
  const galleryKey =
    fromGallery && resolve(fromGallery.variants, requested)
      ? requested
      : first(fromGallery?.variants || {});
  const initial = draft || starter || { variants: {}, cover: 'ember' };
  const init = (data) => {
    const key =
      data === fromGallery ? galleryKey : data.target || first(data.variants) || phone(false);
    const next = data.variants[resolve(data.variants, key)] || blank();
    return { ...data, target: key, layout: next, selected: selection(next) };
  };
  const customDraft =
    draft &&
    first(draft.variants) &&
    ![...templates.values()].some(
      (t) =>
        JSON.stringify(t.variants) === JSON.stringify(draft.variants) &&
        t.cover === draft.cover &&
        (t.theme || 'dark') === draft.theme,
    );
  if (fromGallery && customDraft) {
    restore(init(draft));
    show(
      '<h2 id="modalHeading">Open ' +
        escape(fromGallery.name) +
        '?</h2><p>You have an edited draft in this browser. Opening this layout replaces the saved draft. Export a copy first if you want to keep it.</p><div class="actions"><button class="button" id="keepDraft">Keep editing</button><button class="button" id="exportDraft">Export draft</button><button class="primary" id="openDesign">Open layout</button></div>',
    );
    $('#keepDraft').onclick = () => modal.close();
    $('#exportDraft').onclick = exportAll;
    $('#openDesign').onclick = () => {
      modal.close();
      startLayout(fromGallery, galleryKey);
    };
  } else restore(init(fromGallery || initial));
  $('main').inert = false;
  $('#projects').disabled = $('#import').disabled = false;
  if (themes.has(query.get('theme'))) {
    $('#theme').value = query.get('theme');
    persist();
    render();
    if ($('#playerFinish').value !== 'theme')
      error = 'Preview theme applied. Choose Theme as the background finish to see its colors.';
  }
  if (query.has('design') || query.has('theme'))
    window.history.replaceState(null, '', location.pathname);
  message(error);
}
start();
