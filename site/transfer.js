import { encode } from './editor.js';

// The app reads a compact layout compressed with raw DEFLATE, then base64url.
export async function qrPayload(layout) {
  const json = encode(layout);
  if (typeof CompressionStream === 'undefined')
    throw Error('QR transfer is unavailable in this browser. Use the JSON file instead.');
  const stream = new Blob([json]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  const compressed = new Uint8Array(await new Response(stream).arrayBuffer());
  const payload =
    'OTOHARI1:' +
    btoa(String.fromCharCode(...compressed))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replace(/=+$/, '');
  if (payload.length > 1200)
    throw Error(
      'This layout is too large for one OtoHari QR code. Transfer the JSON file instead.',
    );
  return payload;
}
export function appearanceNote(layout) {
  const options = layout?.appearance;
  if (!options) return '';
  const names = [];
  if (options.deckColor || options.tapeColor) names.push('custom player colors');
  if (options.knobOnly) names.push('knob-only mode');
  return (
    'App JSON and QR omit ' +
    names.join(' and ') +
    '. Use Save or Export all variants in the builder to keep these settings.'
  );
}
export async function showTransfer(container, layout, wide) {
  container.innerHTML = `<p>In Now Playing, open More actions → Edit player layout → <strong>${wide ? 'Wide' : 'Portrait'}</strong> → Layout library → Import → Photograph QR code. Review the layout, load it and choose Apply layout.</p>
 ${layout.appearance ? `<p class="hint">${appearanceNote(layout)}</p>` : ''}
 <p role="status">Preparing QR code…</p>
 <canvas hidden aria-label="OtoHari layout QR code"></canvas>
 <button hidden class="button" type="button">Save QR image</button>
 <p class="hint">Anyone who scans this code can read the layout, including custom text. It is generated on this device.</p>`;
  const status = container.querySelector('[role=status]');
  try {
    const [payload, { default: qr }] = await Promise.all([
      qrPayload(layout),
      import('./vendor/qr.js'),
    ]);
    const grid = qr(payload, 'raw', { border: 4, ecc: 'high' });
    const canvas = container.querySelector('canvas');
    const step = Math.ceil(1000 / grid.length);
    canvas.width = canvas.height = grid.length * step;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#101410';
    grid.forEach((row, y) =>
      row.forEach((filled, x) => {
        if (filled) ctx.fillRect(x * step, y * step, step, step);
      }),
    );
    const button = container.querySelector('button');
    button.onclick = () => {
      canvas.toBlob((blob) => {
        if (!blob) return;
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'otohari-' + (wide ? 'wide' : 'portrait') + '.png';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      });
    };
    status.remove();
    canvas.hidden = button.hidden = false;
  } catch (error) {
    status.textContent = error.message.startsWith('This layout is too large')
      ? error.message
      : 'QR transfer is unavailable. Use the JSON file instead.';
  }
}
