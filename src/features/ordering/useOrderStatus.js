import { useEffect, useState } from 'react';
import { getOrderStatus, ORDER_STATUS_TIMES_MS } from '../../lib/order.js';

const maximumTimeoutMs = 2_147_483_647;

export function useOrderStatus(order) {
  const [status, setStatus] = useState(() => getOrderStatus(order));

  useEffect(() => {
    let timeoutId;

    function updateStatus() {
      const now = Date.now();
      const currentStatus = getOrderStatus(order, now);
      setStatus(currentStatus);

      if (currentStatus !== 'ready') {
        const nextStep = currentStatus === 'confirmed' ? 'preparing' : 'ready';
        const delay = order.placedAt + ORDER_STATUS_TIMES_MS[nextStep] - now;
        timeoutId = window.setTimeout(updateStatus, Math.min(delay, maximumTimeoutMs));
      }
    }

    updateStatus();
    return () => window.clearTimeout(timeoutId);
  }, [order]);

  return status;
}
