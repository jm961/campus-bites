import { isItemId, MAX_QUANTITY, sanitizeCart } from './cart.js';

const CART_KEY = 'campus-bites:cart:v2';
const LEGACY_KEY = 'campus-bites:ordering:v1';
const idPattern = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;

function sanitizeAttempt(attempt) {
  if (!idPattern.test(attempt?.requestId ?? '') || !idPattern.test(attempt?.userId ?? '')
    || !Array.isArray(attempt.items) || !attempt.items.length || attempt.items.length > 50) return null;
  if (!attempt.items.every((item) => isItemId(item?.itemId)
    && Number.isSafeInteger(item.quantity) && item.quantity >= 1 && item.quantity <= MAX_QUANTITY
    && Number.isSafeInteger(item.expectedPriceCents) && item.expectedPriceCents > 0)) return null;

  return {
    requestId: attempt.requestId,
    userId: attempt.userId,
    items: attempt.items.map(({ itemId, quantity, expectedPriceCents }) => ({ itemId, quantity, expectedPriceCents })),
  };
}

function sanitizeDraft(value) {
  return {
    cart: sanitizeCart(value?.cart),
    attempt: sanitizeAttempt(value?.attempt),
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
