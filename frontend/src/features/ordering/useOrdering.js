import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../../lib/api.js';
import { addMealToCart, checkoutItems, getCartSummary, replaceCartLine, updateCart } from '../../lib/cart.js';
import { checkoutExtras } from '../../lib/checkout.js';
import { draftKey, loadDraft } from '../../lib/storage.js';
import { useAuth } from '../auth/AuthProvider.jsx';

export function useOrdering(menu, refreshMenu, store, initialDraft) {
  const { user, retrySession } = useAuth();
  const ownerId = user?.id;
  const [draft, setDraft] = useState(initialDraft);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const submittingRef = useRef(false);
  const persistedDraft = useRef(ownerId ? null : initialDraft);
  const summary = getCartSummary(draft.cart, menu);

  useEffect(() => {
    // Never echo another tab's update back over a more recent edit.
    if (persistedDraft.current === draft) return;
    persistedDraft.current = draft;
    setStorageAvailable(store.save(ownerId, draft));
  }, [draft, ownerId, store]);

  useEffect(() => {
    if (ownerId) store.clearGuest();
    function syncCart(event) {
      if (event.key !== draftKey(ownerId) || submittingRef.current) return;
      const updated = loadDraft(ownerId);
      persistedDraft.current = updated;
      setDraft(updated);
      setError(null);
    }
    window.addEventListener('storage', syncCart);
    return () => window.removeEventListener('storage', syncCart);
  }, [ownerId, store]);

  function changeQuantity(itemId, delta) {
    if (submittingRef.current) return;
    setError(null);
    setDraft((current) => {
      const cart = updateCart(current.cart, itemId, delta);
      return cart === current.cart ? current : { ...current, cart, attempt: null };
    });
  }

  function addMeal(itemIds) {
    if (submittingRef.current || addMealToCart(draft.cart, itemIds) === draft.cart) return false;
    setError(null);
    setDraft((current) => {
      const cart = addMealToCart(current.cart, itemIds);
      return cart === current.cart ? current : { ...current, cart, attempt: null };
    });
    return true;
  }

  function changeConfiguration(previousKey, nextKey) {
    if (submittingRef.current || !Object.hasOwn(draft.cart, previousKey)) return false;
    if (previousKey === nextKey) return true;
    if (replaceCartLine(draft.cart, previousKey, nextKey) === draft.cart) return false;
    setError(null);
    setDraft((current) => {
      const cart = replaceCartLine(current.cart, previousKey, nextKey);
      return cart === current.cart ? current : { ...current, cart, attempt: null };
    });
    return true;
  }

  function changeCheckoutField(field, value) {
    if (submittingRef.current) return;
    setError(null);
    setDraft((current) => current[field] === value ? current : { ...current, [field]: value, attempt: null });
  }

  async function placeOrder(userId) {
    if (submittingRef.current || !ownerId || userId !== ownerId) return null;
    const existingAttempt = draft.attempt?.userId === userId ? draft.attempt : null;
    const items = existingAttempt?.items ?? checkoutItems(summary);
    if (!items.length) return null;

    const attempt = existingAttempt ?? {
      requestId: crypto.randomUUID(), items, userId, pickupAt: draft.pickupAt, ...checkoutExtras(draft),
    };
    const pendingDraft = { ...draft, attempt };
    submittingRef.current = true;
    setSubmitting(true);
    setError(null);
    // Write the retry key before sending the request so a refresh can recover an ambiguous checkout.
    persistedDraft.current = pendingDraft;
    setStorageAvailable(store.save(ownerId, pendingDraft));
    setDraft(pendingDraft);

    try {
      const { order } = await apiRequest('/api/orders', {
        method: 'POST',
        body: {
          requestId: attempt.requestId,
          items: attempt.items,
          ...(attempt.pickupAt ? { pickupAt: attempt.pickupAt } : {}),
          ...checkoutExtras(attempt),
        },
      });
      setDraft({ cart: {}, pickupAt: null, attempt: null });
      return order;
    } catch (problem) {
      if (problem.status === 401) void retrySession();
      setError(problem);
      if (['PRICE_CHANGED', 'MENU_CHANGED'].includes(problem.code)) {
        setDraft((current) => ({ ...current, attempt: null }));
        refreshMenu();
      }
      if (problem.code === 'PICKUP_SLOT_UNAVAILABLE') {
        setDraft((current) => ({ ...current, pickupAt: null, attempt: null }));
      }
      if (['ORDERING_PAUSED', 'MEAL_PLAN_INELIGIBLE', 'MEAL_PLAN_EXHAUSTED'].includes(problem.code)) {
        setDraft((current) => ({ ...current, attempt: null }));
      }
      return null;
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return {
    cart: draft.cart, pickupAt: draft.pickupAt, note: draft.note ?? '', paymentMethod: draft.paymentMethod ?? 'demo',
    summary, storageAvailable, submitting, error, retryUserId: draft.attempt?.userId, changeQuantity, changeConfiguration, addMeal, placeOrder,
    changePickupAt: (value) => changeCheckoutField('pickupAt', value),
    changeNote: (value) => changeCheckoutField('note', value),
    changePaymentMethod: (value) => changeCheckoutField('paymentMethod', value),
  };
}
