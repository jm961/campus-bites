import { useEffect, useRef } from 'react';
import { MapPin } from 'lucide-react';
import Cart from '../features/ordering/Cart.jsx';
import Menu from '../features/ordering/Menu.jsx';
import OrderTracker from '../features/ordering/OrderTracker.jsx';
import { useOrdering } from '../features/ordering/useOrdering.js';

export default function Order() {
  const { cart, latestOrder, summary, storageAvailable, changeQuantity, placeOrder } = useOrdering();
  const cartRef = useRef(null);
  const trackerRef = useRef(null);
  const shouldFocusTracker = useRef(false);

  useEffect(() => {
    if (shouldFocusTracker.current && latestOrder) {
      shouldFocusTracker.current = false;
      trackerRef.current?.focus();
    }
  }, [latestOrder]);

  function handleCheckout() {
    shouldFocusTracker.current = true;
    placeOrder();
  }

  function viewCart() {
    cartRef.current?.focus({ preventScroll: true });
    cartRef.current?.scrollIntoView({ block: 'start' });
  }

  return (
    <div className="site-container pt-[clamp(2rem,4.5vw,4.5rem)] pb-[clamp(3.5rem,7vw,6rem)] leading-[normal]">
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-[0.8rem] border-b border-rule pb-[clamp(1.1rem,2.8vw,1.8rem)]">
        <h1 className="font-heading text-[clamp(3.75rem,8.5vw,7rem)] leading-[0.89] font-extrabold tracking-[-0.025em] uppercase">Order lunch</h1>
        <p className="flex items-center gap-[0.45rem] text-[0.9rem] font-semibold text-muted">
          <MapPin className="shrink-0 text-brand" size={19} aria-hidden="true" /> Pickup at the campus café counter
        </p>
      </header>

      <div className="mt-[clamp(1.25rem,3vw,2.25rem)] grid grid-cols-1 items-start gap-[clamp(1.75rem,4vw,3.5rem)] min-[821px]:grid-cols-[minmax(0,1fr)_minmax(17rem,21rem)]">
        <Menu
          cart={cart}
          itemCount={summary.itemCount}
          onChangeQuantity={changeQuantity}
          onViewCart={viewCart}
        />

        <div className="grid gap-4
          [@media(min-width:821px)_and_(min-height:680px)]:sticky
          [@media(min-width:821px)_and_(min-height:680px)]:top-4
          [@media(min-width:821px)_and_(min-height:680px)]:max-h-[calc(100svh_-_2rem)]
          [@media(min-width:821px)_and_(min-height:680px)]:overflow-y-auto
          [@media(min-width:821px)_and_(min-height:680px)]:overscroll-contain">
          {latestOrder && (
            <OrderTracker key={latestOrder.id} order={latestOrder} trackerRef={trackerRef} />
          )}
          <Cart
            summary={summary}
            cartRef={cartRef}
            onChange={changeQuantity}
            onPlaceOrder={handleCheckout}
            storageAvailable={storageAvailable}
          />
        </div>
      </div>
    </div>
  );
}
