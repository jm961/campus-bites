import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthProvider.jsx';
import { apiRequest } from '../../lib/api.js';

export function useFulfillmentData(path, interval = 0) {
  const { retrySession } = useAuth();
  const [result, setResult] = useState(null);
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((current) => current + 1), []);
  const current = result?.path === path ? result : null;

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    apiRequest(path, { signal: controller.signal }).then((data) => {
      if (!controller.signal.aborted) setResult({ path, data, error: null });
    }).catch((error) => {
      if (controller.signal.aborted) return;
      if (error.status === 401) void retrySession();
      setResult((previous) => ({ path, data: previous?.path === path ? previous.data : null, error }));
    });
    return () => controller.abort();
  }, [path, version, retrySession]);

  useEffect(() => {
    if (!path || !interval) return;
    function refreshVisible() {
      if (document.visibilityState === 'visible') refresh();
    }
    const timer = window.setInterval(refreshVisible, interval);
    document.addEventListener('visibilitychange', refreshVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshVisible);
    };
  }, [path, interval, refresh]);

  return { data: current?.data, error: current?.error, loading: Boolean(path && !current), refresh };
}
