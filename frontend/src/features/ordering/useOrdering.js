import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../../lib/api.js';
import { checkoutItems, getCartSummary, updateCart } from '../../lib/cart.js';
import { loadDraft, saveDraft } from '../../lib/storage.js';

export function useOrdering(menu, refreshMenu) {
  const [draft, setDraft] = useState(loadDraft);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const submittingRef = useRef(false);
  const summary = getCartSummary(draft.cart, menu);

  useEffect(() => {
    setStorageAvailable(saveDraft(draft));
  }, [draft]);

  function changeQuantity(itemId, delta) {
    if (submittingRef.current) return;
    setError(null);
    setDraft((current) => {
      const cart = updateCart(current.cart, itemId, delta);
      return cart === current.cart ? current : { ...current, cart, attempt: null };
    });
  }

  function changePickupAt(pickupAt) {
    if (submittingRef.current) return;
    setError(null);
    setDraft((current) => current.pickupAt === pickupAt ? current : { ...current, pickupAt, attempt: null });
  }

  async function placeOrder(userId) {
    if (submittingRef.current) return null;
    const existingAttempt = draft.attempt?.userId === userId ? draft.attempt : null;
    const items = existingAttempt?.items ?? checkoutItems(summary);
    if (!items.length) return null;

    const attempt = existingAttempt ?? { requestId: crypto.randomUUID(), items, userId, pickupAt: draft.pickupAt };
    const pendingDraft = { ...draft, attempt };
    submittingRef.current = true;
    setSubmitting(true);
    setError(null);
    // Write the retry key before sending the request so a refresh can recover an ambiguous checkout.
    setStorageAvailable(saveDraft(pendingDraft));
    setDraft(pendingDraft);

    try {
      const { order } = await apiRequest('/api/orders', {
        method: 'POST',
        body: {
          requestId: attempt.requestId,
          items: attempt.items,
          ...(attempt.pickupAt ? { pickupAt: attempt.pickupAt } : {}),
        },
      });
      setDraft({ cart: {}, pickupAt: null, attempt: null });
      return order;
    } catch (problem) {
      setError(problem);
      if (['PRICE_CHANGED', 'MENU_CHANGED'].includes(problem.code)) {
        setDraft((current) => ({ ...current, attempt: null }));
        refreshMenu();
      }
      if (problem.code === 'PICKUP_SLOT_UNAVAILABLE') {
        setDraft((current) => ({ ...current, pickupAt: null, attempt: null }));
      }
      return null;
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return {
    cart: draft.cart, pickupAt: draft.pickupAt, summary, storageAvailable, submitting, error,
    retryUserId: draft.attempt?.userId, changeQuantity, changePickupAt, placeOrder,
  };
}
