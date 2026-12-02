import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api.js';

export function useMenu() {
  const [menu, setMenu] = useState({ items: [], status: 'loading', error: null });
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => {
    setMenu((current) => ({ ...current, status: 'loading', error: null }));
    setVersion((current) => current + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest('/api/menu', { signal: controller.signal }).then(({ items }) => {
      if (!controller.signal.aborted) setMenu({ items, status: 'ready', error: null });
    }).catch((error) => {
      if (!controller.signal.aborted) setMenu((previous) => ({ ...previous, status: 'error', error: error.message }));
    });
    return () => controller.abort();
  }, [version]);

  return { ...menu, refresh };
}
