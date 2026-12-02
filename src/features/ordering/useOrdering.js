import { useEffect, useState } from 'react';
import { createOrder, getCartSummary, updateCart } from '../../lib/order.js';
import { loadOrderingState, saveOrderingState } from '../../lib/storage.js';

export function useOrdering() {
  const [ordering, setOrdering] = useState(loadOrderingState);
  const [storageAvailable, setStorageAvailable] = useState(true);

  useEffect(() => {
    setStorageAvailable(saveOrderingState(ordering));
  }, [ordering]);

  function changeQuantity(itemId, delta) {
    setOrdering((current) => {
      const cart = updateCart(current.cart, itemId, delta);
      return cart === current.cart ? current : { ...current, cart };
    });
  }

  function placeOrder() {
    const placedAt = Date.now();
    setOrdering((current) => {
      const order = createOrder(current.cart, placedAt);
      return order ? { cart: {}, latestOrder: order } : current;
    });
  }

  return {
    cart: ordering.cart,
    latestOrder: ordering.latestOrder,
    summary: getCartSummary(ordering.cart),
    storageAvailable,
    changeQuantity,
    placeOrder,
  };
}
