import { makeCartLineKey, MAX_CART_LINES, parseCartLineKey, updateCart } from './cart.js';
import { isAvailableDish } from './menu.js';
import { configuredModifiers, normalizeModifiers } from './modifiers.js';

export function planReorder(receiptItems, cart, menu) {
  const available = new Map(menu.filter(isAvailableDish).map((item) => [item.id, item]));
  let lines = Object.keys(cart).filter((lineKey) => available.has(parseCartLineKey(lineKey)?.itemId)).length;
  let nextCart = cart;
  let addedCount = 0;
  let skippedCount = 0;
  const additions = [];

  for (const { itemId, quantity, modifiers } of receiptItems) {
    const item = available.get(itemId);
    const selections = normalizeModifiers(modifiers);
    const lineKey = makeCartLineKey(itemId, selections);
    const currentQuantity = lineKey && Object.hasOwn(nextCart, lineKey) ? nextCart[lineKey] : 0;
    if (!item || !lineKey || !configuredModifiers(item, selections) || (!currentQuantity && lines >= MAX_CART_LINES)) {
      skippedCount += quantity;
      continue;
    }

    nextCart = updateCart(nextCart, lineKey, quantity);
    const added = (nextCart[lineKey] ?? 0) - currentQuantity;
    skippedCount += quantity - added;
    if (added > 0) {
      additions.push({ itemId, quantity: added, ...(lineKey === itemId ? {} : { lineKey }) });
      addedCount += added;
      if (!currentQuantity) lines += 1;
    }
  }

  return { additions, addedCount, skippedCount };
}
