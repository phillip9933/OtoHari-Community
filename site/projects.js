import { phone, validateVariants, resolve, isWide } from './variants.js';
import { covers } from './validate.js';

const prefix = 'otohari.layout.';
export function projects(storage) {
  function get(id) {
    const item = JSON.parse(storage.getItem(prefix + id));
    if (!item || item.id !== id || typeof item.name !== 'string' || !covers.includes(item.cover))
      throw Error('Layout unavailable.');
    item.target ??= phone(item.wide);
    item.variants ??= { [item.target]: item.layout };
    validateVariants(item.variants);
    if (!resolve(item.variants, item.target)) throw Error('Invalid saved layout.');

    return item;
  }
  function list() {
    const items = [];
    for (let n = 0; n < storage.length; n++) {
      const key = storage.key(n);
      if (!key?.startsWith(prefix)) continue;
      try {
        items.push(get(key.slice(prefix.length)));
      } catch {}
    }
    return items.sort((a, b) => b.updated - a.updated);
  }
  function check(ref) {
    if (ref && get(ref.id).revision !== ref.revision)
      throw Error('This layout changed in another tab. Reopen it or save a new copy.');
  }
  function save(
    {
      name,
      layout,
      cover,
      theme,
      background = 'off',
      origin,
      wide = false,
      target = phone(wide),
      variants = { [target]: layout },
    },
    ref,
  ) {
    name = name.trim();
    if (!name || name.length > 60) throw Error('Enter a name up to 60 characters.');
    validateVariants(variants);
    if (!resolve(variants, target)) throw Error('Choose a saved variant.');
    check(ref);
    const id = ref?.id || crypto.randomUUID();
    const item = {
      id,
      revision: crypto.randomUUID(),
      updated: Date.now(),
      name,
      variants,
      target,
      cover,
      theme,
      background,
      ...(origin ? { origin } : {}),
      wide: isWide(target),
    };
    storage.setItem(prefix + id, JSON.stringify(item));
    return item;
  }
  function remove(ref) {
    check(ref);
    storage.removeItem(prefix + ref.id);
  }
  return { list, save, get, remove };
}
