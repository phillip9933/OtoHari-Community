import { preview, icon, escape } from './preview.js';
const $ = (s) => document.querySelector(s);
const repo = 'https://github.com/phillip9933/OtoHari-Community';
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
  savedOnly = false,
  saved = new Set();
try {
  saved = new Set(JSON.parse(localStorage.getItem('otohari-saved') || '[]'));
} catch {}
for (const i of document.querySelectorAll('[data-icon]')) i.outerHTML = icon(i.dataset.icon);
function numbers(d) {
  return (
    '<span class="numbers"><span title="Likes">' +
    icon('heart') +
    (d.likes ?? 0) +
    '</span><span title="File downloads across versions">' +
    icon('download') +
    (d.downloads ?? 0) +
    '</span></span>'
  );
}
function render() {
  const q = $('input').value.toLowerCase().trim(),
    sort = $('select').value;
  const rows = (savedOnly ? [...catalog.designs, ...archived] : catalog.designs).filter(
    (d) =>
      d.kind === kind &&
      (!savedOnly || saved.has(d.id)) &&
      [d.name, d.author, ...d.tags].join(' ').toLowerCase().includes(q),
  );
  rows.sort((a, b) =>
    sort === 'name'
      ? a.name.localeCompare(b.name)
      : sort === 'date'
        ? latest(b).date.localeCompare(latest(a).date)
        : (b[sort] || 0) - (a[sort] || 0),
  );
  $('#status').textContent = rows.length
    ? ''
    : q
      ? 'No designs match your search.'
      : savedOnly
        ? 'No saved designs in this category. Use the bookmark to save one.'
        : kind === 'pack'
          ? 'No packs yet. Submit a layout and a theme together to share a pack.'
          : 'No designs yet.';
  gallery.innerHTML = rows
    .map(
      (d) => `<article>
    <button class="open" data-open="${d.id}">${preview(d.cover, previews[d.id][latest(d).version])}
    <span class="cardTitle">${escape(d.name)}</span></button>
    <button class="save" aria-label="Save ${escape(d.name)}" data-save="${d.id}" aria-pressed="${saved.has(d.id)}">${icon('bookmark')}</button>
    <div class="by"><span>${d.author === 'OtoHari' && !d.ownerId ? (archived.includes(d) ? 'Archived sample' : 'OtoHari built-in') : 'by ' + escape(d.author)}</span>${numbers(d)}</div>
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
function submission(d) {
  const url = new URL(repo + '/issues/new');
  url.searchParams.set('template', 'design.yml');
  if (d) {
    url.searchParams.set('title', 'Update ' + d.name + ' to v' + (latest(d).version + 1));
    url.searchParams.set('design', d.id);
    url.searchParams.set('name', d.name);
    url.searchParams.set('description', d.description);
  }
  return url.href;
}
function detail(d, v = latest(d)) {
  const buttons = v.assets
    .map(
      (a) =>
        `<a class="button primary" href="${escape(a.url)}" download="${a.name}">${icon('download')} Download ${a.role}</a>`,
    )
    .join('');
  const liked = d.issue ? link(repo + '/issues/' + d.issue, icon('heart') + 'Like on GitHub') : '';
  show(`<div class="detail">${preview(d.cover, previews[d.id][v.version])}
  <div class="info"><small>${labels[d.kind]} · ${escape(d.author)}</small>
  <h2 id="heading">${escape(d.name)}</h2>${numbers(d)}<p>${escape(d.description)}</p>
  <small>${d.tags.map(escape).join(' · ')}</small>
  <label>Version <select id="versions">${[...d.versions]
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
  <div class="actions">${d.kind === 'theme' ? '' : '<a class="button" href="builder.html?design=' + d.id + '&amp;v=' + v.version + '">Customize layout</a>'}${buttons}${liked}<button class="button" id="copy">Copy link</button></div>
  ${liked ? '<small>React with a heart on the first post. Counts refresh periodically.</small>' : ''}
  <small>Illustrative preview with sample music. Appearance varies by device.</small>
  <button id="instructions">How to import →</button>
  ${d.ownerId ? '<p><a href="' + escape(submission(d)) + '" target="_blank" rel="noopener">Submit an edit or new version ↗</a></p>' : ''}
  </div></div>`);
  $('#versions').onchange = (e) => {
    detail(d, d.versions[Number(e.target.value) - 1]);
    $('#versions').focus();
  };
  $('#copy').onclick = async (e) => {
    try {
      await navigator.clipboard.writeText(location.href);
      e.target.textContent = 'Link copied';
    } catch {
      e.target.textContent = location.href;
    }
  };
  $('#instructions').onclick = () => help(d);
}
function help(d) {
  show(`<div class="info"><h2 id="heading">How it works</h2>
  <p>Anyone can browse, bookmark and download designs without signing in.</p>
  <h3>Player layouts</h3><p>Download the layout JSON. In Now Playing, open More actions → Edit player layout → Share player layout. Import the file, preview it, then save your layout.</p>
  <h3>App themes</h3><p>Open the theme JSON as text and copy it. In Settings → Appearance &amp; layout → Themes → Edit or share theme, paste it and choose Apply theme.</p>
  <p>Design packs include both files. You can use either one on its own. Save a copy of your current setup before replacing it.</p>
  <h3>Likes and bookmarks</h3><p>Bookmarks stay in this browser. Heart reactions on the linked GitHub post count as public likes. Downloads count individual files across all versions, including repeat downloads.</p>
  <h3>Creator updates</h3><p>Use your GitHub account to submit designs. While a submission is under review, edit it in <a href="${mySubmissions}" target="_blank" rel="noopener">My submissions ↗</a>. Once published, choose <strong>Submit an edit or new version</strong> on the design page using the same account. We review every update.</p>
  ${d ? '<button class="primary" id="back">Back to design</button>' : ''}</div>`);
  if (d) $('#back').onclick = () => detail(d);
}
function submit() {
  show(`<div class="info"><h2 id="heading">Submit a design</h2>
    <p>Use your GitHub account to share a player layout, an app theme or both. Anyone can browse and download without signing in.</p>
    <p>Attach your exported JSON files to the GitHub form. Your submission is public, so remove personal information first.</p>
    <div class="actions">
      ${link(submission(), 'Submit on GitHub ↗', true)}
      ${link(mySubmissions, 'My submissions ↗')}
    </div>
    <h3>Updating a design</h3>
    <p>Edit pending requests in <strong>My submissions</strong>. For a published design, open its gallery page and choose <strong>Submit an edit or new version</strong> with the same GitHub account. We review changes before publishing them.</p>
    </div>`);
}
function account() {
  const login = 'https://github.com/login?return_to=' + encodeURIComponent(mySubmissions);
  show(`<div class="info"><h2 id="heading">My submissions</h2>
  <p>GitHub manages your account. Sign in to see open and closed submissions for layouts, themes and packs.</p>
  <div class="actions">${link(login, 'Sign in with GitHub ↗', true)} ${link(mySubmissions, 'Already signed in? View submissions ↗')}</div>
  <h3>Pending review</h3><p>Open your issue on GitHub and edit the first post to update its files or description.</p>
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
  if (location.hash === '#/submissions') return account();
  const design = [...catalog.designs, ...archived].find((d) => d.id === location.hash.slice(1));
  if (design) detail(design);
  else dialog.close();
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
  try {
    const archive = await get('archive.json');
    archived = archive.designs;
    Object.assign(previews, archive.previews);
  } catch {}
  for (const d of catalog.designs)
    for (const data of Object.values(previews[d.id])) {
      if (data.layout && !data.theme) data.theme = previews.dark?.[1].theme;
    }
  $('#timestamp').textContent =
    'Counts updated ' +
    new Date(catalog.updatedAt).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  $('#saved').onclick = (e) => {
    savedOnly = !savedOnly;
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
  $('input').oninput = $('select').onchange = render;
  gallery.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.open) {
      location.hash = b.dataset.open;
      return;
    }
    const id = b.dataset.save;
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
