import { isItemId, MAX_CART_LINES, MAX_QUANTITY, sanitizeCart } from './cart.js';
import { checkoutExtras, MAX_ORDER_NOTE_LENGTH } from './checkout.js';
import { isUuid } from './ids.js';
import { normalizeModifiers } from './modifiers.js';
import { normalizePickupAt } from './pickup.js';

const previousKey = 'campus-bites:cart:v2';

export function draftKey(ownerId) {
  return `campus-bites:cart:v3:${ownerId ?? 'guest'}`;
}

function sanitizeAttempt(attempt) {
  if (!isUuid(attempt?.requestId) || !isUuid(attempt?.userId)
    || !Array.isArray(attempt.items) || !attempt.items.length || attempt.items.length > MAX_CART_LINES) return null;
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

export function loadDraft(ownerId, storage) {
  try {
    const target = storage === undefined ? globalThis.window?.localStorage : storage;
    const saved = target?.getItem(draftKey(ownerId));
    if (saved) {
      const draft = sanitizeDraft(JSON.parse(saved));
      return draft.attempt && draft.attempt.userId !== ownerId ? sanitizeDraft(null) : draft;
    }
    // The old shared cart has no reliable owner unless checkout was already in progress.
    if (ownerId) {
      const previous = sanitizeDraft(JSON.parse(target?.getItem(previousKey) ?? 'null'));
      if (previous.attempt?.userId === ownerId) return previous;
    }
  } catch {
    // Storage can be blocked or contain malformed data.
  }
  return sanitizeDraft(null);
}

export function saveDraft(ownerId, draft, storage) {
  try {
    const target = storage === undefined ? globalThis.window?.localStorage : storage;
    if (!target || (draft.attempt && draft.attempt.userId !== ownerId)) return false;
    target.setItem(draftKey(ownerId), JSON.stringify(sanitizeDraft(draft)));
    return true;
  } catch {
    return false;
  }
}

// Keep the guest draft available across sign-in even when the browser blocks writes.
export function createDraftStore(storage) {
  let guestInMemory = null;

  function open(user) {
    const guest = guestInMemory ?? loadDraft(null, storage);
    if (!user) return { draft: guest };

    const saved = loadDraft(user.id, storage);
    if (user.role !== 'customer' || !Object.keys(guest.cart).length) return { draft: saved };
    if (saved.attempt) return { draft: saved, pendingRetry: true };
    if (Object.keys(saved.cart).length) return { draft: saved, alternative: guest };
    return { draft: guest };
  }

  function save(ownerId, draft) {
    const saved = saveDraft(ownerId, draft, storage);
    if (!ownerId) guestInMemory = saved ? null : draft;
    return saved;
  }

  function clearGuest() {
    guestInMemory = null;
    try {
      const target = storage === undefined ? globalThis.window?.localStorage : storage;
      target?.removeItem(draftKey(null));
    } catch {
      guestInMemory = sanitizeDraft(null);
    }
  }

  return { open, save, clearGuest };
}
