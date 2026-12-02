import { isItemId, MAX_QUANTITY, sanitizeCart } from './cart.js';
import { isUuid } from './ids.js';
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

  return {
    requestId: attempt.requestId,
    userId: attempt.userId,
    pickupAt,
    items: attempt.items.map(({ itemId, quantity, expectedPriceCents }) => ({ itemId, quantity, expectedPriceCents })),
  };
}

function sanitizeDraft(value) {
  const attempt = sanitizeAttempt(value?.attempt);
  return {
    cart: sanitizeCart(value?.cart),
    pickupAt: attempt ? attempt.pickupAt : normalizePickupAt(value?.pickupAt),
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
