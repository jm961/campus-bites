import { createContext, useContext, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { createDraftStore } from '../../lib/storage.js';
import { useAuth } from '../auth/AuthProvider.jsx';
import CartChoice from './CartChoice.jsx';
import { useMenu } from './useMenu.js';
import { useOrdering } from './useOrdering.js';

const OrderingContext = createContext(null);
const catalogPaths = new Set(['/', '/order', '/cart', '/checkout', '/meal-builder', '/favorites', '/nutrition']);

export default function OrderingProvider({ children }) {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const [store] = useState(createDraftStore);
  const menu = useMenu();
  const { refresh } = menu;
  const previousPath = useRef(pathname);

  useLayoutEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    if (catalogPaths.has(pathname) || pathname.startsWith('/order/') || pathname.startsWith('/my-orders/')) refresh();
  }, [pathname, refresh]);

  // A change of account also discards transient errors and in-flight UI state.
  return (
    <OrderingSession key={user?.id ?? 'guest'} store={store} menu={menu}>
      {children}
    </OrderingSession>
  );
}

function OrderingSession({ store, menu, children }) {
  const { user } = useAuth();
  const [session] = useState(() => store.open(user));
  const [selected, select] = useState(session.alternative || session.pendingRetry ? null : session.draft);

  if (!selected) {
    return <CartChoice saved={session.draft} guest={session.alternative} menu={menu.items} onSelect={select} />;
  }

  return <CurrentOrder menu={menu} store={store} initialDraft={selected}>{children}</CurrentOrder>;
}

function CurrentOrder({ menu, store, initialDraft, children }) {
  const ordering = useOrdering(menu.items, menu.refresh, store, initialDraft);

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
