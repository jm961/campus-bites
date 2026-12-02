import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from './api.js';

export function useApiResource(path) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState(null);
  const refresh = useCallback(() => setVersion((current) => current + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest(path, { signal: controller.signal }).then((data) => {
      if (!controller.signal.aborted) setResult({ path, version, data, error: null });
    }).catch((error) => {
      if (!controller.signal.aborted) setResult({ path, version, data: null, error });
    });
    return () => controller.abort();
  }, [path, version]);

  const current = result?.path === path && result.version === version ? result : null;
  return { data: current?.data, error: current?.error, loading: !current, refresh };
}
