import { MENU } from '../data/menu.js';

export const MAX_QUANTITY = 9;
export const ORDER_STATUS_TIMES_MS = Object.freeze({ preparing: 20_000, ready: 50_000 });

export function sanitizeCart(value) {
  const cart = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return cart;

  for (const { id } of MENU) {
    if (!Object.hasOwn(value, id)) continue;

    const quantity = value[id];
    if (Number.isSafeInteger(quantity) && quantity > 0) {
      cart[id] = Math.min(quantity, MAX_QUANTITY);
    }
  }

  return cart;
}

export function updateCart(cart, itemId, delta) {
  if (!Number.isSafeInteger(delta) || delta === 0 || !MENU.some(({ id }) => id === itemId)) {
    return cart;
  }

  const nextCart = sanitizeCart(cart);
  const quantity = nextCart[itemId] ?? 0;
  const nextQuantity = Math.max(0, Math.min(quantity + delta, MAX_QUANTITY));

  if (nextQuantity === quantity) return cart;
  if (nextQuantity > 0) {
    nextCart[itemId] = nextQuantity;
  } else {
    delete nextCart[itemId];
  }

  return nextCart;
}

function getTotals(items) {
  let itemCount = 0;
  let totalCents = 0;

  for (const { quantity, lineTotalCents } of items) {
    itemCount += quantity;
    totalCents += lineTotalCents;
  }

  return { itemCount, totalCents };
}

export function getCartSummary(cart) {
  const quantities = sanitizeCart(cart);
  const items = [];

  for (const item of MENU) {
    const quantity = quantities[item.id];
    if (quantity) {
      items.push({ ...item, quantity, lineTotalCents: item.priceCents * quantity });
    }
  }

  return { items, ...getTotals(items) };
}

function isTimestamp(value) {
  return Number.isSafeInteger(value) && value >= 0 && Number.isFinite(new Date(value).getTime());
}

function makeOrder(id, placedAt, items) {
  const totals = getTotals(items);
  if (!Number.isSafeInteger(totals.totalCents)) return null;

  return Object.freeze({
    id,
    placedAt,
    items: Object.freeze(items.map((item) => Object.freeze(item))),
    ...totals,
  });
}

export function createOrder(cart, now = Date.now()) {
  if (!isTimestamp(now)) return null;

  const { items } = getCartSummary(cart);
  if (!items.length) return null;

  const orderItems = items.map(({ id, name, priceCents, quantity, lineTotalCents }) => ({
    id,
    name,
    priceCents,
    quantity,
    lineTotalCents,
  }));

  return makeOrder(`CB-${now.toString(36).toUpperCase()}`, now, orderItems);
}

export function sanitizeOrder(value) {
  if (!value || typeof value.id !== 'string' || !/^CB-[0-9A-Z]+$/.test(value.id)
    || !isTimestamp(value.placedAt) || !Array.isArray(value.items) || !value.items.length) {
    return null;
  }

  const seen = new Set();
  const items = [];

  for (const entry of value.items) {
    const { id, name, priceCents, quantity } = entry ?? {};
    if (typeof id !== 'string' || !id.trim() || seen.has(id)
      || typeof name !== 'string' || !name.trim()
      || !Number.isSafeInteger(priceCents) || priceCents <= 0
      || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      return null;
    }

    seen.add(id);
    items.push({ id, name, priceCents, quantity, lineTotalCents: priceCents * quantity });
  }

  return makeOrder(value.id, value.placedAt, items);
}

export function getOrderStatus(order, now = Date.now()) {
  if (!order) return null;

  const elapsed = now - order.placedAt;
  if (elapsed >= ORDER_STATUS_TIMES_MS.ready) return 'ready';
  if (elapsed >= ORDER_STATUS_TIMES_MS.preparing) return 'preparing';
  return 'confirmed';
}
