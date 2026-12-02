import { useEffect, useRef } from 'react';
import { MapPin } from 'lucide-react';
import Cart from '../features/ordering/Cart.jsx';
import Menu from '../features/ordering/Menu.jsx';
import OrderTracker from '../features/ordering/OrderTracker.jsx';
import { useOrdering } from '../features/ordering/useOrdering.js';
import './order.css';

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
    <div className="container order-page">
      <header className="order-intro">
        <h1>Order lunch</h1>
        <p><MapPin size={19} aria-hidden="true" /> Pickup at the campus café counter</p>
      </header>

      <div className="order-layout">
        <Menu
          cart={cart}
          itemCount={summary.itemCount}
          onChangeQuantity={changeQuantity}
          onViewCart={viewCart}
        />

        <div className="order-sidebar">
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
