import { useEffect, useState } from 'react';
import { isItemId } from '../../lib/cart.js';

const storageKey = 'campus-bites:favorites:v1';

function loadFavorites() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(storageKey));
    return new Set(Array.isArray(saved) ? saved.filter(isItemId) : []);
  } catch {
    return new Set();
  }
}

export function useFavorites() {
  const [ids, setIds] = useState(loadFavorites);
  const [storageAvailable, setStorageAvailable] = useState(true);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify([...ids]));
      setStorageAvailable(true);
    } catch {
      setStorageAvailable(false);
    }
  }, [ids]);

  function toggle(id) {
    if (!isItemId(id)) return;
    setIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return { ids, toggle, storageAvailable };
}
