import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api.js';

export function useTrackedOrder(orderId, initialOrder) {
  const [result, setResult] = useState(null);
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((current) => current + 1), []);
  const current = result?.orderId === orderId ? result : null;
  const order = current?.order ?? initialOrder;
  const active = order?.status === 'received' || order?.status === 'preparing';

  useEffect(() => {
    if (!orderId) return;
    const controller = new AbortController();
    apiRequest(`/api/orders/${orderId}`, { signal: controller.signal }).then(({ order }) => {
      if (!controller.signal.aborted) setResult({ orderId, order, error: null });
    }).catch((error) => {
      if (!controller.signal.aborted) setResult((previous) => ({
        orderId, order: previous?.orderId === orderId ? previous.order : null, error: error.message,
      }));
    });
    return () => controller.abort();
  }, [orderId, version]);

  useEffect(() => {
    if (!active) return;
    function refreshVisibleOrder() {
      if (document.visibilityState === 'visible') refresh();
    }
    const timer = window.setInterval(refreshVisibleOrder, 15_000);
    document.addEventListener('visibilitychange', refreshVisibleOrder);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshVisibleOrder);
    };
  }, [active, refresh]);

  return { order, error: current?.error, refresh };
}
