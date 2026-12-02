import { isItemId, MAX_QUANTITY, sanitizeCart } from './cart.js';
import { checkoutExtras, MAX_ORDER_NOTE_LENGTH } from './checkout.js';
import { isUuid } from './ids.js';
import { normalizeModifiers } from './modifiers.js';
import { normalizePickupAt } from './pickup.js';

const CART_KEY = 'campus-bites:cart:v2';
const LEGACY_KEY = 'campus-bites:ordering:v1';
function sanitizeAttempt(attempt) {
  if (!isUuid(attempt?.requestId) || !isUuid(attempt?.userId)
    || !Array.isArray(attempt.items) || !attempt.items.length || attempt.items.length > 50) return null;
  if (!attempt.items.every((item) => isItemId(item?.itemId)
    && Number.isSafeInteger(item.quantity) && item.quantity >= 1 && item.quantity <= MAX_QUANTITY
    && Number.isSafeInteger(item.expectedPriceCents) && item.expectedPriceCents > 0)) return null;

  const pickupAt = normalizePickupAt(attempt.pickupAt);
  if (attempt.pickupAt != null && !pickupAt) return null;
  if (attempt.note != null && (typeof attempt.note !== 'string' || attempt.note.length > MAX_ORDER_NOTE_LENGTH)) return null;
  if (attempt.paymentMethod != null && !['demo', 'meal_swipe'].includes(attempt.paymentMethod)) return null;

  const items = attempt.items.map(({ itemId, quantity, expectedPriceCents, modifiers }) => {
    const selections = normalizeModifiers(modifiers);
    if (!selections) return null;
    return { itemId, quantity, expectedPriceCents, ...(selections.length ? { modifiers: selections } : {}) };
  });
  if (items.includes(null)) return null;

  return {
    requestId: attempt.requestId,
    userId: attempt.userId,
    pickupAt,
    items,
    ...checkoutExtras(attempt),
  };
}

function sanitizeDraft(value) {
  const attempt = sanitizeAttempt(value?.attempt);
  return {
    cart: sanitizeCart(value?.cart),
    pickupAt: attempt ? attempt.pickupAt : normalizePickupAt(value?.pickupAt),
    ...checkoutExtras(attempt ?? value),
    attempt,
  };
}

export function loadDraft(storage) {
  try {
    const target = storage === undefined ? globalThis.window?.localStorage : storage;
    const saved = target?.getItem(CART_KEY) ?? target?.getItem(LEGACY_KEY);
    return sanitizeDraft(saved ? JSON.parse(saved) : null);
  } catch {
    return sanitizeDraft(null);
  }
}

export function saveDraft(draft, storage) {
  try {
    const target = storage === undefined ? globalThis.window?.localStorage : storage;
    if (!target) return false;
    target.setItem(CART_KEY, JSON.stringify(sanitizeDraft(draft)));
    return true;
  } catch {
    return false;
  }
}
