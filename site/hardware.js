// Static previews adapted from the OtoHari 1.8 player (see vendor/otohari/LICENSE).
const windowPath = 'M.2 .15 H.8 Q.8625 .15 .9 .2 A.5 .5 0 1 1 .1 .2 Q.1375 .15 .2 .15 Z';
let sequence = 0;
function cd({ cdDesign = 'clear', mediaLabel = 'artwork' }, immersive, img, text) {
  const portable = cdDesign === 'portable';
  const aperture = 'oh-window-' + ++sequence;
  const trim = portable
    ? `<svg class="oh-window-trim" viewBox="0 0 1 1">
    <defs><clipPath id="${aperture}" clipPathUnits="objectBoundingBox"><path d="${windowPath}"/></clipPath></defs>
    <path d="${windowPath}" fill="#091014" stroke="#ffffff42" stroke-width=".023"/>
    <path d="${windowPath}" fill="none" stroke="#0b0f11" stroke-width=".014"/>
  </svg>`
    : '';
  return `<div class="oh-chassis${immersive ? ' oh-immerse' : ''}" data-cd-design="${cdDesign}">
    <div class="oh-lid">${trim}
      <div class="oh-well" ${portable ? `style="clip-path:url(#${aperture})"` : ''}>
        <div class="oh-disc" data-label="${mediaLabel}">
          ${mediaLabel === 'artwork' ? `<div class="oh-print">${img}</div>` : ''}
          <div class="oh-text">${text}</div>
        </div>
        <span class="oh-hub"></span>
      </div>
      ${portable ? '<span class="oh-portable-mark">オトハリ</span><img class="oh-compact-disc-mark" alt="" src="vendor/otohari/compact-disc-digital-audio.svg">' : ''}
      <span class="oh-hinge oh-left"></span><span class="oh-hinge oh-right"></span><span class="oh-lid-catch"></span>
    </div>
    <div class="oh-panel"><span class="oh-vents"></span><span class="oh-indicator"></span></div>
  </div>`;
}
function tape(
  { cassetteDesign = 'original', mediaLabel = 'artwork', mediaOrientation },
  full,
  img,
  text,
) {
  const vertical = mediaOrientation === 'vertical';
  return `<div class="oh-chassis${full ? ' oh-externalControls' : ''}${vertical ? ' oh-vertical' : ''}" data-cassette-design="${cassetteDesign}">
    <div class="oh-cassette" data-label="${mediaLabel}">
      <span class="oh-fastener oh-start"></span><span class="oh-fastener oh-end"></span>
      <div class="oh-label">${mediaLabel === 'artwork' ? `<div class="oh-thumb">${img}</div>` : ''}<div class="oh-title">${text}</div></div>
      <div class="oh-window"><div class="oh-reel" style="--pack:43.6%"><span></span></div><div class="oh-reel" style="--pack:39.4%"><span></span></div></div>
      ${vertical ? '<div class="oh-tape-spec"><b>A</b><i></i><span>STEREO</span><strong>90</strong></div>' : ''}
      <div class="oh-head"><i></i><i></i><i></i></div>
    </div>
    ${full ? '' : '<div class="oh-panel"><span class="oh-indicator"></span><span class="oh-vents"></span><span class="knob"></span></div>'}
  </div>`;
}
function turntable(
  { deckDesign = 'classic', armDesign = 'classic', recordCoverage = 'label' },
  immersive,
  img,
) {
  return `<div class="oh-turntable-assembly">
    <div class="oh-turntable${immersive && deckDesign === 'halo' ? ' oh-cropped' : ''}" data-deck="${deckDesign}" data-arm="${armDesign}">
      <div class="oh-stage" style="--arm-angle:${armDesign === 'listening-room' ? 16.74 : 22.05}deg">
        <div class="oh-platter">
          <div class="oh-vinyl" data-coverage="${recordCoverage}"><div class="oh-sleeve">${img}</div></div>
          <span class="oh-sheen"></span><span class="oh-spindle"></span>
        </div>
        <span class="oh-pivot"></span>
        <span class="oh-arm"><span class="oh-arm-face"><span class="oh-counterweight"></span><span class="oh-shaft"></span><span class="oh-cartridge"></span></span></span>
        <span class="oh-power"></span>
      </div>
    </div>
  </div>`;
}
export function hardware(s, cover, [title, artist], wide) {
  const {
    artworkStyle: style,
    artworkFinish = 'theme',
    cassetteDesign = 'original',
    mediaOrientation = 'horizontal',
    cdDesign = 'clear',
    deckDesign = 'classic',
  } = s;
  const mechanism = style === 'record' ? 'turntable' : style;
  const full = s.artworkBehind && s.grid.w === 30 && s.grid.h === 40;
  const immersed = full && !wide;
  const img = '<img class="oh-cover" alt="" src="art/' + cover + '.svg">';
  const text = `<strong>${title}</strong><small>${artist}</small>`;
  let badge = '',
    deck,
    attributes;
  if (mechanism === 'cd') {
    if (immersed && cdDesign === 'portable') badge = '<div class="oh-portable-housing"></div>';
    deck = cd(s, immersed, img, text);
    attributes = `data-cd-design="${cdDesign}"`;
  } else if (mechanism === 'cassette') {
    if (immersed && mediaOrientation === 'vertical')
      badge = `<div class="oh-tape-badge" data-shell="${cassetteDesign}"><b>オトハリ</b><span>${cassetteDesign === 'deck' ? 'STEREO RECORDER' : cassetteDesign === 'portable' ? 'STEREO' : 'AUTO REVERSE'}</span></div>`;
    deck = tape(s, full, img, text);
    attributes = `data-media-orientation="${mediaOrientation}"`;
  } else {
    deck = turntable(s, immersed, img);
    attributes = `data-deck="${deckDesign}"`;
  }
  return `<div aria-hidden="true" class="oh-artwork${full ? ' oh-full' : ''}${wide ? ' oh-wide' : ''}" data-finish="${artworkFinish}" data-mechanism="${mechanism}" ${attributes}>${badge}<div class="oh-mechanism-frame">${deck}</div></div>`;
}
