import { createContext, useContext, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useMenu } from './useMenu.js';
import { useOrdering } from './useOrdering.js';

const OrderingContext = createContext(null);
const catalogPaths = new Set(['/', '/order', '/cart', '/checkout', '/meal-builder', '/favorites']);

export default function OrderingProvider({ children }) {
  const { pathname } = useLocation();
  const menu = useMenu();
  const { refresh } = menu;
  const ordering = useOrdering(menu.items, refresh);
  const previousPath = useRef(pathname);

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    if (catalogPaths.has(pathname) || pathname.startsWith('/order/') || pathname.startsWith('/my-orders/')) refresh();
  }, [pathname, refresh]);

  return (
    <OrderingContext.Provider value={{ menu, ...ordering }}>
      {children}
    </OrderingContext.Provider>
  );
}

export function useOrderingFlow() {
  const ordering = useContext(OrderingContext);
  if (!ordering) throw new Error('useOrderingFlow must be used within OrderingProvider');
  return ordering;
}
