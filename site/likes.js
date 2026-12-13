import { icon, escape } from './preview.js';

const counters = new Map();
const valid = (id) => /^n_[a-zA-Z0-9_-]+$/.test(id);
export async function sendLikes(id, count) {
  if (!valid(id) || !Number.isInteger(count) || count < 1 || count > 20)
    throw Error('Invalid tap batch');
  const response = await fetch('https://api.nice.sbs/api/v1/nice/' + id + '/multi', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    body: JSON.stringify({ count, referrer: location.origin + location.pathname }),
    keepalive: true,
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok)
    throw Error(
      response.status === 429 ? 'Slow down and try again later.' : 'Could not confirm likes.',
    );
  const result = await response.json();
  if (
    !result.success ||
    result.added !== count ||
    !Number.isSafeInteger(result.count) ||
    result.count < count
  )
    throw Error('Unconfirmed');
  return result.count;
}
function counter(d) {
  const id = d.niceId;
  if (!counters.has(id)) {
    const key = 'otohari.likes.' + id;
    try {
      const cached = Number(localStorage.getItem(key));
      if (Number.isSafeInteger(cached)) d.likes = Math.max(d.likes ?? 0, cached);
    } catch {}
    counters.set(id, { d, key, queued: 0, sending: 0 });
  }
  return counters.get(id);
}
export function restoreLikes(designs) {
  for (const d of designs) if (valid(d.niceId)) counter(d);
}
const total = (state) => (state.d.likes ?? 0) + state.queued + state.sending;
export function likeButton(d, named = false) {
  if (!valid(d?.niceId)) return '';
  const state = counter(d);
  return `<button type="button" class="like" data-like="${d.niceId}" title="Tap again to add another like" aria-label="Like ${escape(d.name)} · tap again to add another like">${icon('heart')}${named ? '<span>Like ' + escape(d.name) + '</span>' : ''}<span class="count" aria-live="polite">${total(state)}</span></button>`;
}
function paint(state, error = '') {
  for (const b of document.querySelectorAll('[data-like="' + state.d.niceId + '"]')) {
    b.querySelector('.count').textContent = total(state);
    b.classList.toggle('cheering', !!(state.sending + state.queued));
    let status = b.parentElement.querySelector('.like-error');
    if (error && !status) {
      status = document.createElement('span');
      status.className = 'like-error';
      status.role = 'alert';
      b.after(status);
    }
    if (status) {
      if (error) status.textContent = error;
      else status.remove();
    }
  }
}
async function flush(state) {
  if (state.sending || !state.queued) return;
  const { d, key } = state;
  state.sending = Math.min(20, state.queued);
  state.queued -= state.sending;
  let error = '';
  try {
    d.likes = Math.max(
      d.likes ?? 0,
      (await sendLikes(d.niceId, state.sending)) + (d.legacyLikes ?? 0),
    );
    try {
      localStorage.setItem(key, d.likes);
    } catch {}
  } catch (e) {
    state.queued = 0;
    error = e.message.startsWith('Slow down') ? e.message : 'Likes unconfirmed. Try again later.';
  }
  state.sending = 0;
  paint(state, error);
  if (state.queued) schedule(state);
}
function schedule(state) {
  clearTimeout(state.timer);
  state.timer = setTimeout(() => flush(state), state.queued >= 20 ? 0 : 360);
}
if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    const state = counters.get(e.target.closest('[data-like]')?.dataset.like);
    if (!state) return;
    state.queued++;
    paint(state);
    schedule(state);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) for (const state of counters.values()) flush(state);
  });
}
