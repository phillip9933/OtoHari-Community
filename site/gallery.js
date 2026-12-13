import { likeButton, restoreLikes } from './likes.js';
import { labels as devices, targets, first, resolve, isWide } from './variants.js';
import { preview, icon, escape } from './preview.js';
const $ = (s) => document.querySelector(s);
import { styles, playerStyle, styleTargets } from './styles.js';
import {
  repo,
  creatorPath,
  profile,
  reportLink,
  appIssues,
  components,
  artworkRequest,
} from './community.js';
import { showTransfer, appearanceNote } from './transfer.js';
const mySubmissions = repo + '/issues?q=is%3Aissue%20author%3A%40me';
const dialog = $('dialog'),
  content = $('#content'),
  gallery = $('#gallery');
const labels = { layout: 'Player layout', theme: 'App theme', pack: 'Design pack' };
const latest = (d) => d.versions.at(-1);
let catalog,
  previews,
  archived = [],
  kind = 'layout',
  style = 'all',
  savedOnly = false,
  saved = new Set();
try {
  saved = new Set(JSON.parse(localStorage.getItem('otohari-saved') || '[]'));
} catch {}
for (const i of document.querySelectorAll('[data-icon]')) i.outerHTML = icon(i.dataset.icon);
function numbers(d, interactive = false) {
  const likes =
    (interactive && likeButton(d)) || `<span title="Likes">${icon('heart')}${d.likes ?? 0}</span>`;
  return (
    '<span class="numbers">' +
    likes +
    '<span title="File downloads across versions">' +
    icon('download') +
    (d.downloads ?? 0) +
    '</span></span>'
  );
}
for (const key of targets) $('#layoutFilter').add(new Option(devices[key], key));
function view(d, v = latest(d), requested) {
  const { theme, layouts } = previews[d.id][v.version];
  if (!layouts) return { html: preview(d.cover, { theme }), caption: '' };
  const target = resolve(layouts, requested) ? requested : first(layouts);
  const source = resolve(layouts, target);
  const html = preview(d.cover, {
    theme: theme || previews.dark?.[1].theme,
    layout: layouts[source],
    target,
    wide: isWide(target),
  });
  const caption =
    source !== target
      ? 'Using ' + devices[source]
      : requested && requested !== 'all'
        ? 'Dedicated · ' + devices[target]
        : Object.keys(layouts)
            .map((key) => devices[key])
            .join(' · ');
  return { html, caption, source, target, layouts };
}
function card(d, requested) {
  const { html, caption, layouts, source } = view(d, latest(d), requested);
  return (
    html +
    (caption
      ? '<span class="compatibility"><b>' +
        playerStyle(layouts[source]) +
        '</b> · ' +
        caption +
        '</span>'
      : '')
  );
}
for (const key of ['all', ...styles]) {
  const button = document.createElement('button');
  button.dataset.style = key;
  button.textContent = key === 'all' ? 'All' : key;
  if (key === 'all') button.setAttribute('aria-label', 'All styles');
  button.append(document.createElement('span'));
  button.onclick = () => {
    style = key;
    render();
  };
  $('#styles').append(button);
}
function render() {
  const orientation = $('#layoutFilter').value;
  $('#exactLabel').hidden = orientation === 'all';
  $('.orientation-filter').hidden = kind === 'theme';
  $('.style-bar').hidden = kind === 'theme';
  const q = $('.search input').value.toLowerCase().trim(),
    sort = $('.sort select').value;
  const counts = { all: 0, ...Object.fromEntries(styles.map((key) => [key, 0])) };
  const selected = new Map();
  const rows = (savedOnly ? [...catalog.designs, ...archived] : catalog.designs).filter((d) => {
    if (d.kind !== kind || (savedOnly && !saved.has(d.id))) return false;
    const textMatch = [d.name, d.author, ...d.tags].join(' ').toLowerCase().includes(q);
    if (kind === 'theme') return textMatch;
    const layouts = previews[d.id][latest(d).version].layouts;
    const matches = styleTargets(layouts, orientation, $('#exact').checked);
    if (!textMatch)
      for (const key of matches.keys()) if (!key.toLowerCase().includes(q)) matches.delete(key);
    if (!matches.size) return false;
    counts.all++;
    for (const key of matches.keys()) counts[key]++;
    const chosen = style === 'all' ? matches.values().next().value : matches.get(style);
    if (!chosen) return false;
    selected.set(d.id, orientation === 'all' && chosen === first(layouts) ? 'all' : chosen);
    return true;
  });
  for (const button of $('#styles').children) {
    const key = button.dataset.style;
    button.setAttribute('aria-pressed', style === key);
    button.firstElementChild.textContent = counts[key];
  }
  rows.sort((a, b) =>
    sort === 'name'
      ? a.name.localeCompare(b.name)
      : sort === 'date'
        ? latest(b).date.localeCompare(latest(a).date)
        : (b[sort] || 0) - (a[sort] || 0),
  );
  $('#status').textContent = rows.length
    ? ''
    : kind !== 'theme' && counts.all
      ? 'No ' + style + ' designs match these filters. Choose All to see the other styles.'
      : q
        ? 'No designs match your search.'
        : savedOnly
          ? 'No saved designs in this category. Use the bookmark to save one.'
          : kind === 'pack'
            ? 'No packs in this view. Submit a layout and a theme together to share a pack.'
            : $('#exact').checked && orientation !== 'all'
              ? 'No dedicated layouts here yet. Uncheck Dedicated only to see compatible phone layouts.'
              : 'No designs in this view. Try another device.';
  gallery.innerHTML = rows
    .map(
      (d) => `<article>
    <button class="open" data-open="${d.id}" data-device="${selected.get(d.id) || 'all'}">${card(d, selected.get(d.id))}
    <span class="cardTitle">${escape(d.name)}</span></button>
    <button class="save" aria-label="Save ${escape(d.name)}" data-save="${d.id}" aria-pressed="${saved.has(d.id)}">${icon('bookmark')}</button>
    <div class="by"><span>${byline(d)}</span>${numbers(d, true)}</div>
  </article>`,
    )
    .join('');
}
function show(html) {
  content.innerHTML = html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function link(url, text, primary = false) {
  return (
    '<a class="button ' +
    (primary ? 'primary' : '') +
    '" target="_blank" rel="noopener noreferrer" href="' +
    escape(url) +
    '">' +
    text +
    '</a>'
  );
}
function submission(d, source) {
  const url = new URL(repo + '/issues/new');
  url.searchParams.set('template', 'design.yml');
  if (d) {
    url.searchParams.set('title', 'Update ' + d.name + ' to v' + (latest(d).version + 1));
    url.searchParams.set('design', d.id);
    if (source) url.searchParams.set('target', source);
    url.searchParams.set('name', d.name);
    url.searchParams.set('description', d.description);
  }
  return url.href;
}
function byline(d) {
  const credit = d.ownerId ? '@' + escape(d.author) : 'OtoHari built-in';
  return archived.includes(d)
    ? 'Archived sample'
    : `<a class="credit" href="${creatorPath(d)}">${credit}</a>`;
}
function creatorPage(key) {
  const creator = profile(catalog.designs, key);
  if (!creator)
    return show(
      '<div class="info"><h2 id="heading">Creator unavailable</h2><p>No published designs for this creator.</p></div>',
    );
  const { author, entries, likes, downloads } = creator;
  show(`<div class="info creator-page">
 <small>Creator profile</small>
 <h2 id="heading">${key === 'otohari' ? 'OtoHari' : '@' + escape(author)}</h2>
 <p>${entries.length} ${entries.length === 1 ? 'design' : 'designs'} · ${likes} likes · ${downloads} file downloads</p>
 <div class="actions"><button id="copyProfile" class="button">Copy profile link</button>
 <a class="button" href="${key === 'otohari' ? repo : 'https://github.com/' + encodeURIComponent(author)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a></div>
 ${Object.keys(labels)
   .map((kind) => {
     const rows = entries.filter((d) => d.kind === kind);
     if (!rows.length) return '';
     return `<h3>${{ layout: 'Player layouts', pack: 'Design packs', theme: 'App themes' }[kind]}</h3><div class="profile-grid">${rows.map((d) => `<a class="listing" href="#${d.id}">${card(d)}<b>${escape(d.name)}</b><small>v${latest(d).version}</small>${numbers(d)}</a>`).join('')}</div>`;
   })
   .join('')}</div>`);
  $('#copyProfile').onclick = copyLink;
}
async function copyLink(e) {
  try {
    await navigator.clipboard.writeText(location.href);
    e.target.textContent = 'Link copied';
  } catch {
    e.target.textContent = location.href;
  }
}
function report(d, v, target) {
  show(`<div class="info"><h2 id="heading">Report a design</h2>
 <p><strong>${escape(d.name)} · v${v.version}</strong></p>
 <p>Tell the gallery maintainers about a broken file, inaccurate listing, permission concern or inappropriate content. Your report and GitHub username will be public. Leave out personal information.</p>
 <p>GitHub will open a form with the link to this version. You can review it before submitting.</p>
 <div class="actions">${link(reportLink(d, v, target), 'Open report form ↗', true)}<button id="back" class="button">Back to design</button></div></div>`);
  $('#back').onclick = () => detail(d, v, target);
}
function transfer(d, v, target) {
  const { source, layouts } = view(d, v, target);
  const asset = v.assets.find((a) => a.target === source);
  show(`<div class="info"><h2 id="heading">Send to phone</h2>
 <p>${escape(d.name)} · v${v.version} · ${devices[source]}</p>
 <div class="transfer"></div>
 ${d.kind === 'pack' ? '<p>Transfer the pack’s theme separately using Copy theme JSON.</p>' : ''}
 <div class="actions"><a class="button" href="${escape(asset.url)}" download="${asset.name}">Download layout</a>
 <button class="button" id="back">Back to design</button></div></div>`);
  $('#back').onclick = () => detail(d, v, target);
  showTransfer($('.transfer'), layouts[source], isWide(source));
}

function detail(d, v = latest(d), requested) {
  const { html, target, source, layouts, caption } = view(
    d,
    v,
    requested || first(previews[d.id][v.version].layouts || {}),
  );
  const picker = target
    ? `<label>Preview <select id="deviceTarget">${targets.map((key) => '<option value="' + key + '" ' + (key === target ? 'selected' : '') + (resolve(layouts, key) ? '' : ' disabled') + '>' + devices[key] + '</option>').join('')}</select></label>
    <small class="source">${caption}${source !== target ? ' · Scaled preview. Download and QR use the original phone layout.' : ''}</small>`
    : '';

  const buttons = v.assets
    .filter((a) => a.role === 'theme' || a.target === source)
    .map(
      (a) =>
        `<a class="button primary" href="${escape(a.url)}" download="${a.name}">${icon('download')} Download ${a.target ? devices[source] : 'theme'}</a>`,
    )
    .join('');
  show(`<div class="detail">${html}
  <div class="info"><small>${labels[d.kind]}${source ? ' · ' + playerStyle(layouts[source]) : ''} · ${byline(d)}</small>
  <h2 id="heading">${escape(d.name)}</h2>${numbers(d, true)}<p>${escape(d.description)}</p>
  <small>${d.tags.map(escape).join(' · ')}</small>
  ${picker}<label>Version <select id="versions">${[...d.versions]
    .reverse()
    .map(
      (r) =>
        '<option value="' +
        r.version +
        '" ' +
        (r.version === v.version ? 'selected' : '') +
        '>v' +
        r.version +
        ' · ' +
        r.date +
        '</option>',
    )
    .join('')}</select></label>
  <small>${escape(v.notes)}</small>
  ${layouts?.[source]?.appearance ? `<p class="hint">${appearanceNote(layouts[source])}</p>` : ''}
  <div class="actions">${d.kind === 'theme' ? (v === latest(d) ? '<a class="button" href="builder.html?theme=' + d.id + '">Preview in builder</a>' : '') : '<a class="button" href="builder.html?design=' + d.id + '&amp;v=' + v.version + '&amp;target=' + target + '">Customize layout</a><button class="button" id="sendPhone">Send to phone</button>'}${buttons}${d.kind === 'layout' ? '' : '<button class="button" id="copyTheme">Copy theme JSON</button>'}<button class="button" id="copy">Copy link</button></div>
  ${d.niceId ? '<small>Tap the heart above to like this design. Each tap counts.</small>' : ''}
  <small>Illustrative preview with sample music. Appearance varies by device.</small>
  <div class="actions"><button id="instructions">How to import →</button><button id="report">Report a design</button></div>
  ${d.ownerId ? '<p><a href="' + escape(submission(d, source)) + '" target="_blank" rel="noopener">Submit an edit or new version ↗</a></p>' : ''}
  </div></div>`);
  function select(version, key, focus) {
    const device = view(d, version, key).target;
    history.replaceState(
      null,
      '',
      '#' + d.id + '/v' + version.version + (device ? '/' + device : ''),
    );
    detail(d, version, device);
    $(focus).focus({ preventScroll: true });
  }
  $('#versions').onchange = (e) =>
    select(d.versions[Number(e.target.value) - 1], target, '#versions');
  if (target) $('#deviceTarget').onchange = (e) => select(v, e.target.value, '#deviceTarget');
  if ($('#copyTheme'))
    $('#copyTheme').onclick = async (e) => {
      const json = JSON.stringify(previews[d.id][v.version].theme);
      try {
        await navigator.clipboard.writeText(json);
        e.target.textContent = 'Theme copied';
      } catch {
        const field = document.createElement('textarea');
        field.readOnly = true;
        field.setAttribute('aria-label', 'Theme JSON to copy');
        field.value = json;
        e.target.replaceWith(field);
        field.select();
      }
    };
  $('#copy').onclick = copyLink;
  $('#report').onclick = () => report(d, v, target);
  if ($('#sendPhone')) $('#sendPhone').onclick = () => transfer(d, v, target);
  $('#instructions').onclick = () => help(d, v, target);
}
function artworkFAQ() {
  show(`<div class="info artwork-faq">
    <small>Player artwork FAQ</small>
    <h2 id="heading">Request a new style</h2>
    <h3>Can I add my own component artwork?</h3>
    <p>Gallery layouts arrange the components already in OtoHari. A new cassette shell, turntable, CD player or control design needs to be built into the app. You can suggest an idea without drawing it first.</p>
    <h3>Can I contribute a design?</h3>
    <p>Yes. Attach a mockup you have permission to share, or link to a reference. For artwork you’re offering to OtoHari, include the creator, credit and permission to adapt and distribute it. GitHub issues are public.</p>
    <h3>When will it be available?</h3>
    <p>The OtoHari team reviews requests in the main app repository. Accepted artwork becomes available after implementation, testing and an app release. There’s no guaranteed release date.</p>
    <label>Component <select id="component">${components.map((name) => '<option>' + name + '</option>').join('')}</select></label>
    <div class="actions">
      <a class="button primary" id="requestArt" target="_blank" rel="noopener noreferrer">Open OtoHari issue template ↗</a>
      ${link(appIssues + '?q=is%3Aissue+%22Player+artwork%22+in%3Atitle', 'Browse requests ↗')}
    </div>
    <small>Review the template and replace the prompts on GitHub before submitting.</small>
  </div>`);
  const select = $('#component');
  if (styles.includes(style)) select.value = style === 'Standard' ? 'Cover artwork' : style;
  select.onchange = () => ($('#requestArt').href = artworkRequest(select.value));
  select.onchange();
}
function help(d, v, target) {
  show(`<div class="info"><h2 id="heading">How it works</h2>
  <p>Anyone can browse, bookmark and download designs without signing in.</p>
  <h3>Player styles</h3><p>Filter layouts and packs by Standard, Cassette, Record or CD. The style follows the artwork on the selected device. To suggest a new component design, see the <a href="#/artwork">player artwork FAQ</a>.</p>
  <h3>Device compatibility</h3><p>Choose a device to see dedicated variants and compatible phone layouts. Tablets can use the matching phone orientation. TV can use phone landscape. Select Dedicated only to hide scaled previews. Automatic device switching is planned for the native rewrite.</p>
  <h3>Player layouts</h3><p>Use Send to phone for a QR code or download the layout JSON. In Now Playing, open More actions → Edit player layout. Select Portrait or Wide, then Layout library → Import → Photograph QR code or Choose layout file. Review the layout, choose Load into editor, then Apply layout.</p>
  <h3>App themes</h3><p>Choose Copy theme JSON, or open the downloaded file as text and copy it. In Settings → Appearance &amp; layout → Themes → Edit or share theme, paste it and choose Apply theme.</p>
  <p>Design packs include both files. You can use either one on its own. Save a copy of your current setup before replacing it.</p>
  <h3>Likes and bookmarks</h3><p>Bookmarks stay in this browser. Tap a heart here or in the builder to like a published design. Each tap counts and cannot be undone. Nice receives the page address and your network request when you like a design. Totals refresh periodically. Downloads count individual files across all versions, including repeat downloads. Using a QR code, copying a theme or opening a preview does not add to the download count.</p>
  <h3>Creators and reports</h3><p>Select a creator’s name to see their published designs. To flag a problem, open the relevant version and choose Report a design. Reports go to a public GitHub issue for review.</p>
  <h3>Creator updates</h3><p>Use your GitHub account to submit designs. While a submission is under review, edit it in <a href="${mySubmissions}" target="_blank" rel="noopener">My submissions ↗</a>. Once published, choose <strong>Submit an edit or new version</strong> on the design page using the same account. We review every update.</p>
  ${d ? '<button class="primary" id="back">Back to design</button>' : ''}</div>`);
  if (d) $('#back').onclick = () => detail(d, v, target);
}
function submit() {
  show(`<div class="info"><h2 id="heading">Submit a design</h2>
    <p>Use your GitHub account to share a player layout, an app theme or both. Anyone can browse and download without signing in.</p>
    <p>Use Export all variants in the builder to submit several screens together. Attach your exported JSON files to the GitHub form. Your submission is public, so remove personal information first.</p>
    <div class="actions">
      ${link(submission(), 'Submit on GitHub ↗', true)}
      ${link(mySubmissions, 'My submissions ↗')}
    </div>
    <p>Have an idea for new component artwork? <a href="#/artwork">Request a player style in OtoHari</a>.</p>
    <h3>Updating a design</h3>
    <p>Edit pending requests in <strong>My submissions</strong>. For a published design, open its gallery page and choose <strong>Submit an edit or new version</strong> with the same GitHub account. We review changes before publishing them.</p>
    </div>`);
}
function account() {
  const login = 'https://github.com/login?return_to=' + encodeURIComponent(mySubmissions);
  show(`<div class="info"><h2 id="heading">My submissions</h2>
  <p>GitHub manages your account. Sign in to see open and closed submissions for layouts, themes and packs.</p>
  <div class="actions">${link(login, 'Sign in with GitHub ↗', true)} ${link(mySubmissions, 'Already signed in? View submissions ↗')}</div>
  <h3>Pending review</h3><p>Open your submission on GitHub and edit the first post to update its files or description. Your issue list may also include public reports you filed.</p>
  <h3>Published designs</h3><p>Find your design by GitHub username and choose <strong>Submit an edit or new version</strong>. Use the account that first submitted it.</p>
  <input id="creator" aria-label="GitHub username" placeholder="GitHub username" autocomplete="off" maxlength="39"><div id="mine" class="actions" aria-live="polite"></div>
  <p>Private layouts saved in this browser are in the <a href="builder.html">builder</a> under My layouts.</p></div>`);
  $('#creator').oninput = (e) => {
    const user = e.target.value.trim().replace(/^@/, '').toLowerCase();
    const matches =
      catalog?.designs.filter((d) => d.ownerId && d.author.toLowerCase() === user) || [];
    $('#mine').innerHTML = !user
      ? ''
      : matches
          .map(
            (d) =>
              `<a class="button" href="#${d.id}">${escape(d.name)} · ${labels[d.kind]} v${latest(d).version}</a>`,
          )
          .join('') || 'No published designs for this username.';
  };
}
function route() {
  const creator = /^#\/creator\/(otohari|[1-9]\d*)$/.exec(location.hash);
  if (creator) return creatorPage(creator[1]);
  if (location.hash === '#/artwork') return artworkFAQ();
  if (location.hash === '#/submissions') return account();
  if (!location.hash) {
    dialog.close();
    return;
  }
  const match = /^#([a-z0-9-]+)(?:\/v([1-9]\d*)(?:\/([a-z-]+))?)?$/.exec(location.hash);
  const design = [...catalog.designs, ...archived].find((d) => d.id === match?.[1]);
  const version =
    design &&
    (match[2] ? design.versions.find((v) => String(v.version) === match[2]) : latest(design));
  if (
    version &&
    (!match[3] || resolve(previews[design.id][version.version].layouts || {}, match[3]))
  )
    detail(design, version, match[3]);
  else
    show(
      `<div class="info"><h2 id="heading">Design unavailable</h2><p>This design or version could not be found.</p>${design ? '<a href="#' + design.id + '">View latest version</a>' : ''}</div>`,
    );
}
dialog.onclose = () => {
  content.replaceChildren();
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
};
$('#close').onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};
$('#help').onclick = () => help();
$('#submit').onclick = submit;
$('#account').onclick = () => {
  location.hash = '/submissions';
};
async function load() {
  const get = async (name) => {
    const r = await fetch(name, { cache: 'no-cache' });
    if (!r.ok) throw Error();
    return r.json();
  };
  [catalog, { previews }] = await Promise.all([get('catalog.json'), get('previews.json')]);
  restoreLikes(catalog.designs);
  try {
    const archive = await get('archive.json');
    archived = archive.designs;
    Object.assign(previews, archive.previews);
  } catch {}
  $('#timestamp').textContent =
    'Counts updated ' +
    new Date(catalog.updatedAt).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  $('#saved').onclick = (e) => {
    savedOnly = !savedOnly;
    if (savedOnly) {
      $('#layoutFilter').value = 'all';
      style = 'all';
    }
    e.currentTarget.setAttribute('aria-pressed', savedOnly);
    render();
  };
  $('#tabs').onclick = (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    kind = button.dataset.kind;
    for (const b of $('#tabs').children) b.setAttribute('aria-pressed', b === button);
    render();
  };
  $('.search input').oninput =
    $('.sort select').onchange =
    $('#layoutFilter').onchange =
    $('#exact').onchange =
      render;
  gallery.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.open) {
      const key = b.dataset.device;
      const design = [...catalog.designs, ...archived].find((d) => d.id === b.dataset.open);
      location.hash =
        design.id +
        (kind !== 'theme' && key !== 'all' ? '/v' + latest(design).version + '/' + key : '');
      return;
    }
    const id = b.dataset.save;
    if (!id) return;
    if (saved.has(id)) saved.delete(id);
    else saved.add(id);
    render();
    $(`[data-save="${id}"]`)?.focus({ preventScroll: true });
    try {
      localStorage.setItem('otohari-saved', JSON.stringify([...saved]));
    } catch {
      $('#status').textContent = 'Bookmarks are only available until you close this page.';
    }
  };
  window.onhashchange = route;
  render();
  route();
}
load().catch(() => {
  $('#status').textContent = 'Could not load designs. Refresh the page to try again.';
});
