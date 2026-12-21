import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api.js';
import { mealSteps } from '../../data/menu.js';

function photosFromDishes(items) {
  const labels = new Map();
  for (const { id, imageKey, name } of items) {
    if (imageKey && (id === imageKey || !labels.has(imageKey))) labels.set(imageKey, name);
  }
  return Array.from(labels, ([key, label]) => ({ key, label }));
}

export function useMenu() {
  const [menu, setMenu] = useState({ items: [], categories: [], photos: [], status: 'loading', error: null });
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => {
    setMenu((current) => ({ ...current, status: 'loading', error: null }));
    setVersion((current) => current + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest('/api/menu', { signal: controller.signal }).then(({ items, categories, photos }) => {
      if (controller.signal.aborted) return;
      // Pages can be released before the API starts returning the photo library.
      setMenu({
        items,
        categories: categories ?? [...new Set([...mealSteps, ...items].map((item) => item.category))],
        photos: photos ?? photosFromDishes(items),
        status: 'ready',
        error: null,
      });
    }).catch((error) => {
      if (!controller.signal.aborted) setMenu((previous) => ({ ...previous, status: 'error', error: error.message }));
    });
    return () => controller.abort();
  }, [version]);

  return { ...menu, refresh };
}
