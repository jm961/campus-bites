import { isAvailableDish } from './menu.js';
import { configuredModifiers, modifierKey, normalizeModifiers } from './modifiers.js';

export const MAX_QUANTITY = 9;
export const MAX_CART_LINES = 50;
export const MAX_CONFIGURED_PRICE_CENTS = 1_000_000;

const itemIdPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isItemId(value) {
  return typeof value === 'string' && value.length <= 64 && itemIdPattern.test(value);
}

export function makeCartLineKey(itemId, modifiers) {
  const selections = normalizeModifiers(modifiers);
  if (!isItemId(itemId) || !selections) return null;
  return selections.length ? `${itemId}|${modifierKey(selections)}` : itemId;
}

export function parseCartLineKey(key) {
  if (typeof key !== 'string' || key.length > 6_400) return null;
  const [itemId, encoded, extra] = key.split('|');
  if (!isItemId(itemId) || extra !== undefined) return null;
  if (encoded === undefined) return { itemId, modifiers: [] };
  const pairs = encoded.split(',').map((pair) => {
    const [groupId, optionId, extraSegment] = pair.split('.');
    return extraSegment === undefined ? { groupId, optionId } : null;
  });
  const modifiers = normalizeModifiers(pairs);
  return modifiers?.length && modifierKey(modifiers) === encoded ? { itemId, modifiers } : null;
}

export function sanitizeCart(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value)
    .filter(([id, quantity]) => parseCartLineKey(id) && Number.isSafeInteger(quantity) && quantity > 0)
    .map(([id, quantity]) => [id, Math.min(quantity, MAX_QUANTITY)]));
}

export function updateCart(cart, lineKey, delta) {
  if (!Number.isSafeInteger(delta) || !parseCartLineKey(lineKey)) return cart;
  const quantity = Object.hasOwn(cart, lineKey) ? cart[lineKey] : 0;
  if (!quantity && delta > 0 && Object.keys(cart).length >= MAX_CART_LINES) return cart;
  const nextQuantity = Math.min(MAX_QUANTITY, Math.max(0, quantity + delta));
  if (quantity === nextQuantity) return cart;

  const nextCart = { ...cart };
  if (nextQuantity > 0) nextCart[lineKey] = nextQuantity;
  else delete nextCart[lineKey];
  return nextCart;
}

export function addMealToCart(cart, itemIds) {
  let nextCart = cart;
  for (const itemId of itemIds) {
    const updated = updateCart(nextCart, itemId, 1);
    if (updated === nextCart) return cart;
    nextCart = updated;
  }
  return nextCart;
}

export function replaceCartLine(cart, previousKey, nextKey) {
  const previousItem = parseCartLineKey(previousKey)?.itemId;
  const nextItem = parseCartLineKey(nextKey)?.itemId;
  if (previousKey === nextKey || !Object.hasOwn(cart, previousKey) || !previousItem || previousItem !== nextItem) return cart;
  const quantity = cart[previousKey] + (Object.hasOwn(cart, nextKey) ? cart[nextKey] : 0);
  if (quantity > MAX_QUANTITY) return cart;
  const nextCart = { ...cart, [nextKey]: quantity };
  delete nextCart[previousKey];
  return nextCart;
}

export function getCartSummary(cart, menu) {
  const catalog = new Map(menu.map((item, position) => [item.id, { item, position }]));
  const items = [];
  const unavailableItems = [];
  for (const [lineKey, quantity] of Object.entries(cart)) {
    const line = parseCartLineKey(lineKey);
    if (!line) continue;
    const item = catalog.get(line.itemId)?.item;
    const modifiers = item && configuredModifiers(item, line.modifiers);
    const reason = !item ? 'No longer on the menu' : !isAvailableDish(item) ? 'Sold out' : !modifiers ? 'Options have changed' : null;
    if (reason) {
      unavailableItems.push({ lineKey, itemId: line.itemId, name: item?.name ?? line.itemId.replaceAll('-', ' '), quantity, reason,
        canEditOptions: reason === 'Options have changed' && item.modifierGroups?.length > 0 });
      continue;
    }

    const priceCents = item.priceCents + modifiers.reduce((total, option) => total + option.priceCents, 0);
    if (priceCents > MAX_CONFIGURED_PRICE_CENTS) {
      unavailableItems.push({ lineKey, itemId: item.id, name: item.name, quantity, reason: 'Options have changed' });
      continue;
    }
    items.push({ ...item, lineKey, quantity, modifiers, priceCents, lineTotalCents: priceCents * quantity });
  }
  items.sort((first, second) => catalog.get(first.id).position - catalog.get(second.id).position);

  return {
    items,
    unavailableItems,
    itemCount: items.reduce((count, item) => count + item.quantity, 0),
    totalCents: items.reduce((total, item) => total + item.lineTotalCents, 0),
  };
}

export function checkoutItems(summary) {
  return summary.items.map(({ id, quantity, priceCents, modifiers }) => ({
    itemId: id, quantity, expectedPriceCents: priceCents,
    ...(modifiers?.length ? { modifiers: normalizeModifiers(modifiers) } : {}),
  })).sort((first, second) => (
    first.itemId.localeCompare(second.itemId) || modifierKey(first.modifiers ?? []).localeCompare(modifierKey(second.modifiers ?? []))
  ));
}
