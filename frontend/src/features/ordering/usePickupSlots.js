import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api.js';
import { normalizePickupAt } from '../../lib/pickup.js';

export function usePickupSlots(enabled = true) {
  const [result, setResult] = useState({ slots: [], status: 'loading', error: null });
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => {
    setResult((current) => ({ ...current, status: 'loading', error: null }));
    setVersion((current) => current + 1);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    apiRequest('/api/pickup-slots', { signal: controller.signal }).then((schedule) => {
      if (!controller.signal.aborted) {
        const slots = schedule.slots.map(normalizePickupAt).filter(Boolean);
        setResult({ ...schedule, slots, status: 'ready', error: null });
      }
    }).catch((error) => {
      if (!controller.signal.aborted) setResult({ slots: [], status: 'error', error: error.message });
    });
    return () => controller.abort();
  }, [enabled, version]);

  useEffect(() => {
    if (!enabled) return;
    function refreshOnReturn() {
      if (document.visibilityState === 'visible') refresh();
    }
    document.addEventListener('visibilitychange', refreshOnReturn);
    return () => document.removeEventListener('visibilitychange', refreshOnReturn);
  }, [enabled, refresh]);

  const available = result.status === 'ready' && !result.isPaused && result.slots.length > 0;
  return { ...result, available, refresh };
}
