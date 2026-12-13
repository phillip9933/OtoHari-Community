import { validateAppearanceMap } from './validate.js';
import { encode } from './editor.js';

export const labels = {
  'phone-portrait': 'Phone portrait',
  'phone-landscape': 'Phone landscape',
  'tablet-portrait': 'Tablet portrait',
  'tablet-landscape': 'Tablet landscape',
  tv: 'TV',
};
export const targets = Object.keys(labels);
export const isWide = (key) => key === 'tv' || key.endsWith('-landscape');
export const phone = (wide) => (wide ? 'phone-landscape' : 'phone-portrait');
export const first = (layouts) => targets.find((key) => layouts[key]);
export function resolve(layouts, target, exact = false) {
  if (!targets.includes(target)) return;
  if (layouts[target]) return target;
  const fallback = phone(isWide(target));
  if (!exact && layouts[fallback]) return fallback;
}

export const format = 'otohari-layout-variants';
export const maxBytes = 336 * 1024;
export function validateVariants(layouts) {
  if (
    !layouts ||
    typeof layouts !== 'object' ||
    Array.isArray(layouts) ||
    !Object.keys(layouts).length
  )
    throw Error('Include at least one device layout.');
  for (const [target, layout] of Object.entries(layouts)) {
    if (!targets.includes(target)) throw Error('Unknown layout target.');
    encode(layout);
  }
  return layouts;
}
export function bundle(layouts) {
  const data = { format, version: 1, layouts: {} };
  for (const [key, { appearance, ...layout }] of Object.entries(validateVariants(layouts))) {
    data.layouts[key] = layout;
    if (appearance) (data.appearance ??= {})[key] = appearance;
  }
  return JSON.stringify(data);
}
export function parseBundle(bytes) {
  if (bytes.length > maxBytes) throw Error('The variant file exceeds 336 KiB.');
  const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  if (
    data?.format !== format ||
    data.version !== 1 ||
    Object.keys(data).some((key) => !['format', 'version', 'layouts', 'appearance'].includes(key))
  )
    throw Error('Choose an OtoHari variant file (version 1).');
  // Never allow builder fields embedded inside a raw v3 layout.
  for (const layout of Object.values(data.layouts ?? {}))
    if (layout?.appearance !== undefined) throw Error('Put appearance alongside layouts.');
  if ('appearance' in data) {
    validateAppearanceMap(data.appearance);
    for (const [key, options] of Object.entries(data.appearance)) {
      if (!targets.includes(key) || !data.layouts?.[key])
        throw Error('Missing layout for appearance');
      data.layouts[key].appearance = options;
    }
  }
  return validateVariants(data.layouts);
}
