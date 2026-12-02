import { updateCart } from './cart.js';
import { isAvailableDish } from './menu.js';

const maxOrderLines = 50;

export function planReorder(receiptItems, cart, menu) {
  const availableIds = new Set(menu.filter(isAvailableDish).map(({ id }) => id));
  let lines = Object.keys(cart).filter((id) => availableIds.has(id)).length;
  let nextCart = cart;
  let addedCount = 0;
  let skippedCount = 0;
  const additions = [];

  for (const { itemId, quantity } of receiptItems) {
    const currentQuantity = Object.hasOwn(nextCart, itemId) ? nextCart[itemId] : 0;
    if (!availableIds.has(itemId) || (!currentQuantity && lines >= maxOrderLines)) {
      skippedCount += quantity;
      continue;
    }

    nextCart = updateCart(nextCart, itemId, quantity);
    const added = (nextCart[itemId] ?? 0) - currentQuantity;
    skippedCount += quantity - added;
    if (added > 0) {
      additions.push({ itemId, quantity: added });
      addedCount += added;
      if (!currentQuantity) lines += 1;
    }
  }

  return { additions, addedCount, skippedCount };
}
