import { isAvailableDish } from './menu.js';

export const MAX_QUANTITY = 9;

const itemIdPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isItemId(value) {
  return typeof value === 'string' && value.length <= 64 && itemIdPattern.test(value);
}

export function sanitizeCart(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value)
    .filter(([id, quantity]) => isItemId(id) && Number.isSafeInteger(quantity) && quantity > 0)
    .map(([id, quantity]) => [id, Math.min(quantity, MAX_QUANTITY)]));
}

export function updateCart(cart, itemId, delta) {
  if (!Number.isSafeInteger(delta) || !isItemId(itemId)) return cart;
  const quantity = Object.hasOwn(cart, itemId) ? cart[itemId] : 0;
  const nextQuantity = Math.min(MAX_QUANTITY, Math.max(0, quantity + delta));
  if (quantity === nextQuantity) return cart;

  const nextCart = { ...cart };
  if (nextQuantity > 0) nextCart[itemId] = nextQuantity;
  else delete nextCart[itemId];
  return nextCart;
}

export function getCartSummary(cart, menu) {
  const items = menu.filter((item) => Object.hasOwn(cart, item.id) && isAvailableDish(item)).map((item) => ({
    ...item,
    quantity: cart[item.id],
    lineTotalCents: item.priceCents * cart[item.id],
  }));

  return {
    items,
    itemCount: items.reduce((count, item) => count + item.quantity, 0),
    totalCents: items.reduce((total, item) => total + item.lineTotalCents, 0),
  };
}

export function checkoutItems(summary) {
  return summary.items.map(({ id, quantity, priceCents }) => ({
    itemId: id, quantity, expectedPriceCents: priceCents,
  })).sort((first, second) => first.itemId.localeCompare(second.itemId));
}
