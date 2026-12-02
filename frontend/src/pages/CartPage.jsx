import { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthProvider.jsx';
import Cart from '../features/ordering/Cart.jsx';
import { useOrderingFlow } from '../features/ordering/OrderingProvider.jsx';
import PickupOptions from '../features/ordering/PickupOptions.jsx';
import { usePickupSlots } from '../features/ordering/usePickupSlots.js';
import { isAvailableDish } from '../lib/menu.js';

export default function CartPage() {
  const { user, status } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const { menu, cart, summary, pickupAt, storageAvailable, submitting, error, retryUserId, changeQuantity, changePickupAt, placeOrder } = useOrderingFlow();
  const [scheduled, setScheduled] = useState(() => Boolean(pickupAt));
  const active = useRef(false);
  const pendingCheckout = !!user && retryUserId === user.id;
  const canRetry = pendingCheckout && scheduled === Boolean(pickupAt);
  const hasCheckout = summary.itemCount > 0 || pendingCheckout;
  const pickupSlots = usePickupSlots(scheduled && hasCheckout);
  const refreshPickupSlots = pickupSlots.refresh;
  const invalidPickup = scheduled && (pickupSlots.status !== 'ready' || !pickupSlots.slots.includes(pickupAt));
  const soldOutItems = menu.items.filter((item) => !isAvailableDish(item) && Object.hasOwn(cart, item.id));
  const reorder = state?.reorder;

  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  useEffect(() => {
    if (error?.code === 'PICKUP_SLOT_UNAVAILABLE') refreshPickupSlots();
  }, [error, refreshPickupSlots]);

  function changePickupMode(nextScheduled) {
    setScheduled(nextScheduled);
    if (nextScheduled) refreshPickupSlots();
    else changePickupAt(null);
  }

  async function handleCheckout() {
    if (!user) {
      navigate('/login', { state: { returnTo: '/cart' } });
      return;
    }
    const order = await placeOrder(user.id);
    if (order && active.current) navigate(`/my-orders/${order.id}`);
  }

  let checkoutLabel = user ? 'Place order' : 'Sign in to order';
  if (canRetry) checkoutLabel = 'Retry checkout';
  if (submitting) checkoutLabel = 'Placing order…';
  if (user?.role === 'admin') checkoutLabel = 'Customer checkout';
  const checkoutDisabled = submitting || status === 'loading' || user?.role === 'admin'
    || (!canRetry && (menu.status !== 'ready' || !summary.itemCount || soldOutItems.length > 0 || invalidPickup));

  return (
    <div className="site-container pt-[clamp(2rem,4.5vw,4.5rem)] pb-[clamp(3.5rem,7vw,6rem)] leading-[normal]">
      <div className="mx-auto max-w-2xl">
        <header className="mb-5 flex flex-wrap items-baseline justify-between gap-3">
          <h1 id="cart-heading" className="font-heading text-[clamp(3.75rem,8.5vw,7rem)] leading-[0.89] font-extrabold tracking-[-0.025em] uppercase">Your cart</h1>
          <Link className="text-link" to="/order"><ArrowLeft size={17} aria-hidden="true" /> Browse the menu</Link>
        </header>

        {reorder && (
          <div className="mb-4 rounded-lg border border-rule bg-[#fffdf7] p-4 text-sm" role="status">
            <p>{reorder.addedCount > 0
              ? `${reorder.addedCount} ${reorder.addedCount === 1 ? 'item' : 'items'} added at current menu prices.`
              : 'No items were added from this order.'}</p>
            {reorder.skippedCount > 0 && <p className="mt-1 text-muted">{reorder.skippedCount} {reorder.skippedCount === 1 ? 'item was' : 'items were'} skipped because of availability or the cart quantity limit.</p>}
          </div>
        )}

        <Cart
          summary={summary}
          menu={menu}
          soldOutItems={soldOutItems}
          canRetry={canRetry}
          onRemoveSoldOut={(id) => changeQuantity(id, -cart[id])}
          onChange={changeQuantity}
          onPlaceOrder={handleCheckout}
          storageAvailable={storageAvailable}
          submitting={submitting}
          checkoutLabel={checkoutLabel}
          checkoutDisabled={checkoutDisabled}
          error={error?.message}
          pickupOptions={hasCheckout && (
            <PickupOptions
              pickupAt={pickupAt}
              scheduled={scheduled}
              disabled={submitting}
              canRetry={canRetry}
              result={pickupSlots}
              onModeChange={changePickupMode}
              onPickupAtChange={changePickupAt}
            />
          )}
        />
      </div>
    </div>
  );
}
