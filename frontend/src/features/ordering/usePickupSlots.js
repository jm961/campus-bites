import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api.js';
import { normalizePickupAt } from '../../lib/pickup.js';

export function usePickupSlots(enabled) {
  const [result, setResult] = useState({ slots: [], status: 'loading', error: null });
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => {
    setResult((current) => ({ ...current, status: 'loading', error: null }));
    setVersion((current) => current + 1);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    apiRequest('/api/pickup-slots', { signal: controller.signal }).then(({ slots }) => {
      if (!controller.signal.aborted) {
        setResult({ slots: slots.map(normalizePickupAt).filter(Boolean), status: 'ready', error: null });
      }
    }).catch((error) => {
      if (!controller.signal.aborted) setResult((current) => ({ ...current, status: 'error', error: error.message }));
    });
    return () => controller.abort();
  }, [enabled, version]);

  return { ...result, refresh };
}
