import { sanitizeCart, sanitizeOrder } from './order.js';

const STORAGE_KEY = 'campus-bites:ordering:v1';

function getStorage(storage) {
  return storage === undefined ? globalThis.window?.localStorage : storage;
}

function sanitizeState(state) {
  return {
    cart: sanitizeCart(state?.cart),
    latestOrder: sanitizeOrder(state?.latestOrder),
  };
}

export function loadOrderingState(storage) {
  try {
    const stored = getStorage(storage)?.getItem(STORAGE_KEY);
    return sanitizeState(stored ? JSON.parse(stored) : null);
  } catch {
    return sanitizeState(null);
  }
}

export function saveOrderingState(state, storage) {
  try {
    const target = getStorage(storage);
    if (!target) return false;

    target.setItem(STORAGE_KEY, JSON.stringify(sanitizeState(state)));
    return true;
  } catch {
    return false;
  }
}
