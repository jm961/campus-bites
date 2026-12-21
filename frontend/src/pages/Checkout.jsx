import { ArrowLeft, ArrowRight, ShoppingBag } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { mealSteps } from '../data/menu.js';
import { useAuth } from '../features/auth/AuthProvider.jsx';
import MenuImage from '../features/ordering/MenuImage.jsx';
import ModifierList from '../features/ordering/ModifierList.jsx';
import { useOrderingFlow } from '../features/ordering/OrderingProvider.jsx';
import PickupOptions from '../features/ordering/PickupOptions.jsx';
import { usePickupSlots } from '../features/ordering/usePickupSlots.js';
import { apiRequest } from '../lib/api.js';
import { MAX_ORDER_NOTE_LENGTH } from '../lib/checkout.js';
import { formatPrice } from '../lib/format.js';

function isMealCombo(items) {
  const categories = new Set(items.map(({ category }) => category));
  return items.length === mealSteps.length && items.every(({ modifiers, quantity }) => quantity === 1 && !modifiers.length)
    && mealSteps.every(({ category }) => categories.has(category));
}

const paymentChoice = 'flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-rule px-3 py-2 has-checked:border-brand has-checked:bg-paper has-disabled:text-muted';

export default function Checkout() {
  const { user, status } = useAuth();
  const navigate = useNavigate();
  const { cart, menu, summary, pickupAt, note, paymentMethod, submitting, error, retryUserId, changePickupAt, changeNote, changePaymentMethod, placeOrder } = useOrderingFlow();
  const [wantsSchedule, setWantsSchedule] = useState(() => Boolean(pickupAt));
  const scheduled = wantsSchedule || Boolean(pickupAt);
  const [wallet, setWallet] = useState(null);
  const active = useRef(false);
  const pendingCheckout = !!user && retryUserId === user.id;
  const canRetry = pendingCheckout && scheduled === Boolean(pickupAt);
  const combo = isMealCombo(summary.items);
  const userId = user?.id;
  const checkWallet = user?.role === 'customer' && combo;
  const mealSwipeAvailable = checkWallet && wallet?.userId === userId && wallet.balance > 0;
  const hasCart = Object.keys(cart).length > 0 || pendingCheckout;
  const pickupSlots = usePickupSlots(hasCart);
  const refreshPickupSlots = pickupSlots.refresh;
  const invalidPickup = !pickupSlots.available || (scheduled && !pickupSlots.slots.includes(pickupAt));
  const cartUnavailable = menu.status === 'ready' && summary.unavailableItems.length > 0;

  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  useEffect(() => {
    if (error?.code === 'PICKUP_SLOT_UNAVAILABLE' || error?.code === 'ORDERING_PAUSED') refreshPickupSlots();
  }, [error, refreshPickupSlots]);

  useEffect(() => {
    if (!checkWallet) return;
    const controller = new AbortController();
    apiRequest('/api/meal-plan', { signal: controller.signal }).then(({ balance }) => {
      if (!controller.signal.aborted) setWallet({ userId, balance });
    }).catch(() => {
      if (!controller.signal.aborted) setWallet({ userId, balance: 0 });
    });
    return () => controller.abort();
  }, [checkWallet, error?.code, userId]);

  const checkoutDisabled = submitting || status === 'loading' || user?.role === 'admin'
    || (!canRetry && (menu.status !== 'ready' || !summary.itemCount || cartUnavailable || invalidPickup
      || (paymentMethod === 'meal_swipe' && !mealSwipeAvailable)));
  let checkoutLabel = user ? 'Place order' : 'Sign in to order';
  if (canRetry) checkoutLabel = 'Retry checkout';
  if (submitting) checkoutLabel = 'Placing order…';
  if (user?.role === 'admin') checkoutLabel = 'Customer checkout';

  function changePickupMode(nextScheduled) {
    setWantsSchedule(nextScheduled);
    if (!nextScheduled) changePickupAt(null);
  }

  async function handleCheckout(event) {
    event.preventDefault();
    if (checkoutDisabled) return;
    if (!user) {
      navigate('/login', { state: { returnTo: '/checkout' } });
      return;
    }
    const order = await placeOrder(user.id);
    if (order && active.current) navigate(`/my-orders/${order.id}`, { replace: true });
  }

  return (
    <section className="site-container content-page">
      <Link className="text-link mb-4 min-h-11" to="/cart"><ArrowLeft size={17} aria-hidden="true" /> Back to cart</Link>
      <h1 className="page-title">Checkout</h1>
      {!hasCart ? (
        <div className="grid justify-items-start gap-4 rounded-xl border border-rule bg-[#fffdf7] p-5">
          <p className="page-copy">Add a dish to get started.</p>
          <Link className="button" to="/order">Browse the menu</Link>
        </div>
      ) : (
        <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <form className="grid gap-5 rounded-xl border border-rule bg-[#fffdf7] p-4 sm:p-6" aria-label="Order checkout" onSubmit={handleCheckout}>
            <PickupOptions pickupAt={pickupAt} scheduled={scheduled} disabled={submitting} canRetry={canRetry} result={pickupSlots}
              onModeChange={changePickupMode} onPickupAtChange={changePickupAt} />
            <div className="grid gap-1.5 border-t border-rule pt-4">
              <label className="font-heading text-2xl font-bold" htmlFor="order-note">Order note</label>
              <textarea id="order-note" value={note} disabled={submitting} maxLength={MAX_ORDER_NOTE_LENGTH} rows={3}
                aria-describedby="order-note-limit" placeholder="Anything staff should know for pickup?"
                className="w-full rounded-lg border border-rule bg-white p-3 text-ink" onChange={(event) => changeNote(event.target.value)} />
              <span className="text-sm text-muted" id="order-note-limit">{note.length}/{MAX_ORDER_NOTE_LENGTH} characters</span>
            </div>
            <fieldset className="grid gap-2.5 border-t border-rule pt-3" disabled={submitting}>
              <legend className="pr-2 font-heading text-2xl font-bold">Payment</legend>
              <label className={paymentChoice}>
                <input type="radio" name="payment" className="accent-brand" checked={paymentMethod === 'demo'} onChange={() => changePaymentMethod('demo')} /> Demo payment
              </label>
              <label className={paymentChoice}>
                <input type="radio" name="payment" className="accent-brand" checked={paymentMethod === 'meal_swipe'} disabled={!mealSwipeAvailable}
                  onChange={() => changePaymentMethod('meal_swipe')} /> Meal swipe
              </label>
              <p className="text-sm text-muted">{mealSwipeAvailable ? `${wallet.balance} ${wallet.balance === 1 ? 'swipe' : 'swipes'} available.` : 'A meal swipe covers one base main, side, and drink with an available swipe.'}</p>
            </fieldset>
            {cartUnavailable && <p className="text-sm text-brand">Some items need attention. <Link className="text-link" to="/cart">Review your cart</Link>.</p>}
            {error && error.code !== 'ORDERING_PAUSED' && <p className="text-sm text-brand" role="alert">{error.message}</p>}
            <button type="submit" className="button min-h-13 w-full justify-between" disabled={checkoutDisabled}>
              {checkoutLabel}<ArrowRight size={18} aria-hidden="true" />
            </button>
          </form>
          <section aria-labelledby="review-heading" className="rounded-xl border border-rule bg-paper p-4 sm:p-6">
            <h2 id="review-heading" className="flex items-center gap-2 font-heading text-3xl font-bold"><ShoppingBag className="text-brand" size={22} aria-hidden="true" /> Order summary</h2>
            {menu.status === 'loading' && <p className="mt-4 text-sm text-muted" role="status">Checking current menu prices…</p>}
            {menu.error && <p className="mt-4 text-sm text-brand" role="alert">{menu.error} <button type="button" className="text-link" onClick={menu.refresh}>Retry menu</button></p>}
            <ul className="my-4 grid gap-3" role="list">
              {summary.items.map((item) => (
                <li key={item.lineKey} className="grid grid-cols-[auto_1fr_auto] items-center gap-3 border-b border-rule pb-3 text-sm tabular-nums">
                  <MenuImage item={item} className="size-12 rounded-md bg-[#eae2d1] object-cover" />
                  <div className="min-w-0 [overflow-wrap:anywhere]"><p>{item.quantity}× {item.name}</p><ModifierList modifiers={item.modifiers} /></div>
                  <strong>{formatPrice(item.lineTotalCents)}</strong>
                </li>
              ))}
            </ul>
            <dl className="flex justify-between gap-2 font-extrabold tabular-nums"><dt>Order total</dt><dd>{paymentMethod === 'meal_swipe' ? '1 meal swipe' : formatPrice(summary.totalCents)}</dd></dl>
          </section>
        </div>
      )}
    </section>
  );
}
